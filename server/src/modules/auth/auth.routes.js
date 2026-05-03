/**
 * The purpose of this file is to map HTTP routes for authentication.
 * It defines the API endpoints and delegates the request handling to the controller.
 */
const express = require('express');
const router = express.Router();

// Import controller functions and middleware
const { register, login, getProfile } = require('./auth.controller');
const { protect } = require('../../middleware/authMiddleware');
const { authLimiter } = require('../../middleware/rateLimiter');
const validateRequest = require('../../middleware/validateRequest');
const { registerSchema, loginSchema } = require('./auth.validation');

// @route   POST /api/auth/register
// @desc    Register a new user
router.post('/register', authLimiter, validateRequest(registerSchema), register);

// @route   POST /api/auth/login
// @desc    Authenticate user and get token
router.post('/login', authLimiter, validateRequest(loginSchema), login);

// @route   GET /api/auth/profile
// @desc    Get authenticated user's profile
router.get('/profile', protect, getProfile);

module.exports = router;
