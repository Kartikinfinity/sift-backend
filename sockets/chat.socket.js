// sockets/chat.socket.js

const Message = require('../models/Message');

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // Join a connection room
    socket.on('join_room', (connectionId) => {
      socket.join(connectionId);
    });

    // Send message
    socket.on('send_message', async (data) => {
      try {
        const { connectionId, senderId, message } = data;

        // Save to DB
        const newMessage = await Message.create({
          connection: connectionId,
          sender: senderId,
          content: message,
        });

        // Emit to room
        io.to(connectionId).emit('receive_message', newMessage);

      } catch (error) {
        console.error('Message Error:', error);
      }
    });

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });
};