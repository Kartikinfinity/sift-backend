// config/db.js
const mongoose = require('mongoose');
const logger = require('./logger');

/**
 * Mask sensitive credentials in MongoDB URI for safe logging
 */
const maskURI = (uri) => {
  if (!uri) return 'undefined';
  try {
    const parts = uri.split('://');
    if (parts.length < 2) return '***';
    const protocol = parts[0];
    const rest = parts[1];
    const atIndex = rest.indexOf('@');
    if (atIndex === -1) return `${protocol}://${rest}`; // No credentials
    
    const hostInfo = rest.substring(atIndex + 1);
    return `${protocol}://***:***@${hostInfo}`;
  } catch (err) {
    return '***';
  }
};

const connectDB = async (retryCount = 0) => {
  const MAX_RETRIES = 5;
  const INITIAL_RETRY_DELAY = 2000; // 2 seconds

  try {
    const mongoURI = process.env.MONGO_URI;

    if (!mongoURI) {
      logger.error('CRITICAL: MONGO_URI is missing from environment variables');
      process.exit(1);
    }

    logger.info(`Attempting MongoDB connection (${retryCount + 1}/${MAX_RETRIES})...`);
    logger.debug(`Target URI: ${maskURI(mongoURI)}`);
    
    const conn = await mongoose.connect(mongoURI, {
      socketTimeoutMS: 45000,
      serverSelectionTimeoutMS: 10000, // Increased for unstable networks
      heartbeatFrequencyMS: 10000,
    });

    logger.info('✅ MongoDB Connected Successfully');
    logger.info(`Host: ${conn.connection.host}`);
    logger.info(`Database: ${conn.connection.name}`);

    // Post-connection event listeners
    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB Runtime Error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB Disconnected. Attempting to reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB Reconnected');
    });

  } catch (error) {
    logger.error('❌ MongoDB Connection Failure', { 
      message: error.message,
      code: error.code,
      name: error.name
    });

    // Provide specific tips based on known error patterns
    if (error.message.includes('MongooseServerSelectionError')) {
      logger.warn('TIP: This often means your IP address is not whitelisted. Ensure 0.0.0.0/0 is added in MongoDB Atlas.');
    } else if (error.message.includes('Authentication failed')) {
      logger.warn('TIP: Your credentials might be incorrect or contain special characters that need URL encoding.');
    }

    if (retryCount < MAX_RETRIES - 1) {
      const delay = INITIAL_RETRY_DELAY * Math.pow(2, retryCount);
      logger.info(`Retrying in ${delay / 1000} seconds...`);
      setTimeout(() => connectDB(retryCount + 1), delay);
    } else {
      logger.error('CRITICAL: Maximum retries reached. Exiting...');
      process.exit(1);
    }
  }
};

module.exports = connectDB;