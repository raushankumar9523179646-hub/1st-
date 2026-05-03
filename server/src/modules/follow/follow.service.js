/**
 * The purpose of this file is to handle the business logic for following users.
 * It executes the database validations and interactions.
 */
const { query } = require('../../config/database');
const { findUserById } = require('../users/user.repository');
const notificationService = require('../notifications/notification.service');
const logger = require('../../utils/logger');

const ensureUserExists = async (userId, message = 'User not found') => {
    const user = await findUserById(userId);

    if (!user) {
        const error = new Error(message);
        error.statusCode = 404;
        throw error;
    }

    return user;
};

const followUser = async (followerId, followingId) => {
    // 1. Validation: Prevent users from following themselves
    if (followerId.toString() === followingId.toString()) {
        const error = new Error('You cannot follow yourself');
        error.statusCode = 400;
        throw error;
    }

    await ensureUserExists(followerId, 'Follower user not found');
    await ensureUserExists(followingId, 'User to follow not found');

    let follow;
    try {
        const followInsert = await query(
            `
                INSERT INTO follows (follower_id, following_id)
                VALUES ($1, $2)
                RETURNING id, follower_id, following_id, created_at
            `,
            [followerId, followingId],
        );
        follow = followInsert.rows[0];
    } catch (error) {
        if (error.code === '23505') {
            const duplicate = new Error('You are already following this user');
            duplicate.statusCode = 400;
            throw duplicate;
        }
        throw error;
    }

    await Promise.all([
        query('UPDATE users SET following_count = following_count + 1 WHERE id = $1', [followerId]),
        query('UPDATE users SET followers_count = followers_count + 1 WHERE id = $1', [followingId]),
        notificationService.createNotification(followingId, {
            senderId: followerId,
            type: 'FOLLOW',
            referencedEntityId: follow.id,
            message: 'started following you',
        }),
    ]).catch((error) => {
        logger.warn('Follow side-effects partially failed', { message: error.message });
    });

    return {
        _id: follow.id,
        followerId: follow.follower_id,
        followingId: follow.following_id,
        createdAt: follow.created_at,
    };
};

const unfollowUser = async (followerId, followingId) => {
    const followDelete = await query(
        `
            DELETE FROM follows
            WHERE follower_id = $1 AND following_id = $2
            RETURNING id
        `,
        [followerId, followingId],
    );

    if (!followDelete.rows[0]) {
        const error = new Error('You are not following this user');
        error.statusCode = 400;
        throw error;
    }

    await Promise.all([
        query(
            'UPDATE users SET following_count = GREATEST(following_count - 1, 0) WHERE id = $1',
            [followerId],
        ),
        query(
            'UPDATE users SET followers_count = GREATEST(followers_count - 1, 0) WHERE id = $1',
            [followingId],
        ),
    ]);

    return true; // Successfully deleted
};

const getFollowers = async (userId) => {
    await ensureUserExists(userId, 'User not found');
    const result = await query(
        `
            SELECT
                f.id AS follow_id,
                f.created_at,
                u.id AS follower_id,
                u.name AS follower_name,
                u.profile_picture AS follower_profile_picture
            FROM follows f
            JOIN users u ON u.id = f.follower_id
            WHERE f.following_id = $1
            ORDER BY f.created_at DESC
        `,
        [userId],
    );

    return result.rows.map((row) => ({
        _id: row.follow_id,
        followerId: {
            _id: row.follower_id,
            id: row.follower_id,
            name: row.follower_name,
            profilePicture: row.follower_profile_picture,
        },
        followingId: userId,
        createdAt: row.created_at,
    }));
};

const getFollowing = async (userId) => {
    await ensureUserExists(userId, 'User not found');
    const result = await query(
        `
            SELECT
                f.id AS follow_id,
                f.created_at,
                u.id AS following_id,
                u.name AS following_name,
                u.profile_picture AS following_profile_picture
            FROM follows f
            JOIN users u ON u.id = f.following_id
            WHERE f.follower_id = $1
            ORDER BY f.created_at DESC
        `,
        [userId],
    );

    return result.rows.map((row) => ({
        _id: row.follow_id,
        followerId: userId,
        followingId: {
            _id: row.following_id,
            id: row.following_id,
            name: row.following_name,
            profilePicture: row.following_profile_picture,
        },
        createdAt: row.created_at,
    }));
};

module.exports = {
    followUser,
    unfollowUser,
    getFollowers,
    getFollowing
};
