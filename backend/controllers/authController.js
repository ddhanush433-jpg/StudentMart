import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const PROFILE_IMAGE_REGEX = /^data:image\/(png|jpe?g|webp|gif);base64,/i;
const REMOTE_IMAGE_REGEX = /^https?:\/\/\S+$/i;

const asText = (value) => (typeof value === 'string' ? value : '').trim();

const buildAddress = (address = {}) => ({
  fullName: (address.fullName || '').trim(),
  phone: (address.phone || '').trim(),
  line1: (address.line1 || '').trim(),
  city: (address.city || '').trim(),
  state: (address.state || '').trim(),
  postalCode: (address.postalCode || '').trim(),
  country: (address.country || 'India').trim(),
});

// @desc    Register a new user
// @route   POST /api/auth/register
export const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (!name?.trim() || !email?.trim() || !password) {
    res.status(400);
    throw new Error('Name, email and password are required');
  }

  if (!EMAIL_REGEX.test(email.trim())) {
    res.status(400);
    throw new Error('Please enter a valid email address');
  }

  if (password.length < 6) {
    res.status(400);
    throw new Error('Password must be at least 6 characters long');
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    res.status(400);
    throw new Error('An account with this email already exists');
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
  });

  res.status(201).json({
    token: generateToken(user._id),
    user: user.toSafeJSON(),
  });
});

// @desc    Authenticate user & return token
// @route   POST /api/auth/login
export const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email?.trim() || !password) {
    res.status(400);
    throw new Error('Email and password are required');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  res.json({
    token: generateToken(user._id),
    user: user.toSafeJSON(),
  });
});

// @desc    Get currently logged-in user
// @route   GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

// @desc    Update profile details
// @route   PUT /api/auth/profile
export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const {
    name,
    email,
    phone,
    usn,
    college,
    department,
    yearOfStudy,
    semester,
    profilePicture,
    address,
  } = req.body;

  if (name !== undefined) {
    if (!name.trim()) {
      res.status(400);
      throw new Error('Name cannot be empty');
    }
    user.name = name.trim();
  }

  if (email !== undefined) {
    const normalizedEmail = email.toLowerCase().trim();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      res.status(400);
      throw new Error('Please enter a valid email address');
    }
    const taken = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
    if (taken) {
      res.status(400);
      throw new Error('That email is already in use');
    }
    user.email = normalizedEmail;
  }

  if (phone !== undefined) user.phone = asText(phone);
  if (usn !== undefined) user.usn = asText(usn).toUpperCase();
  if (college !== undefined) user.college = asText(college);
  if (department !== undefined) user.department = asText(department);
  if (yearOfStudy !== undefined) user.yearOfStudy = asText(yearOfStudy);
  if (semester !== undefined) user.semester = asText(semester);

  if (profilePicture !== undefined) {
    const picture = asText(profilePicture);
    if (picture && !PROFILE_IMAGE_REGEX.test(picture) && !REMOTE_IMAGE_REGEX.test(picture)) {
      res.status(400);
      throw new Error('Please upload a valid profile picture');
    }
    if (picture.length > 1500000) {
      res.status(400);
      throw new Error('Profile picture is too large');
    }
    user.profilePicture = picture;
  }

  if (address !== undefined) {
    const existing = user.address ? user.address.toObject() : {};
    user.address = { ...existing, ...buildAddress({ ...existing, ...address }) };
  }

  const updated = await user.save();

  res.json({ user: updated.toSafeJSON(), message: 'Profile updated successfully' });
});

// @desc    Change password
// @route   PUT /api/auth/password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    res.status(400);
    throw new Error('Current and new password are required');
  }

  if (newPassword.length < 6) {
    res.status(400);
    throw new Error('New password must be at least 6 characters long');
  }

  const user = await User.findById(req.user._id).select('+password');
  const matches = await user.matchPassword(currentPassword);

  if (!matches) {
    res.status(401);
    throw new Error('Current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  res.json({ message: 'Password updated successfully' });
});
