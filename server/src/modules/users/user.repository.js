const { query } = require('../../config/database');

const mapUserRow = (row) => {
    if (!row) return null;
    return {
        _id: row.id,
        id: row.id,
        name: row.name,
        email: row.email,
        profilePicture: row.profile_picture,
        followersCount: row.followers_count,
        followingCount: row.following_count,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
};

const normalizeEmail = (email) => email.trim().toLowerCase();

const findUserByEmail = async (email) => {
    const normalized = normalizeEmail(email);
    const result = await query(
        `
            SELECT
                id,
                name,
                email,
                profile_picture,
                password,
                followers_count,
                following_count,
                created_at,
                updated_at
            FROM users
            WHERE email = $1
            LIMIT 1
        `,
        [normalized],
    );

    return result.rows[0] || null;
};

const findUserById = async (userId) => {
    const result = await query(
        `
            SELECT
                id,
                name,
                email,
                profile_picture,
                followers_count,
                following_count,
                created_at,
                updated_at
            FROM users
            WHERE id = $1
            LIMIT 1
        `,
        [userId],
    );

    return mapUserRow(result.rows[0] || null);
};

const createUser = async ({ name, email, password }) => {
    const result = await query(
        `
            INSERT INTO users (name, email, password)
            VALUES ($1, $2, $3)
            RETURNING
                id,
                name,
                email,
                profile_picture,
                followers_count,
                following_count,
                created_at,
                updated_at
        `,
        [name.trim(), normalizeEmail(email), password],
    );

    return mapUserRow(result.rows[0]);
};

const updateUserProfile = async (userId, updateData) => {
    const setClauses = [];
    const params = [];

    if (typeof updateData.name === 'string') {
        params.push(updateData.name.trim());
        setClauses.push(`name = $${params.length}`);
    }

    if (typeof updateData.email === 'string') {
        params.push(normalizeEmail(updateData.email));
        setClauses.push(`email = $${params.length}`);
    }

    if (typeof updateData.profilePicture === 'string') {
        params.push(updateData.profilePicture);
        setClauses.push(`profile_picture = $${params.length}`);
    }

    if (setClauses.length === 0) {
        return findUserById(userId);
    }

    params.push(userId);
    const result = await query(
        `
            UPDATE users
            SET ${setClauses.join(', ')}
            WHERE id = $${params.length}
            RETURNING
                id,
                name,
                email,
                profile_picture,
                followers_count,
                following_count,
                created_at,
                updated_at
        `,
        params,
    );

    return mapUserRow(result.rows[0] || null);
};

const deleteUserById = async (userId) => {
    const result = await query(
        `
            DELETE FROM users
            WHERE id = $1
            RETURNING id
        `,
        [userId],
    );
    return Boolean(result.rows[0]);
};

const searchUsersByQuery = async ({ searchTerm, limit, excludeUserId }) => {
    const params = [`%${searchTerm}%`, Math.min(Math.max(limit, 1), 50)];
    const exclusionClause = excludeUserId ? `AND id <> $3` : '';
    if (excludeUserId) params.push(excludeUserId);

    const result = await query(
        `
            SELECT
                id,
                name,
                email,
                profile_picture,
                followers_count,
                following_count,
                created_at,
                updated_at
            FROM users
            WHERE (name ILIKE $1 OR email ILIKE $1)
            ${exclusionClause}
            ORDER BY followers_count DESC, created_at DESC
            LIMIT $2
        `,
        params,
    );

    return result.rows.map(mapUserRow);
};

module.exports = {
    mapUserRow,
    normalizeEmail,
    findUserByEmail,
    findUserById,
    createUser,
    updateUserProfile,
    deleteUserById,
    searchUsersByQuery,
};
