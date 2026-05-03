const storyService = require('./story.service');

const createStory = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const storyData = req.body;
        const newStory = await storyService.createStory(userId, storyData);
        return res.status(201).json({ success: true, data: newStory });
    } catch (error) {
        next(error);
    }
};

const getActiveStories = async (req, res, next) => {
    try {
        const stories = await storyService.getActiveStories();
        return res.status(200).json({ success: true, data: stories });
    } catch (error) {
        next(error);
    }
};

const getStoriesByUser = async (req, res, next) => {
    try {
        const userId = req.params.userId;
        const stories = await storyService.getStoriesByUser(userId);
        return res.status(200).json({ success: true, data: stories });
    } catch (error) {
        next(error);
    }
};

const deleteStory = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const storyId = req.params.storyId;
        await storyService.deleteStory(storyId, userId);
        return res.status(200).json({ success: true, message: 'Story deleted successfully' });
    } catch (error) {
        next(error);
    }
};

module.exports = { createStory, getActiveStories, getStoriesByUser, deleteStory };
