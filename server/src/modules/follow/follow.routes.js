/**
 * The purpose of this file is to explicitly define the API routing for the Follow system.
 * It strictly routes endpoints to: follow a user, unfollow a user, get followers, and get following.
 */
const express = require('express');
const router = express.Router();

const { 
    followUser, 
    unfollowUser, 
    getFollowers, 
    getFollowing 
} = require('./follow.controller');
const { protect } = require('../../middleware/authMiddleware');

// ==========================================
// Public Routes
// ==========================================
// Anyone can view who follows who (no login required)
router.get('/:userId/followers', getFollowers);
router.get('/:userId/following', getFollowing);

// ==========================================
// Private Routes (Requires Login)
// ==========================================
router.use(protect);

// e.g. POST /api/follows/12345/follow
router.post('/:userId/follow', followUser);
router.post('/:userId/unfollow', unfollowUser);

module.exports = router;
