/**
 * The purpose of this file is to protect private routes.
 * It securely verifies the user's login status by inspecting the incoming HTTP headers
 * for a valid JSON Web Token (JWT).
 */
const { verifyToken } = require('../utils/token');
const { findUserById } = require('../modules/users/user.repository');
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const protect = async (req, res, next) => {
    try {
        let token;

        // 1. Check if the token exists in the 'Authorization' header
        if (
            req.headers.authorization &&
            req.headers.authorization.startsWith('Bearer')
        ) {
            // Extract the token (it looks like "Bearer <token>")
            token = req.headers.authorization.split(' ')[1];
        }

        // If there's no token at all, reject the request
        if (!token) {
            const error = new Error('Not authorized: No token provided');
            error.statusCode = 401;
            return next(error);
        }

        // 2. Verify the token using our centralized utility
        const decoded = verifyToken(token);
        if (!decoded?.id || !UUID_REGEX.test(String(decoded.id))) {
            const error = new Error('Not authorized: Invalid token payload');
            error.statusCode = 401;
            return next(error);
        }

        const user = await findUserById(decoded.id);

        if (!user) {
            const error = new Error('Not authorized: User no longer exists');
            error.statusCode = 401;
            return next(error);
        }

        // 3. Attach the decoded payload (user ID) to the request object
        req.user = {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            profilePicture: user.profilePicture,
        };

        // 4. Move on to the controller (e.g. getProfile)
        return next();
    } catch (error) {
        if (!error.statusCode && ['JsonWebTokenError', 'TokenExpiredError'].includes(error.name)) {
            error.statusCode = 401;
        }

        return next(error);
    }
};

module.exports = { protect };
