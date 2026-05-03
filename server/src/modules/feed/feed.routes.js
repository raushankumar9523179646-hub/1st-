/**
 * The purpose of this file is to map the API endpoints for the Aggregated Timeline Feed.
 */
const express = require('express');
const router = express.Router();
const { getPersonalizedFeed } = require('./feed.controller');
const { protect } = require('../../middleware/authMiddleware');

// ==========================================
// Main Personal Timeline
// ==========================================
// A specialized feed requires knowing EXACTLY who is asking so we can map their follows, 
// so this MUST be rigidly protected!
router.use(protect);

// GET /api/feed
// Returns the ultimate personalized timeline (Stories + Posts of followed users)
router.get('/', getPersonalizedFeed); 

module.exports = router;
