// config/db.js
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGO_URI;

    if (!mongoURI) {
      throw new Error('MONGO_URI is not defined in environment variables');
    }

    console.log('⏳ Connecting to MongoDB...');
    
    const conn = await mongoose.connect(mongoURI, {
      // Modern mongoose handles most options by default, 
      // but let's keep some helpful ones for Atlas
      socketTimeoutMS: 45000,
      serverSelectionTimeoutMS: 5000,
    });

    console.log(`✅ MongoDB Connected Success!`);
    console.log(`📡 Host: ${conn.connection.host}`);
    console.log(`📁 Database: ${conn.connection.name}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error!`);
    console.error(`📝 Message: ${error.message}`);
    
    if (error.message.includes('MongooseServerSelectionError')) {
      console.warn('💡 TIP: Check if your IP address is whitelisted in MongoDB Atlas Network Access.');
    }
    
    process.exit(1);
  }
};

module.exports = connectDB;