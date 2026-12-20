const Notification = require('../models/Notification');
const ApiResponse = require('../utils/ApiResponse');

const getMyNotifications = async (req, res, next) => {
  try {
    const { limit = 30 } = req.query;
    const filter = {
      $or: [
        { recipientUserId: req.user._id },
        { recipientRoles: req.user.role },
      ],
    };

    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit, 10) || 30)
      .lean();

    const userIdStr = req.user._id.toString();
    const enriched = notifications.map((n) => ({
      ...n,
      isRead: (n.readBy || []).some((id) => id.toString() === userIdStr),
    }));

    const unreadCount = enriched.filter((n) => !n.isRead).length;
    ApiResponse.success(res, { notifications: enriched, unreadCount });
  } catch (error) {
    next(error);
  }
};

const markAsRead = async (req, res, next) => {
  try {
    await Notification.findByIdAndUpdate(req.params.id, {
      $addToSet: { readBy: req.user._id },
    });
    ApiResponse.success(res, {}, 'Notification marked as read.');
  } catch (error) {
    next(error);
  }
};

const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      {
        $or: [
          { recipientUserId: req.user._id },
          { recipientRoles: req.user.role },
        ],
      },
      { $addToSet: { readBy: req.user._id } }
    );
    ApiResponse.success(res, {}, 'All notifications marked as read.');
  } catch (error) {
    next(error);
  }
};

module.exports = { getMyNotifications, markAsRead, markAllAsRead };
