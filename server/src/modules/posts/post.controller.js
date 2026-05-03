const postService = require('./post.service');
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const createPost = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const postData = req.body;
        const newPost = await postService.createPost(userId, postData);
        return res.status(201).json({ success: true, data: newPost });
    } catch (error) {
        next(error);
    }
};

const getPostById = async (req, res, next) => {
    try {
        const postId = req.params.postId;
        if (!UUID_REGEX.test(String(postId))) {
            return res.status(400).json({ success: false, message: 'Invalid post id format' });
        }
        const post = await postService.getPostById(postId);
        return res.status(200).json({ success: true, data: post });
    } catch (error) {
        next(error);
    }
};

const getFeed = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const posts = await postService.getFeed(page, limit);
        return res.status(200).json({ success: true, data: posts });
    } catch (error) {
        next(error);
    }
};

const getPostsByAuthor = async (req, res, next) => {
    try {
        const { userId } = req.params;
        if (!UUID_REGEX.test(String(userId))) {
            return res.status(400).json({ success: false, message: 'Invalid user id format' });
        }
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const posts = await postService.getPostsByAuthor(userId, page, limit);
        return res.status(200).json({ success: true, data: posts });
    } catch (error) {
        next(error);
    }
};

const updatePost = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const postId = req.params.postId;
        if (!UUID_REGEX.test(String(postId))) {
            return res.status(400).json({ success: false, message: 'Invalid post id format' });
        }
        const updateData = req.body;
        const updatedPost = await postService.updatePost(postId, userId, updateData);
        return res.status(200).json({ success: true, data: updatedPost });
    } catch (error) {
        next(error);
    }
};

const deletePost = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const postId = req.params.postId;
        if (!UUID_REGEX.test(String(postId))) {
            return res.status(400).json({ success: false, message: 'Invalid post id format' });
        }
        await postService.deletePost(postId, userId);
        return res.status(200).json({ success: true, message: 'Post deleted successfully' });
    } catch (error) {
        next(error);
    }
};

module.exports = { createPost, getPostById, getFeed, getPostsByAuthor, updatePost, deletePost };
