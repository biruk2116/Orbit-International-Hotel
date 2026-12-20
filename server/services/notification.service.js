const Notification = require('../models/Notification');
const { emitToUser, emitToRoles } = require('./socket.service');

const createNotification = async ({
  recipientUserId = null,
  recipientRoles = [],
  type = 'system',
  title,
  message,
  link = '',
  metadata = {},
}) => {
  try {
    const notification = await Notification.create({
      recipientUserId,
      recipientRoles,
      type,
      title,
      message,
      link,
      metadata,
    });

    if (recipientUserId) {
      emitToUser(recipientUserId, 'notification:new', notification);
    }
    if (recipientRoles && recipientRoles.length > 0) {
      emitToRoles(recipientRoles, 'notification:new', notification);
    }

    return notification;
  } catch (err) {
    console.error('[NotificationService]', err.message);
    return null;
  }
};

module.exports = { createNotification };
