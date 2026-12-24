const ActivityLog = require('../models/ActivityLog');

const logActivity = async ({
  actor = null,
  action,
  module,
  entityType = '',
  entityId = '',
  description,
  result = 'success',
  metadata = {},
}) => {
  try {
    await ActivityLog.create({
      actorId: actor?._id || null,
      actorName: actor?.name || 'System',
      actorRole: actor?.role || 'system',
      action,
      module,
      entityType,
      entityId: entityId ? entityId.toString() : '',
      description,
      result,
      metadata,
    });
  } catch (err) {
    console.error('[ActivityService]', err.message);
  }
};

module.exports = { logActivity };
