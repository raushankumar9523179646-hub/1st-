/**
 * User Service
 * This file contains the core business logic for the users module.
 * The main responsibility of this file is profile data processing, data validation, 
 * and executing database queries.
 */

const {
    findUserByEmail,
    findUserById,
    updateUserProfile: updateUserProfileRecord,
    deleteUserById,
    searchUsersByQuery,
    normalizeEmail,
} = require('./user.repository');

const getProfile = async (userId) => {
    // Database Query: Find the user but securely omit the password field
    const user = await findUserById(userId);
    if (!user) {
        const error = new Error('User not found');
        error.statusCode = 404;
        throw error;
    }
    return user;
};

const updateProfile = async (userId, updateData) => {
    // Data Processing: Extract specific allowed fields
    const { name, email } = updateData;
    
    // Validation: Ensure email format is basic string if provided
    if (email && (typeof email !== 'string' || !email.includes('@'))) {
        const error = new Error('Please provide a valid email format for updating');
        error.statusCode = 400; // Bad Request
        throw error;
    }

    if (name && name.trim().length < 2) {
        const error = new Error('Name must be at least 2 characters long');
        error.statusCode = 400;
        throw error;
    }

    // Database Query: Find existing user
    const user = await findUserById(userId);
    if (!user) {
        const error = new Error('User not found');
        error.statusCode = 404;
        throw error;
    }

    // Checking if the new email already exists in the database belonging to someone else
    if (email) {
        const normalizedEmail = normalizeEmail(email);

        if (normalizedEmail !== user.email) {
            const emailExists = await findUserByEmail(normalizedEmail);
            if (emailExists) {
                const error = new Error('Email is already taken by another user');
                error.statusCode = 400;
                throw error;
            }
            user.email = normalizedEmail;
        }
    }

    if (name) user.name = name;

    // Database Query: Save the changes
    const updatedUser = await updateUserProfileRecord(userId, {
        name: user.name,
        email: user.email,
    });
    
    if (!updatedUser) {
        const error = new Error('User not found');
        error.statusCode = 404;
        throw error;
    }

    return { 
        _id: updatedUser._id,
        id: updatedUser._id, 
        name: updatedUser.name, 
        email: updatedUser.email,
        profilePicture: updatedUser.profilePicture
    };
};

const uploadPicture = async (userId, fileData) => {
    // Validation: Ensure valid file data exists
    if (!fileData || !fileData.filename) {
        const error = new Error('Invalid file data provided for processing');
        error.statusCode = 400;
        throw error;
    }

    // Database Query
    const user = await findUserById(userId);
    if (!user) {
        const error = new Error('User not found');
        error.statusCode = 404;
        throw error;
    }
    
    // Data Processing: Format the final URL
    // In reality, you'd integrate AWS S3 paths here or Cloudinary logic
    const pictureUrl = `/uploads/${fileData.filename}`;
    
    const updatedUser = await updateUserProfileRecord(userId, { profilePicture: pictureUrl });
    if (!updatedUser) {
        const error = new Error('User not found');
        error.statusCode = 404;
        throw error;
    }

    return pictureUrl;
};

const deleteProfile = async (userId) => {
    // Database Query: Destroy the record entirely from MongoDB
    const user = await deleteUserById(userId);
    if (!user) {
        const error = new Error('User not found');
        error.statusCode = 404;
        throw error;
    }
    // Return true to indicate successful deletion
    return true;
};

const getPublicProfile = async (userId) => {
    // Only expose safe, public fields — never the email or password
    const user = await findUserById(userId);
    if (!user) {
        const error = new Error('User not found');
        error.statusCode = 404;
        throw error;
    }
    return {
        _id: user._id,
        name: user.name,
        profilePicture: user.profilePicture,
        followersCount: user.followersCount,
        followingCount: user.followingCount,
        createdAt: user.createdAt,
    };
};

const searchUsers = async (query, limit = 15, excludeUserId = null) => {
    const trimmed = (query || '').trim();
    if (!trimmed) return [];
    return searchUsersByQuery({
        searchTerm: trimmed,
        limit,
        excludeUserId,
    });
};

module.exports = {
    getProfile,
    updateProfile,
    uploadPicture,
    deleteProfile,
    getPublicProfile,
    searchUsers,
};
