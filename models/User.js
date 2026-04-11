const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'] },
    password: { type: String, required: [true, 'Password is required'], minlength: [6, 'Password must be at least 6 characters'], select: false },
    businessName: { type: String, required: [true, 'Business name is required'], trim: true },
    role: { type: String, enum: ['aggregator', 'wholesaler'], required: [true, 'Role is required'] },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    gstin: { type: String, trim: true },
    location: { city: String, state: String, country: { type: String, default: 'India' } },
    profileImage: { type: String, default: null },
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    stats: {
      totalWasteTraded: { type: Number, default: 0 },
      co2Saved: { type: Number, default: 0 },
      totalTransactions: { type: Number, default: 0 },
    },
    networkCount: { type: Number, default: 0 },
    rating: {
      average: { type: Number, default: 0 },
      count: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.toPublicJSON = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    businessName: this.businessName,
    role: this.role,
    phone: this.phone,
    address: this.address,
    gstin: this.gstin,
    location: this.location,
    stats: this.stats,
    networkCount: this.networkCount,
    rating: this.rating,
    isVerified: this.isVerified,
    createdAt: this.createdAt,
  };
};

// Database indexes (email index already created by unique:true on schema field)
userSchema.index({ role: 1, 'location.city': 1 });

module.exports = mongoose.model('User', userSchema);