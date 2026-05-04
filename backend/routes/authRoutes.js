const express = require('express');
const {
  registerUser,
  loginUser,
  getCurrentUser,
  submitKyc,
  getPendingKyc,
  verifyKyc,
  rejectKyc,
  forgotPassword,
  resetPassword,
} = require('../controllers/authController');
const { protect, admin } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/me', protect, getCurrentUser);
router.post('/me/kyc', protect, submitKyc);
router.get('/kyc/pending', protect, admin, getPendingKyc);
router.put('/kyc/:userId/verify', protect, admin, verifyKyc);
router.put('/kyc/:userId/reject', protect, admin, rejectKyc);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

module.exports = router;
