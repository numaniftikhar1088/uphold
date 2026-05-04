const Trade = require('../models/Trade');
const User = require('../models/User');
const { createNotification } = require('./notificationController');
const { getIo } = require('../utils/socket');

// ─── Create Trade (no Binance call — price comes from frontend) ───────────────
const createTradeOrder = async (req, res, next) => {
  try {
    const { symbol, side, amount, entryPrice } = req.body;

    if (!symbol || !side || !amount || Number(amount) <= 0) {
      return res.status(400).json({ message: 'Symbol, side, and a positive amount are required.' });
    }

    const investAmount = parseFloat(Number(amount).toFixed(2));

    // Atomic balance deduction — one DB round-trip instead of find + save
    const user = await User.findOneAndUpdate(
      { _id: req.user.id, balance: { $gte: investAmount } },
      { $inc: { balance: -investAmount } },
      { new: true }
    );
    if (!user) return res.status(400).json({ message: 'Insufficient balance.' });

    const trade = await Trade.create({
      userId: user._id,
      symbol: symbol.toUpperCase(),
      side,
      amount: investAmount,
      entryPrice: entryPrice ? parseFloat(entryPrice) : null,
      status: 'pending',
      openedAt: new Date(),
    });

    res.status(201).json({ trade, balance: user.balance });
  } catch (error) {
    next(error);
  }
};

// Close any trades where profit/loss was set directly in DB but status wasn't updated
const autoCloseStaleTrades = async (userId) => {
  const stale = await Trade.find({
    userId,
    status: 'pending',
    $or: [
      { profit: { $gt: 0 } },
      { loss:   { $gt: 0 } },
    ],
  });

  for (const trade of stale) {
    // Atomic claim — prevents double-processing if change stream also fires
    const claimed = await Trade.findOneAndUpdate(
      { _id: trade._id, status: 'pending' },
      { status: 'closed', closedAt: new Date() },
      { new: true }
    );
    if (!claimed) continue;

    const user = await User.findById(userId);
    if (!user) continue;

    let balanceReturn = claimed.amount || 0;
    if (claimed.profit > 0) {
      balanceReturn += claimed.profit;
    } else if (claimed.loss > 0) {
      balanceReturn = Math.max(0, balanceReturn - claimed.loss);
    }

    user.balance = parseFloat((user.balance + balanceReturn).toFixed(2));
    await user.save();

    const io = getIo();
    if (io) {
      io.to(userId.toString()).emit('balance_update', {
        balance: user.balance,
        trade: {
          _id:     claimed._id,
          symbol:  claimed.symbol,
          side:    claimed.side,
          amount:  claimed.amount,
          profit:  claimed.profit,
          loss:    claimed.loss,
          status:  'closed',
          closedAt: claimed.closedAt,
          openedAt: claimed.openedAt,
        },
      });
    }
  }
};

// ─── Get current user's trades ────────────────────────────────────────────────
const getMyTrades = async (req, res, next) => {
  try {
    // Fire-and-forget — don't block the response waiting for stale-trade cleanup
    autoCloseStaleTrades(req.user.id).catch(() => {});
    const trades = await Trade.find({ userId: req.user.id }).sort('-createdAt');
    res.json({ trades });
  } catch (error) {
    next(error);
  }
};

// ─── Admin: get all trades ────────────────────────────────────────────────────
const getAllTradesAdmin = async (req, res, next) => {
  try {
    const trades = await Trade.find()
      .sort('-createdAt')
      .populate('userId', 'name email');
    res.json({ trades });
  } catch (error) {
    next(error);
  }
};

// ─── Admin: get only pending trades (fast endpoint for the 60-sec window) ─────
const getPendingTradesAdmin = async (req, res, next) => {
  try {
    const trades = await Trade.find({ status: 'pending' })
      .sort('-openedAt')
      .populate('userId', 'name email balance');
    res.json({ trades });
  } catch (error) {
    next(error);
  }
};

// ─── Admin: set profit OR loss to close a trade and update balance ─────────────
const adminSetTradeResult = async (req, res, next) => {
  try {
    const { profit, loss } = req.body;

    const hasProfit = profit !== undefined && profit !== null;
    const hasLoss   = loss   !== undefined && loss   !== null;

    if (!hasProfit && !hasLoss) {
      return res.status(400).json({ message: 'Provide either profit or loss.' });
    }
    if (hasProfit && hasLoss) {
      return res.status(400).json({ message: 'Provide profit or loss, not both.' });
    }
    if (hasProfit && Number(profit) < 0) {
      return res.status(400).json({ message: 'Profit must be a positive number.' });
    }
    if (hasLoss && Number(loss) < 0) {
      return res.status(400).json({ message: 'Loss must be a positive number.' });
    }

    const trade = await Trade.findById(req.params.id);
    if (!trade) return res.status(404).json({ message: 'Trade not found.' });
    if (trade.status === 'closed') return res.status(400).json({ message: 'Trade is already closed.' });

    const user = await User.findById(trade.userId);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    // Return investment ± result
    let balanceReturn = trade.amount;
    let notifMsg;

    if (hasProfit) {
      const profitVal = parseFloat(Number(profit).toFixed(2));
      trade.profit = profitVal;
      balanceReturn += profitVal;
      notifMsg = `Trade ${trade.symbol} closed. Profit: +$${profitVal.toFixed(2)}`;
    } else {
      const lossVal = parseFloat(Number(loss).toFixed(2));
      trade.loss = lossVal;
      balanceReturn = Math.max(0, balanceReturn - lossVal);
      notifMsg = `Trade ${trade.symbol} closed. Loss: -$${lossVal.toFixed(2)}`;
    }

    trade.status = 'closed';
    trade.closedAt = new Date();
    await trade.save();

    user.balance = parseFloat((user.balance + balanceReturn).toFixed(2));
    await user.save();

    // Push real-time balance update to the user's socket room
    const io = getIo();
    if (io) {
      io.to(trade.userId.toString()).emit('balance_update', {
        balance: user.balance,
        trade: {
          _id:       trade._id,
          symbol:    trade.symbol,
          side:      trade.side,
          amount:    trade.amount,
          profit:    trade.profit,
          loss:      trade.loss,
          status:    trade.status,
          closedAt:  trade.closedAt,
          openedAt:  trade.openedAt,
        },
      });
    }

    await createNotification(user._id, 'trade_closed', 'Trade Closed', notifMsg);

    res.json({ trade, balance: user.balance });
  } catch (error) {
    next(error);
  }
};

// ─── Cancel a pending trade (user action) — returns amount to balance ──────────
const cancelTrade = async (req, res, next) => {
  try {
    const trade = await Trade.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id, status: 'pending' },
      { status: 'closed', closedAt: new Date() },
      { new: true }
    );
    if (!trade) return res.status(404).json({ message: 'Pending trade not found.' });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    // Return the invested amount with no profit or loss
    user.balance = parseFloat((user.balance + (trade.amount || 0)).toFixed(2));
    await user.save();

    const io = getIo();
    if (io) {
      io.to(req.user.id.toString()).emit('balance_update', {
        balance: user.balance,
        trade: {
          _id:      trade._id,
          symbol:   trade.symbol,
          side:     trade.side,
          amount:   trade.amount,
          profit:   trade.profit,
          loss:     trade.loss,
          status:   'closed',
          closedAt: trade.closedAt,
          openedAt: trade.openedAt,
        },
      });
    }

    res.json({ trade, balance: user.balance });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTradeOrder,
  getMyTrades,
  getAllTradesAdmin,
  getPendingTradesAdmin,
  adminSetTradeResult,
  cancelTrade,
};
