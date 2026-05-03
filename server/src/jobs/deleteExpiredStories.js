const { query } = require('../config/database');
const logger = require('../utils/logger');

const ONE_HOUR_MS = 60 * 60 * 1000;

const deleteExpiredStories = async () => {
    try {
        const now = new Date();
        const result = await query(
            `
                DELETE FROM stories
                WHERE expires_at <= now()
                RETURNING id
            `,
        );
        const deletedCount = result.rowCount || 0;

        if (deletedCount > 0) {
            logger.info('Expired stories removed', {
                deletedCount,
                ranAt: now.toISOString(),
            });
        }

        return deletedCount;
    } catch (error) {
        logger.error('Failed to delete expired stories', {
            message: error.message,
        });
        return 0;
    }
};

const startDeleteExpiredStoriesJob = () => {
    setInterval(deleteExpiredStories, ONE_HOUR_MS);

    deleteExpiredStories();

    logger.info('deleteExpiredStories job started', {
        intervalMs: ONE_HOUR_MS,
    });
};

module.exports = {
    deleteExpiredStories,
    startDeleteExpiredStoriesJob,
};
