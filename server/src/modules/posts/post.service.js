/**
 * The purpose of this file is to contain the business logic for Posts.
 * It handles all the data processing, validation, and database queries for post management.
 */
const { query } = require('../../config/database');
const { findUserById } = require('../users/user.repository');

const mapPostRow = (row) => {
    if (!row) return null;
    return {
        _id: row.post_id || row.id,
        content: row.content,
        mediaUrl: row.media_url,
        likesCount: row.likes_count,
        commentsCount: row.comments_count,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        authorId: row.author_id
            ? {
                _id: row.author_id,
                id: row.author_id,
                name: row.author_name,
                profilePicture: row.author_profile_picture || '',
            }
            : undefined,
    };
};

const createPost = async (authorId, postData) => {
    // Validation
    const { content, mediaUrl } = postData;
    if (!content || content.trim() === '') {
        const error = new Error('Post content cannot be empty');
        error.statusCode = 400;
        throw error;
    }

    const author = await findUserById(authorId);
    if (!author) {
        const error = new Error('Author not found');
        error.statusCode = 404;
        throw error;
    }

    const result = await query(
        `
            INSERT INTO posts (author_id, content, media_url)
            VALUES ($1, $2, $3)
            RETURNING
                id,
                author_id,
                content,
                media_url,
                likes_count,
                comments_count,
                created_at,
                updated_at
        `,
        [authorId, content.trim(), mediaUrl || ''],
    );

    const post = mapPostRow(result.rows[0]);
    post.authorId = {
        _id: author._id,
        id: author._id,
        name: author.name,
        profilePicture: author.profilePicture || '',
    };
    return post;
};

const getPostById = async (postId) => {
    const result = await query(
        `
            SELECT
                p.id AS post_id,
                p.author_id,
                p.content,
                p.media_url,
                p.likes_count,
                p.comments_count,
                p.created_at,
                p.updated_at,
                u.name AS author_name,
                u.profile_picture AS author_profile_picture
            FROM posts p
            JOIN users u ON u.id = p.author_id
            WHERE p.id = $1
            LIMIT 1
        `,
        [postId],
    );
    const post = mapPostRow(result.rows[0]);
    if (!post) {
         const error = new Error('Post not found');
         error.statusCode = 404;
         throw error;
    }
    return post;
};

const getFeed = async (page = 1, limit = 10) => {
    // Data Processing: Calculate pagination
    const safePage = Math.max(Number(page) || 1, 1);
    const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
    const skip = (safePage - 1) * safeLimit;

    const result = await query(
        `
            SELECT
                p.id AS post_id,
                p.author_id,
                p.content,
                p.media_url,
                p.likes_count,
                p.comments_count,
                p.created_at,
                p.updated_at,
                u.name AS author_name,
                u.profile_picture AS author_profile_picture
            FROM posts p
            JOIN users u ON u.id = p.author_id
            ORDER BY p.created_at DESC
            OFFSET $1
            LIMIT $2
        `,
        [skip, safeLimit],
    );

    return result.rows.map(mapPostRow);
};

const getPostsByAuthor = async (authorId, page = 1, limit = 10) => {
    const skip = (Math.max(page, 1) - 1) * limit;
    const safeLimit = Math.min(Math.max(limit, 1), 50);
    const result = await query(
        `
            SELECT
                p.id AS post_id,
                p.author_id,
                p.content,
                p.media_url,
                p.likes_count,
                p.comments_count,
                p.created_at,
                p.updated_at,
                u.name AS author_name,
                u.profile_picture AS author_profile_picture
            FROM posts p
            JOIN users u ON u.id = p.author_id
            WHERE p.author_id = $1
            ORDER BY p.created_at DESC
            OFFSET $2
            LIMIT $3
        `,
        [authorId, skip, safeLimit],
    );
    return result.rows.map(mapPostRow);
};

const updatePost = async (postId, authorId, updateData) => {
    const currentPostResult = await query(
        `
            SELECT id, author_id, content, media_url
            FROM posts
            WHERE id = $1
            LIMIT 1
        `,
        [postId],
    );
    const post = currentPostResult.rows[0];
    
    if (!post) {
         const error = new Error('Post not found');
         error.statusCode = 404;
         throw error;
    }
    
    // Validation: Ensure the person trying to update the post actually owns it!
    if (post.author_id.toString() !== authorId.toString()) {
        const error = new Error('You are not authorized to edit this post by another user');
        error.statusCode = 403; // Forbidden
        throw error;
    }

    // Data Processing — treat `undefined` as "leave untouched",
    // but an empty string means the user intentionally cleared the media.
    let nextContent = post.content;
    let nextMediaUrl = post.media_url;
    if (typeof updateData.content === 'string' && updateData.content.trim() !== '') {
        nextContent = updateData.content.trim();
    }
    if (typeof updateData.mediaUrl === 'string') {
        nextMediaUrl = updateData.mediaUrl;
    }

    const updateResult = await query(
        `
            UPDATE posts
            SET content = $1, media_url = $2, updated_at = now()
            WHERE id = $3
            RETURNING
                id AS post_id,
                author_id,
                content,
                media_url,
                likes_count,
                comments_count,
                created_at,
                updated_at
        `,
        [nextContent, nextMediaUrl, postId],
    );
    const updatedPost = mapPostRow(updateResult.rows[0]);
    const author = await findUserById(updatedPost.authorId?._id || post.author_id);
    if (author) {
        updatedPost.authorId = {
            _id: author._id,
            id: author._id,
            name: author.name,
            profilePicture: author.profilePicture || '',
        };
    }
    return updatedPost;
};

const deletePost = async (postId, authorId) => {
    const postResult = await query(
        `
            SELECT id, author_id
            FROM posts
            WHERE id = $1
            LIMIT 1
        `,
        [postId],
    );
    const post = postResult.rows[0];
    
    if (!post) {
         const error = new Error('Post not found');
         error.statusCode = 404;
         throw error;
    }

    // Validation: Ensure the person trying to delete the post actually owns it
    if (post.author_id.toString() !== authorId.toString()) {
        const error = new Error('You are not authorized to delete this post');
        error.statusCode = 403;
        throw error;
    }

    await query('DELETE FROM posts WHERE id = $1', [postId]);
    return true;
};

module.exports = {
    createPost,
    getPostById,
    getFeed,
    getPostsByAuthor,
    updatePost,
    deletePost
};
