const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const paginate = require('../utils/paginate');
const logger = require('../config/logger');

const register = async (req, res) => {
  try {
    const { name, email, password, businessName, role, phone, location, address, gstin } = req.body;

    if (!name || !email || !password || !businessName || !role) {
      return res.status(400).json({
        success: false,
        message: 'Please provide: name, email, password, businessName, and role.',
      });
    }

    if (!['aggregator', 'wholesaler'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be either "aggregator" or "wholesaler".',
      });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({
      name, email, password, businessName, role,
      phone: phone || null,
      address: address || null,
      gstin: gstin || null,
      location: typeof location === 'string' ? { city: location } : (location || {}),
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: user.toPublicJSON(),
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    logger.error('Register Error', { error });
    res.status(500).json({ success: false, message: 'Server error during registration.' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password.',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(401).json({ success: false, message: 'Account deactivated.' });
    }

    const isPasswordCorrect = await user.comparePassword(password);
    if (!isPasswordCorrect) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: user.toPublicJSON(),
    });
  } catch (error) {
    logger.error('Login Error', { error });
    res.status(500).json({ success: false, message: 'Server error during login.' });
  }
};

const getMe = async (req, res) => {
  try {
    res.status(200).json({ success: true, user: req.user.toPublicJSON() });
  } catch (error) {
    logger.error('Get Me Error', { error });
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};


// ─────────────────────────────────────────────────────────────
// @desc    Search users
// @route   GET /api/auth/users/search
// @access  Private
// ─────────────────────────────────────────────────────────────
const searchUsers = async (req, res) => {
  try {
    const { role, city, q } = req.query;
    const { page, limit, skip } = paginate(req.query);

    const filter = { _id: { $ne: req.user._id } };

    if (role) filter.role = role;

    if (city) {
      filter['location.city'] = { $regex: city, $options: 'i' };
    }

    if (q) {
      const regex = { $regex: q, $options: 'i' };
      filter.$or = [{ name: regex }, { businessName: regex }];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('name businessName role location stats rating networkCount createdAt')
        .skip(skip)
        .limit(limit),
      User.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: users.length,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      users,
    });
  } catch (error) {
    logger.error('Search Users Error', { error });
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { register, login, getMe, searchUsers };