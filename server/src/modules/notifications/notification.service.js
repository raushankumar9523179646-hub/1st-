/**
 * The purpose of this file is to handle the business logic for Notifications.
 * It safely manages generating new alerts for users and marking old ones as read.
 */
const { query } = require('../../config/database');
const NOTIFICATION_TYPES = new Set(['LIKE', 'FOLLOW', 'COMMENT', 'PAYMENT', 'STORY_TIP']);

const mapNotificationRow = (row) => {
    if (!row) return null;
    return {
        _id: row.notification_id || row.id,
        recipientId: row.recipient_id,
        senderId: row.sender_id
            ? {
                _id: row.sender_id,
                id: row.sender_id,
                name: row.sender_name,
                profilePicture: row.sender_profile_picture || '',
            }
            : null,
        type: row.type,
        referencedEntityId: row.referenced_entity_id,
        message: row.message,
        isRead: row.is_read,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
};

const createNotification = async (recipientId, notificationData) => {
    // 1. Validation: Completely ensure someone doesn't notify themselves 
    //    (e.g., if you like your own post, you don't need a bell alert!)
    if (notificationData.senderId && recipientId.toString() === notificationData.senderId.toString()) {
         return null; // Silently exit the function gracefully
    }

    if (!NOTIFICATION_TYPES.has(notificationData.type)) {
        const error = new Error('Invalid notification type');
        error.statusCode = 400;
        throw error;
    }

    const result = await query(
        `
            INSERT INTO notifications (recipient_id, sender_id, type, referenced_entity_id, message)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING
                id,
                recipient_id,
                sender_id,
                type,
                referenced_entity_id,
                message,
                is_read,
                created_at,
                updated_at
        `,
        [
            recipientId,
            notificationData.senderId || null,
            notificationData.type,
            notificationData.referencedEntityId ? String(notificationData.referencedEntityId) : null,
            notificationData.message,
        ],
    );

    return mapNotificationRow(result.rows[0]);
};

const getUserNotifications = async (userId, limit = 20) => {
    const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const result = await query(
        `
            SELECT
                n.id AS notification_id,
                n.recipient_id,
                n.sender_id,
                n.type,
                n.referenced_entity_id,
                n.message,
                n.is_read,
                n.created_at,
                n.updated_at,
                s.name AS sender_name,
                s.profile_picture AS sender_profile_picture
            FROM notifications n
            LEFT JOIN users s ON s.id = n.sender_id
            WHERE n.recipient_id = $1
            ORDER BY n.created_at DESC
            LIMIT $2
        `,
        [userId, safeLimit],
    );
    return result.rows.map(mapNotificationRow);
};

const markAsRead = async (notificationId, userId) => {
    const target = await query(
        `
            SELECT id, recipient_id
            FROM notifications
            WHERE id = $1
            LIMIT 1
        `,
        [notificationId],
    );

    const notification = target.rows[0];
    if (!notification) {
        const error = new Error('Notification not found');
        error.statusCode = 404;
        throw error;
    }

    // 2. Validation: Ensure the person trying to mark it read actually owns the notification!
    if (notification.recipient_id.toString() !== userId.toString()) {
        const error = new Error('Forbidden: You can only edit your own notifications');
        error.statusCode = 403;
        throw error;
    }

    await query(
        `
            UPDATE notifications
            SET is_read = true, updated_at = now()
            WHERE id = $1
        `,
        [notificationId],
    );
    
    return true; // Used by frontend to remove the red unread dot
};

// Bulk-mark every unread notification for the logged-in user as read.
const markAllAsRead = async (userId) => {
    const result = await query(
        `
            UPDATE notifications
            SET is_read = true, updated_at = now()
            WHERE recipient_id = $1 AND is_read = false
            RETURNING id
        `,
        [userId],
    );
    return result.rowCount || 0;
};

const getUnreadCount = async (userId) => {
    const result = await query(
        `
            SELECT COUNT(*)::int AS count
            FROM notifications
            WHERE recipient_id = $1 AND is_read = false
        `,
        [userId],
    );
    return result.rows[0]?.count || 0;
};

module.exports = {
    createNotification,
    getUserNotifications,
    markAsRead,
    markAllAsRead,
    getUnreadCount
};
