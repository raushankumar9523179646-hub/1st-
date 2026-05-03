const jwt = require('jsonwebtoken');
const env = require('../config/env');

const JWT_SECRET = env.JWT_SECRET;
const JWT_EXPIRES_IN = env.JWT_EXPIRES_IN;

const generateToken = (userId) => {
    if (!userId) {
        throw new Error('User ID is required to generate a token');
    }

    return jwt.sign({ id: userId }, JWT_SECRET, {
        expiresIn: JWT_EXPIRES_IN,
    });
};

const verifyToken = (token) => {
    if (!token) {
        throw new Error('Token is required');
    }

    return jwt.verify(token, JWT_SECRET);
};

module.exports = {
    generateToken,
    verifyToken
};
