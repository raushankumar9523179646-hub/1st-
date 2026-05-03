process.env.NODE_ENV = process.env.NODE_ENV || 'test';
process.env.POSTGRES_HOST = process.env.POSTGRES_HOST || '127.0.0.1';
process.env.POSTGRES_PORT = process.env.POSTGRES_PORT || '5432';
process.env.POSTGRES_DB = process.env.POSTGRES_DB || 'story_platform_test';
process.env.POSTGRES_USER = process.env.POSTGRES_USER || 'postgres';
process.env.POSTGRES_PASSWORD = process.env.POSTGRES_PASSWORD || 'postgres';

const { connectDB, closeDB, query } = require('../src/config/database');

beforeAll(async () => {
    await connectDB();
});

afterEach(async () => {
    await query(
        `
            TRUNCATE TABLE
                likes,
                notifications,
                follows,
                posts,
                stories,
                payments,
                users
            RESTART IDENTITY CASCADE
        `,
    );
});

afterAll(async () => {
    await closeDB();
});
