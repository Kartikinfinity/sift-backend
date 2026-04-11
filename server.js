// server.js
const path = require('path');
const dotenv = require('dotenv');

// Load environment variables
const result = dotenv.config();
if (result.error && process.env.NODE_ENV !== 'production') {
  console.warn('⚠️ Warning: .env file not found. Using system environment variables.');
}

const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { Server } = require('socket.io');
const mongoSanitize = require('express-mongo-sanitize');

const connectDB = require('./config/db');
const logger = require('./config/logger');

// Routes
const authRoutes = require('./routes/authRoutes');
const connectionRoutes = require('./routes/connection.routes');
const batchRoutes = require('./routes/batchRoutes');
const offerRoutes = require('./routes/offer.routes');
const transactionRoutes = require('./routes/transaction.routes');
const notificationRoutes = require('./routes/notification.routes');
const dashboardRoutes = require('./routes/dashboard.routes');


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

// Logging
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined', { stream: { write: (msg) => logger.info(msg.trim()) } }));
}

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// NoSQL injection prevention (Express 5 compatible — req.query is read-only)
app.use((req, res, next) => {
  if (req.body) req.body = mongoSanitize.sanitize(req.body);
  if (req.params) req.params = mongoSanitize.sanitize(req.params);
  next();
});

// Static uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));


// ─────────────────────────────────────────────
// 🚀 API ROUTES
// ─────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/connections', connectionRoutes);
app.use('/api/batches', batchRoutes);
app.use('/api/offers', offerRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/dashboard', dashboardRoutes);


// ─────────────────────────────────────────────
// ❤️ HEALTH CHECK
// ─────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SiftLedger API is running',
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
  logger.error('Unhandled Error', { error: err.message, stack: err.stack });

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
  logger.info(`SiftLedger API Server running on port ${PORT} [${process.env.NODE_ENV}]`);
});


// Graceful shutdown
process.on('SIGINT', () => {
  logger.info('Server shutting down...');
  process.exit();
});

module.exports = { app, server };