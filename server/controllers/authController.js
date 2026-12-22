const jwt = require('jsonwebtoken');
const User = require('../models/User');

const generateToken = (id) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

const formatUserResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  address: user.address,
  farmName: user.farmName || '',
  district: user.district || '',
  village: user.village || '',
  bio: user.bio || '',
  farmerApprovalStatus: user.farmerApprovalStatus,
  isActive: user.isActive,
  createdAt: user.createdAt
});

// @desc    Register customer or farmer
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, role, phone, address, farmName, district, village, bio } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    const assignedRole = role === 'farmer' ? 'farmer' : 'customer';
    if (role && !['customer', 'farmer'].includes(role)) {
      return res.status(403).json({ message: 'Self-registration is only allowed for customer or farmer roles' });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: assignedRole,
      phone: phone ? phone.trim() : '',
      address: address ? address.trim() : '',
      farmName: farmName ? farmName.trim() : '',
      district: district ? district.trim() : '',
      village: village ? village.trim() : '',
      bio: bio ? bio.trim() : '',
      farmerApprovalStatus: assignedRole === 'farmer' ? 'pending' : 'approved'
    });

    const token = generateToken(user._id);

    res.status(201).json({
      message:
        assignedRole === 'farmer'
          ? 'Farmer registration successful. Your account is pending admin approval.'
          : 'Registration successful.',
      token,
      user: formatUserResponse(user)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Your account has been deactivated. Contact support.' });
    }

    const token = generateToken(user._id);

    res.json({
      message: 'Login successful',
      token,
      user: formatUserResponse(user)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current logged-in user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  res.json({ user: formatUserResponse(req.user) });
};

// @desc    Update logged-in user's profile & location details
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { name, phone, address, farmName, district, village, bio } = req.body;
    if (name !== undefined && name.trim()) user.name = name.trim();
    if (phone !== undefined) user.phone = phone.trim();
    if (address !== undefined) user.address = address.trim();
    if (farmName !== undefined) user.farmName = farmName.trim();
    if (district !== undefined) user.district = district.trim();
    if (village !== undefined) user.village = village.trim();
    if (bio !== undefined) user.bio = bio.trim();

    await user.save();
    res.json({
      message: 'Profile updated successfully',
      user: formatUserResponse(user)
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
  updateProfile
};
