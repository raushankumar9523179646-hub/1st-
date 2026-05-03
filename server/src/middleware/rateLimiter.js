/**
 * The purpose of this file is to define rate-limiting boundaries.
 * It strictly protects the server from DDoS attacks, API spam, and password brute-forcing.
 */
const rateLimit = require('express-rate-limit');

const isProduction = process.env.NODE_ENV === 'production';

// ==========================================
// 1. Standard Global API Limiter
// ==========================================
// A single authenticated session easily burns 100+ requests per 15 min
// (notification polling + feed scroll + image fetches + dev HMR reloads),
// so we pick a ceiling that protects against spam without punishing real users.
const globalApiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: isProduction ? 600 : 2000,
    message: {
        success: false,
        message: 'Too many requests from this IP address. Please try again after 15 minutes.',
    },
    standardHeaders: true,
    legacyHeaders: false,
});

// ==========================================
// 2. Specific Security Limiter (For Auth)
// ==========================================
// Brute-force protection: tight in production (5 / 15m),
// relaxed in dev so you don't lock yourself out while iterating.
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: isProduction ? 10 : 100,
    message: {
        success: false,
        message: 'Too many login or registration attempts from this IP. To protect this account, please try again after 15 minutes.',
    },
    standardHeaders: true,
    legacyHeaders: false,
    // Successful logins shouldn't count against the brute-force budget.
    skipSuccessfulRequests: true,
});

module.exports = {
    globalApiLimiter,
    authLimiter,
};
