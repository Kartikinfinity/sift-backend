// sockets/chat.socket.js

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const logger = require('../config/logger');

module.exports = (io) => {
  // 🔐 Socket JWT authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (!user) {
        return next(new Error('Authentication error'));
      }

      socket.userId = decoded.id;
      next();
    } catch (error) {
      logger.error('Socket Auth Error', { error });
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    logger.info(`User connected: ${socket.id} (userId: ${socket.userId})`);

    // Join a connection room
    socket.on('join_room', (connectionId) => {
      socket.join(connectionId);
    });

    // Send message — uses socket.userId instead of client-sent senderId
    socket.on('send_message', async (data) => {
      try {
        const { connectionId, message } = data;

        // Save to DB using authenticated userId
        const newMessage = await Message.create({
          connection: connectionId,
          sender: socket.userId,
          content: message,
        });

        // Emit to room
        io.to(connectionId).emit('receive_message', newMessage);

      } catch (error) {
        logger.error('Message Error', { error });
      }
    });

    socket.on('disconnect', () => {
      logger.info(`User disconnected: ${socket.id}`);
    });
  });
};