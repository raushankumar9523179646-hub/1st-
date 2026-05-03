/**
 * The purpose of this file is to map the API endpoints for Like interactions.
 */
const express = require('express');
const router = express.Router();
const { toggleLike, getLikes } = require('./like.controller');
const { protect } = require('../../middleware/authMiddleware');

// Get all users who liked a specific post/story (Public)
// e.g. GET /api/likes?targetId=123&targetType=Post
router.get('/', getLikes);

// Toggle a like on a post/story (Private)
// Expects JSON body: { "targetId": "123", "targetType": "Post" }
router.post('/toggle', protect, toggleLike);

module.exports = router;
