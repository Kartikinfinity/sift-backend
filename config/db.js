// config/db.js
const mongoose = require('mongoose');
const logger = require('./logger');

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGO_URI;

    if (!mongoURI) {
      throw new Error('MONGO_URI is not defined in environment variables');
    }

    logger.info('Connecting to MongoDB...');
    
    const conn = await mongoose.connect(mongoURI, {
      // Modern mongoose handles most options by default
      socketTimeoutMS: 45000,
      serverSelectionTimeoutMS: 5000,
    });

    logger.info(`MongoDB Connected Successfully`);
    logger.info(`Host: ${conn.connection.host}`);
    logger.info(`Database: ${conn.connection.name}`);
  } catch (error) {
    logger.error('MongoDB Connection Error', { error });
    
    if (error.message.includes('MongooseServerSelectionError')) {
      logger.warn('TIP: Check if your IP address is whitelisted in MongoDB Atlas Network Access.');
    }
    
    process.exit(1);
  }
};

module.exports = connectDB;