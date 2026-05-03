const userService = require('./user.service');
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const getUserProfile = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const profile = await userService.getProfile(userId);
        return res.status(200).json({ success: true, data: profile });
    } catch (error) {
        next(error);
    }
};

const updateUserProfile = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const updateData = req.body;
        const updatedProfile = await userService.updateProfile(userId, updateData);
        return res.status(200).json({ success: true, message: 'Profile updated successfully', data: updatedProfile });
    } catch (error) {
        next(error);
    }
};

const uploadProfilePicture = async (req, res, next) => {
    try {
        const userId = req.user.id;
        if (!req.file) {
             return res.status(400).json({ success: false, message: 'No image file uploaded' });
        }
        const updatedProfile = await userService.uploadPicture(userId, req.file);
        return res.status(200).json({ success: true, message: 'Profile picture uploaded successfully', data: updatedProfile });
    } catch (error) {
        next(error);
    }
};

const deleteUserProfile = async (req, res, next) => {
    try {
        const userId = req.user.id;
        await userService.deleteProfile(userId);
        return res.status(200).json({ success: true, message: 'User profile deleted successfully' });
    } catch (error) {
        next(error);
    }
};

const getPublicProfile = async (req, res, next) => {
    try {
        const { userId } = req.params;
        const profile = await userService.getPublicProfile(userId);
        return res.status(200).json({ success: true, data: profile });
    } catch (error) {
        next(error);
    }
};

const searchUsers = async (req, res, next) => {
    try {
        const { q, limit, excludeId } = req.query;
        // `excludeId` lets the frontend skip the signed-in user from the result set
        // without the search route needing to be protected.
        const excludeUserId = excludeId && UUID_REGEX.test(excludeId) ? excludeId : null;
        const results = await userService.searchUsers(
            q,
            parseInt(limit, 10) || 15,
            excludeUserId
        );
        return res.status(200).json({ success: true, data: results });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getUserProfile,
    updateUserProfile,
    uploadProfilePicture,
    deleteUserProfile,
    getPublicProfile,
    searchUsers,
};
