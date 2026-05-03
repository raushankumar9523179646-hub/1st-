/**
 * The purpose of this file is to contain the business logic.
 * It explicitly maps out and implements the authentication logic such as securely hashing passwords, 
 * verifying credentials, and issuing JSON Web Tokens (JWT) for sessions.
 */

const { hashPassword, comparePasswords } = require('../../utils/hash');
const { generateToken } = require('../../utils/token');
const {
    createUser,
    findUserByEmail,
    findUserById,
    normalizeEmail,
} = require('../users/user.repository');

const registerUser = async (userData) => {
    const { email, password, name } = userData;
    const normalizedEmail = normalizeEmail(email);

    // 1. Check if user already exists in DB
    const existingUser = await findUserByEmail(normalizedEmail);
    if (existingUser) {
        const error = new Error('User already exists');
        error.statusCode = 400; // Bad request
        throw error;
    }

    // 2. Hash the password before saving using centralized utility
    const hashedPassword = await hashPassword(password);

    // 3. Create and save the new user
    const newUser = await createUser({
        name,
        email: normalizedEmail,
        password: hashedPassword
    });

    return { id: newUser._id, email: newUser.email, name: newUser.name };
};

const loginUser = async (credentials) => {
    const { email, password } = credentials;
    const normalizedEmail = normalizeEmail(email);

    // 1. Find the user in DB
    const user = await findUserByEmail(normalizedEmail);
    if (!user) {
        const error = new Error('Invalid email or password');
        error.statusCode = 401; // Unauthorized
        throw error;
    }

    // 2. Verify password match using centralized utility
    const isMatch = await comparePasswords(password, user.password);
    if (!isMatch) {
         const error = new Error('Invalid email or password');
         error.statusCode = 401;
         throw error;
    }

    // 3. Generate JWT Token using our centralized utility
    const token = generateToken(user.id);

    return { 
        token, 
        user: { id: user.id, _id: user.id, email: user.email, name: user.name } 
    };
};

const getUserProfile = async (userId) => {
    // Fetch user details but omit the sensitive password field
    const user = await findUserById(userId);
    if (!user) {
         const error = new Error('User not found');
         error.statusCode = 404;
         throw error;
    }
    return user;
};

module.exports = {
    registerUser,
    loginUser,
    getUserProfile
};
