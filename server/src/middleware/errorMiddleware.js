const logger = require('../utils/logger');

const notFound = (req, res, next) => {
    const error = new Error(`Route not found: ${req.originalUrl}`);
    error.statusCode = 404;
    next(error);
};

const errorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    let statusCode = err.statusCode || err.status || 500;
    let message = err.message || 'Internal server error';

    if (err.name === 'CastError') {
        statusCode = 400;
        message = 'Invalid resource identifier';
    }

    if (err.name === 'ValidationError') {
        statusCode = 400;
        message = Object.values(err.errors)
            .map((validationError) => validationError.message)
            .join(', ');
    }

    if (err.name === 'JsonWebTokenError') {
        statusCode = 401;
        message = 'Invalid authentication token';
    }

    if (err.name === 'TokenExpiredError') {
        statusCode = 401;
        message = 'Authentication token expired';
    }

    if (err.code === 11000) {
        statusCode = 409;
        const duplicateFields = Object.keys(err.keyValue || {}).join(', ');
        message = duplicateFields
            ? `Duplicate value for: ${duplicateFields}`
            : 'Duplicate value error';
    }

    if (err.name === 'MulterError') {
        statusCode = 400;
        message = err.message;
    }

    if (statusCode >= 500) {
        logger.error('Unhandled request error', {
            path: req.originalUrl,
            method: req.method,
            message: err.message,
            stack: err.stack,
        });
    }

    return res.status(statusCode).json({
        success: false,
        message,
        ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
    });
};

module.exports = {
    notFound,
    errorHandler,
};
