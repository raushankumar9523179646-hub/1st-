/**
 * The purpose of this file is to explicitly define the API routing for the Stories system.
 */
const express = require('express');
const router = express.Router();
const { 
    createStory, 
    getActiveStories, 
    getStoriesByUser, 
    deleteStory 
} = require('./story.controller');
const { protect } = require('../../middleware/authMiddleware');

// ==========================================
// Public Routes
// ==========================================
// Public fetching for the frontend "stories ring"
router.get('/feed', getActiveStories); 
router.get('/user/:userId', getStoriesByUser);

// ==========================================
// Private Routes (Requires Login)
// ==========================================
// Adding or deleting a personal story
router.use(protect);
router.post('/', createStory);
router.delete('/:storyId', deleteStory);

module.exports = router;
