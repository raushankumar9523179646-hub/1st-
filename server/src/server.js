const env = require('./config/env');
const { connectDB, closeDB } = require('./config/database');
const { startDeleteExpiredStoriesJob } = require('./jobs/deleteExpiredStories');
const app = require('./app');
const logger = require('./utils/logger');

const PORT = env.PORT;

connectDB()
    .then(() => {
        if (env.ENABLE_STORY_CLEANUP_JOB) {
            startDeleteExpiredStoriesJob();
        } else {
            logger.warn('Skipping deleteExpiredStories job: ENABLE_STORY_CLEANUP_JOB is false');
        }

        const server = app.listen(PORT, () => {
            logger.info(`Server is running on http://localhost:${PORT}`);
        });

        // Graceful shutdown so Ctrl+C / docker stop drains in-flight requests
        // instead of being ripped out mid-write.
        const shutdown = (signal) => {
            logger.warn(`${signal} received. Closing server gracefully...`);
            server.close(() => {
                closeDB()
                    .catch((error) => {
                        logger.error('Error while closing database pool', { message: error.message });
                    })
                    .finally(() => {
                        logger.info('HTTP server closed. Exiting.');
                        process.exit(0);
                    });
            });
            // Safety net in case the close never fires.
            setTimeout(() => process.exit(1), 10_000).unref();
        };

        process.on('SIGINT', () => shutdown('SIGINT'));
        process.on('SIGTERM', () => shutdown('SIGTERM'));
    })
    .catch((error) => {
        logger.error('Fatal: server could not start', { message: error.message });
        process.exit(1);
    });

// Catch anything that slipped past try/catch so we never die silently.
process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled promise rejection', {
        message: reason instanceof Error ? reason.message : String(reason),
        stack: reason instanceof Error ? reason.stack : undefined,
    });
});

process.on('uncaughtException', (err) => {
    logger.error('Uncaught exception', { message: err.message, stack: err.stack });
    process.exit(1);
});
