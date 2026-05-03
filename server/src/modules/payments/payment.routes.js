/**
 * The purpose of this file is to map the API endpoints for Payment interactions.
 */
const express = require('express');
const router = express.Router();
const { createIntent, getHistory, webhookListener } = require('./payment.controller');
const { protect } = require('../../middleware/authMiddleware');

// ==========================================
// System Routes
// ==========================================
// Third-party processors (like Stripe) send their webhooks directly server-to-server.
// This route absolutely cannot be protected by the user's JWT because Stripe does not have a user token!
router.post('/webhook', webhookListener);

// ==========================================
// Private User Routes
// ==========================================
// Generates the secret for the frontend to open a credit card typing field
router.post('/intent', protect, createIntent); 

// Retrieve past purchases or tips
router.get('/history', protect, getHistory);   

module.exports = router;
