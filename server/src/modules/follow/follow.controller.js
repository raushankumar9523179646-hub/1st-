const followService = require('./follow.service');
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const assertValidUserId = (userId) => {
    if (!UUID_REGEX.test(String(userId))) {
        const error = new Error('Invalid user id format');
        error.statusCode = 400;
        throw error;
    }
};

const followUser = async (req, res, next) => {
    try {
        const followerId = req.user.id;
        const followingId = req.params.userId;
        assertValidUserId(followingId);
        const result = await followService.followUser(followerId, followingId);
        return res.status(201).json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

const unfollowUser = async (req, res, next) => {
    try {
        const followerId = req.user.id;
        const followingId = req.params.userId;
        assertValidUserId(followingId);
        const result = await followService.unfollowUser(followerId, followingId);
        return res.status(200).json({ success: true, message: 'Successfully unfollowed' });
    } catch (error) {
        next(error);
    }
};

const getFollowers = async (req, res, next) => {
    try {
        const userId = req.params.userId;
        assertValidUserId(userId);
        const followers = await followService.getFollowers(userId);
        return res.status(200).json({ success: true, data: followers });
    } catch (error) {
        next(error);
    }
};

const getFollowing = async (req, res, next) => {
    try {
        const userId = req.params.userId;
        assertValidUserId(userId);
        const following = await followService.getFollowing(userId);
        return res.status(200).json({ success: true, data: following });
    } catch (error) {
        next(error);
    }
};

module.exports = { followUser, unfollowUser, getFollowers, getFollowing };
