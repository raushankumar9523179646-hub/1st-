/**
 * PostgreSQL connection + bootstrap.
 * This module exposes a pooled query interface used by services.
 */
const { Pool } = require('pg');
const env = require('./env');
const logger = require('../utils/logger');

let pool = null;

const buildPoolConfig = () => {
    if (env.POSTGRES_URL) {
        return {
            connectionString: env.POSTGRES_URL,
            max: env.POSTGRES_POOL_MAX,
            ssl: env.POSTGRES_SSL ? { rejectUnauthorized: false } : false,
        };
    }

    return {
        host: env.POSTGRES_HOST,
        port: env.POSTGRES_PORT,
        database: env.POSTGRES_DB,
        user: env.POSTGRES_USER,
        password: env.POSTGRES_PASSWORD,
        max: env.POSTGRES_POOL_MAX,
        ssl: env.POSTGRES_SSL ? { rejectUnauthorized: false } : false,
    };
};

const initializeSchema = async () => {
    await pool.query('CREATE EXTENSION IF NOT EXISTS pgcrypto');
    await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
            email TEXT NOT NULL UNIQUE,
            profile_picture TEXT NOT NULL DEFAULT '',
            password TEXT NOT NULL,
            followers_count INTEGER NOT NULL DEFAULT 0,
            following_count INTEGER NOT NULL DEFAULT 0,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS follows (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            follower_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            following_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            CONSTRAINT follows_unique_pair UNIQUE (follower_id, following_id),
            CONSTRAINT follows_not_self CHECK (follower_id <> following_id)
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS notifications (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
            type TEXT NOT NULL CHECK (type IN ('LIKE', 'FOLLOW', 'COMMENT', 'PAYMENT', 'STORY_TIP')),
            referenced_entity_id TEXT,
            message TEXT NOT NULL,
            is_read BOOLEAN NOT NULL DEFAULT false,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS posts (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            content TEXT NOT NULL CHECK (char_length(trim(content)) > 0),
            media_url TEXT NOT NULL DEFAULT '',
            likes_count INTEGER NOT NULL DEFAULT 0,
            comments_count INTEGER NOT NULL DEFAULT 0,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS likes (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            target_id UUID NOT NULL,
            target_type TEXT NOT NULL CHECK (target_type IN ('Post', 'Story')),
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            CONSTRAINT likes_unique_target UNIQUE (user_id, target_id, target_type)
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS stories (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            media_url TEXT NOT NULL CHECK (char_length(trim(media_url)) > 0),
            caption TEXT NOT NULL DEFAULT '',
            viewers_count INTEGER NOT NULL DEFAULT 0,
            likes_count INTEGER NOT NULL DEFAULT 0,
            expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '24 hours'),
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS payments (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
            currency TEXT NOT NULL DEFAULT 'usd',
            status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
            transaction_id TEXT UNIQUE,
            description TEXT NOT NULL DEFAULT '',
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    `);

    await pool.query(`
        CREATE OR REPLACE FUNCTION set_users_updated_at()
        RETURNS trigger AS $$
        BEGIN
            NEW.updated_at = now();
            RETURN NEW;
        END;
        $$ LANGUAGE plpgsql
    `);

    await pool.query('DROP TRIGGER IF EXISTS trg_users_set_updated_at ON users');
    await pool.query(`
        CREATE TRIGGER trg_users_set_updated_at
        BEFORE UPDATE ON users
        FOR EACH ROW
        EXECUTE FUNCTION set_users_updated_at()
    `);

    await pool.query('CREATE INDEX IF NOT EXISTS idx_follows_follower_id ON follows(follower_id)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_follows_following_id ON follows(following_id)');
    await pool.query(
        'CREATE INDEX IF NOT EXISTS idx_notifications_recipient_read_created ON notifications(recipient_id, is_read, created_at DESC)',
    );
    await pool.query('CREATE INDEX IF NOT EXISTS idx_notifications_recipient_created ON notifications(recipient_id, created_at DESC)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_posts_author_id_created_at ON posts(author_id, created_at DESC)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_likes_target ON likes(target_id, target_type)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_stories_author_id_created_at ON stories(author_id, created_at DESC)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_stories_expires_at ON stories(expires_at)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_payments_user_created_at ON payments(user_id, created_at DESC)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_payments_transaction_id ON payments(transaction_id)');
};

const connectDB = async () => {
    if (pool) return pool;

    try {
        pool = new Pool(buildPoolConfig());
        pool.on('error', (error) => {
            logger.error('PostgreSQL pool error', { message: error.message });
        });

        await pool.query('SELECT 1');
        await initializeSchema();
        logger.info('PostgreSQL connected and schema initialized');
        return pool;
    } catch (error) {
        logger.error(`PostgreSQL connection failed: ${error.message}`);
        throw error;
    }
};

const query = (text, params = []) => {
    if (!pool) {
        throw new Error('PostgreSQL pool is not initialized. Call connectDB() first.');
    }
    return pool.query(text, params);
};

const closeDB = async () => {
    if (!pool) return;
    await pool.end();
    pool = null;
};

const isDatabaseHealthy = async () => {
    if (!pool) return false;
    try {
        await pool.query('SELECT 1');
        return true;
    } catch (error) {
        logger.warn('PostgreSQL health probe failed', { message: error.message });
        return false;
    }
};

module.exports = {
    connectDB,
    query,
    closeDB,
    isDatabaseHealthy,
};
