
const ActivityLog = require("../models/ActivityLog");

const logActivity = async ({
  userId,
  action,
  entityType,
  entityId = null,
  description,
  details = {},
}) => {
  try {
    if (!userId) {
      console.error("Activity log skipped: User ID is missing.");
      return;
    }

    await ActivityLog.create({
      performedBy: userId,
      action,
      entityType,
      entityId,
      description,
      details,
    });
  } catch (error) {
    // Audit logging should not interrupt the main operation.
    console.error("Activity log error:", error.message);
  }
};

module.exports = logActivity;
