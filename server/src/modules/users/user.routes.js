/**
 * The purpose of this file is to define the users API.
 * It systematically maps incoming HTTP endpoints to their corresponding controller actions.
 */
const express = require('express');
const router = express.Router();

const {
    getUserProfile,
    updateUserProfile,
    uploadProfilePicture,
    deleteUserProfile,
    getPublicProfile,
    searchUsers,
} = require('./user.controller');
const { upload } = require('../../middleware/uploadMiddleware');

// Import our security middleware
const { protect } = require('../../middleware/authMiddleware');

// ==========================================
// Public Routes (no auth required)
// ==========================================
// NOTE: Declare specific string paths BEFORE the dynamic `/:userId` catch,
// otherwise "/search" would be captured as a userId param.
router.get('/search', searchUsers);

// ==========================================
// Private Routes (current user)
// ==========================================
router.route('/profile')
    .get(protect, getUserProfile)
    .put(protect, updateUserProfile)
    .delete(protect, deleteUserProfile);

router.route('/profile/picture')
    .post(protect, upload.single('profilePicture'), uploadProfilePicture);

// ==========================================
// Public by-id route — MUST be last to avoid shadowing literal paths above
// ==========================================
router.get('/:userId', getPublicProfile);

module.exports = router;
