/**
 * The purpose of this file is to contain the business logic for Likes.
 * It seamlessly handles the creation/deletion of likes and dynamically updates the target's internal counter.
 */
const { query } = require('../../config/database');
const { findUserById } = require('../users/user.repository');
const notificationService = require('../notifications/notification.service');

const likeTargetConfig = {
    Post: {
        label: 'post',
        resolveTarget: async (targetId) => {
            const result = await query(
                `
                    SELECT id, author_id, likes_count
                    FROM posts
                    WHERE id = $1
                    LIMIT 1
                `,
                [targetId],
            );
            return result.rows[0] || null;
        },
        incrementLike: async (targetId, diff) => {
            await query(
                `
                    UPDATE posts
                    SET likes_count = GREATEST(likes_count + $2, 0), updated_at = now()
                    WHERE id = $1
                `,
                [targetId, diff],
            );
        },
    },
    Story: {
        label: 'story',
        resolveTarget: async (targetId) => {
            const result = await query(
                `
                    SELECT id, author_id, likes_count
                    FROM stories
                    WHERE id = $1
                    LIMIT 1
                `,
                [targetId],
            );
            return result.rows[0] || null;
        },
        incrementLike: async (targetId, diff) => {
            await query(
                `
                    UPDATE stories
                    SET likes_count = GREATEST(likes_count + $2, 0), updated_at = now()
                    WHERE id = $1
                `,
                [targetId, diff],
            );
        },
    },
};

const getLikeTarget = async (targetId, targetType) => {
    const config = likeTargetConfig[targetType];

    if (!config) {
        const error = new Error('Invalid like target type');
        error.statusCode = 400;
        throw error;
    }

    const target = await config.resolveTarget(targetId);

    if (!target) {
        const error = new Error(`${targetType} not found`);
        error.statusCode = 404;
        throw error;
    }

    return {
        ...config,
        target,
    };
};

const toggleLike = async (userId, targetId, targetType) => {
    const user = await findUserById(userId);
    if (!user) {
        const error = new Error('User not found');
        error.statusCode = 404;
        throw error;
    }

    const { incrementLike, label, target } = await getLikeTarget(targetId, targetType);
    const existingLikeResult = await query(
        `
            SELECT id
            FROM likes
            WHERE user_id = $1 AND target_id = $2 AND target_type = $3
            LIMIT 1
        `,
        [userId, targetId, targetType],
    );

    const existingLike = existingLikeResult.rows[0];

    if (existingLike) {
        await query('DELETE FROM likes WHERE id = $1', [existingLike.id]);
        await incrementLike(targetId, -1);
        return { message: 'Successfully unliked', action: 'unliked' };
    }

    await query(
        `
            INSERT INTO likes (user_id, target_id, target_type)
            VALUES ($1, $2, $3)
        `,
        [userId, targetId, targetType],
    );
    await incrementLike(targetId, 1);

    await notificationService.createNotification(target.author_id, {
        senderId: userId,
        type: 'LIKE',
        referencedEntityId: target.id,
        message: `liked your ${label}`,
    });

    return { message: 'Successfully liked', action: 'liked' };
};

const getLikesOnTarget = async (targetId, targetType) => {
    await getLikeTarget(targetId, targetType);

    const result = await query(
        `
            SELECT
                l.id,
                l.user_id,
                l.target_id,
                l.target_type,
                l.created_at,
                u.name,
                u.profile_picture
            FROM likes l
            JOIN users u ON u.id = l.user_id
            WHERE l.target_id = $1 AND l.target_type = $2
            ORDER BY l.created_at DESC
        `,
        [targetId, targetType],
    );

    return result.rows.map((row) => ({
        _id: row.id,
        userId: {
            _id: row.user_id,
            id: row.user_id,
            name: row.name,
            profilePicture: row.profile_picture || '',
        },
        targetId: row.target_id,
        targetType: row.target_type,
        createdAt: row.created_at,
    }));
};

module.exports = {
    toggleLike,
    getLikesOnTarget
};
