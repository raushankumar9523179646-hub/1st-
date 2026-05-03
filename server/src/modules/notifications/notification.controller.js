const notificationService = require('./notification.service');
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const getNotifications = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const notifications = await notificationService.getUserNotifications(userId);
        return res.status(200).json({ success: true, data: notifications });
    } catch (error) {
        next(error);
    }
};

const markAsRead = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const notificationId = req.params.notificationId;
        if (!UUID_REGEX.test(String(notificationId))) {
            return res.status(400).json({ success: false, message: 'Invalid notification id format' });
        }
        await notificationService.markAsRead(notificationId, userId);
        return res.status(200).json({ success: true, message: 'Notification marked as read' });
    } catch (error) {
        next(error);
    }
};

const markAllAsRead = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const count = await notificationService.markAllAsRead(userId);
        return res.status(200).json({
            success: true,
            message: `${count} notification(s) marked as read`,
            data: { updated: count },
        });
    } catch (error) {
        next(error);
    }
};

const getUnreadCount = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const count = await notificationService.getUnreadCount(userId);
        return res.status(200).json({ success: true, data: { count } });
    } catch (error) {
        next(error);
    }
};

module.exports = { getNotifications, markAsRead, markAllAsRead, getUnreadCount };
