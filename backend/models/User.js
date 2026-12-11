import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const addressSchema = new mongoose.Schema(
  {
    fullName: { type: String, default: '', trim: true },
    phone: { type: String, default: '', trim: true },
    line1: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    state: { type: String, default: '', trim: true },
    postalCode: { type: String, default: '', trim: true },
    country: { type: String, default: 'India', trim: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [60, 'Name cannot exceed 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    phone: { type: String, default: '', trim: true, maxlength: 30 },
    usn: {
      type: String,
      default: '',
      trim: true,
      uppercase: true,
      maxlength: [20, 'USN cannot exceed 20 characters'],
    },
    college: { type: String, default: '', trim: true, maxlength: [120, 'College name cannot exceed 120 characters'] },
    department: {
      type: String,
      default: '',
      trim: true,
      maxlength: [80, 'Department cannot exceed 80 characters'],
    },
    yearOfStudy: {
      type: String,
      default: '',
      trim: true,
      maxlength: [30, 'Year of study cannot exceed 30 characters'],
    },
    semester: { type: String, default: '', trim: true, maxlength: [30, 'Semester cannot exceed 30 characters'] },
    profilePicture: {
      type: String,
      default: '',
      maxlength: [1500000, 'Profile picture is too large'],
    },
    address: { type: addressSchema, default: () => ({}) },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.toSafeJSON = function () {
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    phone: this.phone,
    usn: this.usn,
    college: this.college,
    department: this.department,
    yearOfStudy: this.yearOfStudy,
    semester: this.semester,
    profilePicture: this.profilePicture,
    address: this.address,
    createdAt: this.createdAt,
  };
};

const User = mongoose.model('User', userSchema);

export default User;
