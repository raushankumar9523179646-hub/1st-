/**
 * The purpose of this file is to map the API endpoints for Notification interactions.
 * It systematically locks down all notification operations to logged-in users only.
 */
const express = require('express');
const router = express.Router();
const {
    getNotifications,
    markAsRead,
    markAllAsRead,
    getUnreadCount,
} = require('./notification.controller');
const { protect } = require('../../middleware/authMiddleware');

// ==========================================
// Private User Routes
// ==========================================
// A user must be logged in with a JWT token to ever access a notification!
router.use(protect);

// Retrieve the user's notification list for the bell icon drop-down
router.get('/', getNotifications);

// Lightweight: just the unread count for navbar badge polling
router.get('/unread-count', getUnreadCount);

// Bulk mark-all-read (keep this BEFORE the :notificationId route so
// the literal path segment "read-all" isn't swallowed by the dynamic param)
router.put('/read-all', markAllAsRead);

// Toggles the 'unread' database status so the red dot disappears
router.put('/:notificationId/read', markAsRead);

module.exports = router;
