const feedService = require('./feed.service');

const getPersonalizedFeed = async (req, res, next) => {
    try {
        const userId = req.user.id; 
        const cursor = req.query.cursor || null;
        const limit = parseInt(req.query.limit) || 10;
        
        const feedData = await feedService.getAggregatedFeed(userId, cursor, limit);
        res.status(200).json({ success: true, data: feedData });
    } catch (error) {
        next(error);
    }
};

module.exports = { getPersonalizedFeed };
