/**
 * The purpose of this file is to contain the business logic for Stories.
 * It handles processing data, validating ownership, and querying the database for active stories.
 */
const { query } = require('../../config/database');
const { findUserById } = require('../users/user.repository');

const mapStoryRow = (row) => {
    if (!row) return null;
    return {
        _id: row.story_id || row.id,
        mediaUrl: row.media_url,
        caption: row.caption,
        viewersCount: row.viewers_count,
        likesCount: row.likes_count,
        expiresAt: row.expires_at,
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

const createStory = async (authorId, storyData) => {
    // Validation
    const { mediaUrl, caption } = storyData;
    
    if (!mediaUrl) {
        const error = new Error('A story must contain an image or video URL');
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
            INSERT INTO stories (author_id, media_url, caption)
            VALUES ($1, $2, $3)
            RETURNING
                id,
                author_id,
                media_url,
                caption,
                viewers_count,
                likes_count,
                expires_at,
                created_at,
                updated_at
        `,
        [authorId, mediaUrl.trim(), typeof caption === 'string' ? caption.trim() : ''],
    );

    const story = mapStoryRow(result.rows[0]);
    story.authorId = {
        _id: author._id,
        id: author._id,
        name: author.name,
        profilePicture: author.profilePicture || '',
    };
    return story;
};

const getActiveStories = async () => {
    const result = await query(
        `
            SELECT
                s.id AS story_id,
                s.author_id,
                s.media_url,
                s.caption,
                s.viewers_count,
                s.likes_count,
                s.expires_at,
                s.created_at,
                s.updated_at,
                u.name AS author_name,
                u.profile_picture AS author_profile_picture
            FROM stories s
            JOIN users u ON u.id = s.author_id
            WHERE s.expires_at > now()
            ORDER BY s.created_at DESC
        `,
    );

    return result.rows.map(mapStoryRow);
};

const getStoriesByUser = async (userId) => {
    const result = await query(
        `
            SELECT
                s.id AS story_id,
                s.author_id,
                s.media_url,
                s.caption,
                s.viewers_count,
                s.likes_count,
                s.expires_at,
                s.created_at,
                s.updated_at,
                u.name AS author_name,
                u.profile_picture AS author_profile_picture
            FROM stories s
            JOIN users u ON u.id = s.author_id
            WHERE s.author_id = $1 AND s.expires_at > now()
            ORDER BY s.created_at DESC
        `,
        [userId],
    );

    return result.rows.map(mapStoryRow);
};

const deleteStory = async (storyId, authorId) => {
    const result = await query(
        `
            SELECT id, author_id
            FROM stories
            WHERE id = $1
            LIMIT 1
        `,
        [storyId],
    );
    const story = result.rows[0];
    
    if (!story) {
         const error = new Error('Story not found');
         error.statusCode = 404;
         throw error;
    }

    // Validation: Verify ownership before deleting
    if (story.author_id.toString() !== authorId.toString()) {
        const error = new Error('You are not authorized to delete this story');
        error.statusCode = 403;
        throw error;
    }

    await query('DELETE FROM stories WHERE id = $1', [storyId]);
    return true;
};

module.exports = {
    createStory,
    getActiveStories,
    getStoriesByUser,
    deleteStory
};
