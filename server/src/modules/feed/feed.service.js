/**
 * The purpose of this file is to handle the business logic for the Aggregated Feed.
 * It mathematically queries the Follows graph, then stitches together Posts and Stories
 * to create a personalized, time-based timeline for the user.
 */
const { query } = require('../../config/database');

const mapPostRow = (row) => ({
    _id: row.post_id,
    content: row.content,
    mediaUrl: row.media_url,
    likesCount: row.likes_count,
    commentsCount: row.comments_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    authorId: {
        _id: row.author_id,
        id: row.author_id,
        name: row.author_name,
        profilePicture: row.author_profile_picture || '',
    },
    feedType: 'POST',
});

const mapStoryRow = (row) => ({
    _id: row.story_id,
    mediaUrl: row.media_url,
    caption: row.caption,
    viewersCount: row.viewers_count,
    likesCount: row.likes_count,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    authorId: {
        _id: row.author_id,
        id: row.author_id,
        name: row.author_name,
        profilePicture: row.author_profile_picture || '',
    },
    feedType: 'STORY',
});

const getAggregatedFeed = async (userId, cursor, limit = 10) => {
    const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
    const cursorDate = cursor ? new Date(cursor) : null;

    if (cursor && Number.isNaN(cursorDate.getTime())) {
        const error = new Error('Invalid cursor format');
        error.statusCode = 400;
        throw error;
    }

    // 1. Social Graph: Get the list of IDs for the people this user follows.
    const followingResult = await query(
        `
            SELECT following_id
            FROM follows
            WHERE follower_id = $1
        `,
        [userId],
    );
    const followingIds = [...new Set([...followingResult.rows.map((row) => row.following_id), userId])];

    // 2. Cursor-based post timeline (newest to oldest).
    const postsResult = await query(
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
            WHERE p.author_id = ANY($1::uuid[])
              AND ($2::timestamptz IS NULL OR p.created_at < $2)
            ORDER BY p.created_at DESC
            LIMIT $3
        `,
        [followingIds, cursorDate, safeLimit],
    );

    // Mark the items with a "feedType" so the frontend knows exactly how to render them
    const mappedPosts = postsResult.rows.map(mapPostRow);

    // Generate the next cursor timestamp for the frontend to hold onto
    const nextCursor = mappedPosts.length === safeLimit
        ? mappedPosts[mappedPosts.length - 1].createdAt
        : null;

    // 4. Fetch their active stories to inject at the very top of the feed payload!
    // We only return stories if they asked for the first batch (!cursor), 
    // otherwise stories would painfully repeat vertically as the user scrolls down!
    let mappedStories = [];
    if (!cursor) {
        const storiesResult = await query(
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
                WHERE s.author_id = ANY($1::uuid[])
                  AND s.expires_at > now()
                ORDER BY s.created_at DESC
                LIMIT 100
            `,
            [followingIds],
        );
        mappedStories = storiesResult.rows.map(mapStoryRow);
    }

    // 5. Package and return the ultimately stitched and fully personalized payload
    return {
        storiesCursor: mappedStories, // Frontend renders these in horizontal circles at the top
        timelineCursor: mappedPosts,  // Frontend maps these in a vertical infinite scroll
        nextCursor: nextCursor,       // Hand this back verbatim to the API on the next downward scroll!
        hasMoreItems: mappedPosts.length === safeLimit,
    };
};

module.exports = {
    getAggregatedFeed
};
