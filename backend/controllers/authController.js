const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const User = require('../models/User');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const registerUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
    });

    const token = generateToken(user._id);
    res.status(201).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        balance: user.balance,
        kycStatus: user.kycStatus,
      },
      token,
    });
  } catch (error) {
    next(error);
  }
};

const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = generateToken(user._id);
    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        balance: user.balance,
        kycStatus: user.kycStatus,
      },
      token,
    });
  } catch (error) {
    next(error);
  }
};

const getCurrentUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
};

const submitKyc = async (req, res, next) => {
  try {
    const { idFront, idBack, selfie, note } = req.body;
    if (!idFront || !idBack || !selfie) {
      return res.status(400).json({ message: 'All KYC documents are required' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.kycStatus = 'pending';
    user.kycData = { idFront, idBack, selfie, note };
    await user.save();

    const updatedUser = await User.findById(req.user.id).select('-password');
    res.json({ user: updatedUser });
  } catch (error) {
    next(error);
  }
};

const getPendingKyc = async (req, res, next) => {
  try {
    const users = await User.find({ kycStatus: 'pending' }).select('name email kycStatus kycData');
    res.json({ users });
  } catch (error) {
    next(error);
  }
};

const verifyKyc = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.kycStatus = 'verified';
    user.kycData = {
      ...user.kycData,
      note: req.body.note || user.kycData?.note,
    };
    await user.save();

    const updatedUser = await User.findById(req.params.userId).select('-password');
    res.json({ user: updatedUser });
  } catch (error) {
    next(error);
  }
};

const rejectKyc = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.kycStatus = 'rejected';
    user.kycData = {
      ...user.kycData,
      note: req.body.note || user.kycData?.note,
    };
    await user.save();

    const updatedUser = await User.findById(req.params.userId).select('-password');
    res.json({ user: updatedUser });
  } catch (error) {
    next(error);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required.' });

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    const user = await User.findOne({ email: normalizedEmail });
    // Always return success to avoid user enumeration
    if (!user) return res.json({ message: 'If that email exists, a reset link has been sent.' });

    const token = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = token;
    user.resetPasswordExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${token}`;

    const smtpConfigured = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS;

    if (smtpConfigured) {
      try {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT) || 587,
          secure: Number(process.env.SMTP_PORT) === 465,
          requireTLS: Number(process.env.SMTP_PORT) !== 465,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS.replace(/\s/g, ''),
          },
        });
        await transporter.sendMail({
          from: `"Uphold" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
          to: user.email,
          subject: 'Uphold — Reset your password',
          html: `
            <div style="font-family:sans-serif;max-width:480px;margin:0 auto">
              <h2 style="color:#0e7490">Reset your Uphold password</h2>
              <p>Click the button below to set a new password. This link expires in <strong>1 hour</strong>.</p>
              <a href="${resetUrl}" style="display:inline-block;margin:16px 0;padding:12px 24px;background:#06b6d4;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold">
                Reset password
              </a>
              <p style="color:#64748b;font-size:12px">If you didn't request this, ignore this email. Your password won't change.</p>
            </div>`,
        });
        console.log(`[mail] Reset email sent to ${user.email}`);
      } catch (mailErr) {
        console.error('[mail] Failed to send reset email:', mailErr.message);
        console.log('\n\x1b[33m%s\x1b[0m', '══════════════════════════════════════════════════');
        console.log('\x1b[33m%s\x1b[0m', '  [FALLBACK] Password reset link:');
        console.log('\x1b[36m%s\x1b[0m', `  ${resetUrl}`);
        console.log('\x1b[33m%s\x1b[0m', '══════════════════════════════════════════════════\n');
      }
    } else {
      console.log('\n\x1b[33m%s\x1b[0m', '══════════════════════════════════════════════════');
      console.log('\x1b[33m%s\x1b[0m', '  [SMTP not configured] Password reset link:');
      console.log('\x1b[36m%s\x1b[0m', `  ${resetUrl}`);
      console.log('\x1b[33m%s\x1b[0m', '══════════════════════════════════════════════════\n');
    }

    res.json({ message: 'If that email exists, a reset link has been sent.' });
  } catch (error) {
    next(error);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) return res.status(400).json({ message: 'Token and new password are required.' });
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters.' });

    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpiry: { $gt: new Date() },
    });
    if (!user) return res.status(400).json({ message: 'Invalid or expired reset token.' });

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpiry = undefined;
    await user.save();

    res.json({ message: 'Password updated successfully. You can now log in.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
  submitKyc,
  getPendingKyc,
  verifyKyc,
  rejectKyc,
  forgotPassword,
  resetPassword,
};
