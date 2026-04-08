// server.js

require('dotenv').config();

const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const { Server } = require('socket.io');

const connectDB = require('./config/db');

// Routes
const authRoutes = require('./routes/authRoutes');
const connectionRoutes = require('./routes/connection.routes');
const batchRoutes = require('./routes/batchRoutes');
const offerRoutes = require('./routes/offer.routes');
const transactionRoutes = require('./routes/transaction.routes'); // ✅ ADDED


// App init
const app = express();
const server = http.createServer(app);


// ─────────────────────────────────────────────
// 🗄️ DATABASE CONNECTION
// ─────────────────────────────────────────────
connectDB();


// ─────────────────────────────────────────────
// 🔐 MIDDLEWARE
// ─────────────────────────────────────────────
app.use(helmet());

// ✅ Better CORS handling (production-ready)
app.use(cors({
  origin: process.env.CLIENT_URL || '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
}));

// Logging (dev only)
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));


// ─────────────────────────────────────────────
// 🚀 API ROUTES
// ─────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/connections', connectionRoutes);
app.use('/api/batches', batchRoutes);
app.use('/api/offers', offerRoutes);
app.use('/api/transactions', transactionRoutes); // ✅ ADDED


// ─────────────────────────────────────────────
// ❤️ HEALTH CHECK
// ─────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SiftLedger API is running 🟢',
    environment: process.env.NODE_ENV,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});


// ─────────────────────────────────────────────
// ❌ 404 HANDLER
// ─────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found.`,
  });
});


// ─────────────────────────────────────────────
// 🚨 GLOBAL ERROR HANDLER
// ─────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('❌ Unhandled Error:', err.stack);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});


// ─────────────────────────────────────────────
// 🔌 SOCKET.IO SETUP
// ─────────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || '*',
    methods: ['GET', 'POST'],
  },
});

// Attach socket logic
require('./sockets/chat.socket')(io);


// ─────────────────────────────────────────────
// 🚀 SERVER START
// ─────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════╗
║        SiftLedger API Server             ║
╠══════════════════════════════════════════╣
║  🟢 Status   : Running                  ║
║  🌐 Port     : ${PORT}                      ║
║  🔧 Env      : ${process.env.NODE_ENV}          ║
╚══════════════════════════════════════════╝
  `);
});


// Graceful shutdown (optional but pro-level)
process.on('SIGINT', () => {
  console.log('🛑 Server shutting down...');
  process.exit();
});

module.exports = { app, server };