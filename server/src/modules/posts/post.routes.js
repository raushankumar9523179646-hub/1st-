/**
 * The purpose of this file is to map the API endpoints for post interactions.
 * It systematically groups public routes vs protected routes.
 */
const express = require('express');
const router = express.Router();
const {
    createPost,
    getPostById,
    getFeed,
    getPostsByAuthor,
    updatePost,
    deletePost
} = require('./post.controller');
const { protect } = require('../../middleware/authMiddleware');

// ==========================================
// Public Routes
// ==========================================
// Anyone can view the overall feed, a specific post, or a user's posts
router.get('/feed', getFeed);
router.get('/by/:userId', getPostsByAuthor);
router.get('/:postId', getPostById);

// ==========================================
// Private Routes (Requires Login)
// ==========================================
router.use(protect);

router.post('/', createPost);
router.put('/:postId', updatePost);
router.delete('/:postId', deletePost);

module.exports = router;
