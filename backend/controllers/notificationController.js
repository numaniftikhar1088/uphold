const Notification = require('../models/Notification');

const createNotification = async (userId, type, title, message) => {
  const validTypes = ['trade_executed', 'trade_started', 'trade_closed', 'deposit_approved', 'withdraw_approved', 'kyc_verified', 'kyc_rejected'];
  const notificationType = validTypes.includes(type) ? type : 'trade_executed';

  try {
    await Notification.create({
      userId,
      type: notificationType,
      title,
      message,
    });
  } catch (error) {
    console.error('Notification creation failed:', error);
  }
};

const getMyNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ userId: req.user.id }).sort('-createdAt');
    res.json({ notifications });
  } catch (error) {
    next(error);
  }
};

const markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification || notification.userId.toString() !== req.user.id) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    notification.read = true;
    await notification.save();
    res.json({ notification });
  } catch (error) {
    next(error);
  }
};

const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany({ userId: req.user.id, read: false }, { read: true });
    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createNotification,
  getMyNotifications,
  markAsRead,
  markAllAsRead,
};
