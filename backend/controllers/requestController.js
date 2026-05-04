const DepositRequest = require('../models/DepositRequest');
const WithdrawRequest = require('../models/WithdrawRequest');
const User = require('../models/User');
const { createNotification } = require('./notificationController');

const createDepositRequest = async (req, res, next) => {
  try {
    const { amount } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Amount must be greater than zero' });
    }

    const deposit = await DepositRequest.create({
      userId: req.user.id,
      amount,
    });

    res.status(201).json({ deposit });
  } catch (error) {
    next(error);
  }
};

const createWithdrawRequest = async (req, res, next) => {
  try {
    const { amount } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Amount must be greater than zero' });
    }

    const withdraw = await WithdrawRequest.create({
      userId: req.user.id,
      amount,
    });

    res.status(201).json({ withdraw });
  } catch (error) {
    next(error);
  }
};

const getMyDepositRequests = async (req, res, next) => {
  try {
    const deposits = await DepositRequest.find({ userId: req.user.id }).sort('-createdAt');
    res.json({ deposits });
  } catch (error) {
    next(error);
  }
};

const getMyWithdrawRequests = async (req, res, next) => {
  try {
    const withdraws = await WithdrawRequest.find({ userId: req.user.id }).sort('-createdAt');
    res.json({ withdraws });
  } catch (error) {
    next(error);
  }
};

const getAllDeposits = async (req, res, next) => {
  try {
    const deposits = await DepositRequest.find().populate('userId', 'name email balance').sort('-createdAt');
    res.json({ deposits });
  } catch (error) {
    next(error);
  }
};

const getAllWithdraws = async (req, res, next) => {
  try {
    const withdraws = await WithdrawRequest.find().populate('userId', 'name email balance').sort('-createdAt');
    res.json({ withdraws });
  } catch (error) {
    next(error);
  }
};

const approveDepositRequest = async (req, res, next) => {
  try {
    const deposit = await DepositRequest.findById(req.params.id);
    if (!deposit) {
      return res.status(404).json({ message: 'Deposit request not found' });
    }
    if (deposit.status !== 'pending') {
      return res.status(400).json({ message: 'Deposit request already processed' });
    }

    const user = await User.findById(deposit.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.balance += deposit.amount;
    await user.save();

    deposit.status = 'approved';
    deposit.note = req.body.note || deposit.note;
    await deposit.save();

    await createNotification(
      deposit.userId,
      'deposit_approved',
      'Deposit Approved',
      `Your deposit request for $${deposit.amount.toFixed(2)} has been approved.`
    );

    res.json({ deposit, user });
  } catch (error) {
    next(error);
  }
};

const rejectDepositRequest = async (req, res, next) => {
  try {
    const deposit = await DepositRequest.findById(req.params.id);
    if (!deposit) {
      return res.status(404).json({ message: 'Deposit request not found' });
    }
    if (deposit.status !== 'pending') {
      return res.status(400).json({ message: 'Deposit request already processed' });
    }

    deposit.status = 'rejected';
    deposit.note = req.body.note || deposit.note;
    await deposit.save();

    await createNotification(
      deposit.userId,
      'deposit_rejected',
      'Deposit Rejected',
      `Your deposit request for $${deposit.amount.toFixed(2)} has been rejected.`
    );

    res.json({ deposit });
  } catch (error) {
    next(error);
  }
};

const approveWithdrawRequest = async (req, res, next) => {
  try {
    const withdraw = await WithdrawRequest.findById(req.params.id);
    if (!withdraw) {
      return res.status(404).json({ message: 'Withdraw request not found' });
    }
    if (withdraw.status !== 'pending') {
      return res.status(400).json({ message: 'Withdraw request already processed' });
    }

    const user = await User.findById(withdraw.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (user.balance < withdraw.amount) {
      return res.status(400).json({ message: 'Insufficient balance for withdrawal' });
    }

    user.balance -= withdraw.amount;
    await user.save();

    withdraw.status = 'approved';
    withdraw.note = req.body.note || withdraw.note;
    await withdraw.save();

    await createNotification(
      withdraw.userId,
      'withdraw_approved',
      'Withdrawal Approved',
      `Your withdrawal request for $${withdraw.amount.toFixed(2)} has been approved.`
    );

    res.json({ withdraw, user });
  } catch (error) {
    next(error);
  }
};

const rejectWithdrawRequest = async (req, res, next) => {
  try {
    const withdraw = await WithdrawRequest.findById(req.params.id);
    if (!withdraw) {
      return res.status(404).json({ message: 'Withdraw request not found' });
    }
    if (withdraw.status !== 'pending') {
      return res.status(400).json({ message: 'Withdraw request already processed' });
    }

    withdraw.status = 'rejected';
    withdraw.note = req.body.note || withdraw.note;
    await withdraw.save();

    await createNotification(
      withdraw.userId,
      'withdraw_rejected',
      'Withdrawal Rejected',
      `Your withdrawal request for $${withdraw.amount.toFixed(2)} has been rejected.`
    );

    res.json({ withdraw });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createDepositRequest,
  createWithdrawRequest,
  getMyDepositRequests,
  getMyWithdrawRequests,
  getAllDeposits,
  getAllWithdraws,
  approveDepositRequest,
  rejectDepositRequest,
  approveWithdrawRequest,
  rejectWithdrawRequest,
};
