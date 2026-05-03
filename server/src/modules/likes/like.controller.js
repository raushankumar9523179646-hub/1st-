const likeService = require('./like.service');
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ALLOWED_TARGET_TYPES = new Set(['Post', 'Story']);

const toggleLike = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { targetId, targetType } = req.body;
        if (!UUID_REGEX.test(String(targetId))) {
            return res.status(400).json({ success: false, message: 'Invalid target id format' });
        }
        if (!ALLOWED_TARGET_TYPES.has(targetType)) {
            return res.status(400).json({ success: false, message: 'Invalid target type' });
        }
        const result = await likeService.toggleLike(userId, targetId, targetType);
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

const getLikes = async (req, res, next) => {
    try {
        const { targetId, targetType } = req.query;
        if (!UUID_REGEX.test(String(targetId))) {
            return res.status(400).json({ success: false, message: 'Invalid target id format' });
        }
        if (!ALLOWED_TARGET_TYPES.has(targetType)) {
            return res.status(400).json({ success: false, message: 'Invalid target type' });
        }
        const likes = await likeService.getLikesOnTarget(targetId, targetType);
        return res.status(200).json({ success: true, data: likes });
    } catch (error) {
        next(error);
    }
};

module.exports = { toggleLike, getLikes };
