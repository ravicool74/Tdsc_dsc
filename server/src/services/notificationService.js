import Notification from '../models/Notification.js';

export const createNotification = async ({
  recipientUserId,
  title,
  message,
  type = 'INFO',
  relatedEntity = '',
  relatedId = '',
}) => {
  if (!recipientUserId) return null;
  try {
    return await Notification.create({
      recipientUserId,
      title,
      message,
      type,
      relatedEntity,
      relatedId: relatedId ? String(relatedId) : '',
    });
  } catch (err) {
    console.error('[Notification] Failed to create notification:', err.message);
    return null;
  }
};
