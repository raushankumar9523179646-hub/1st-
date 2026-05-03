/**
 * The purpose of this file is to centralize and validate all environment variables.
 * By importing this configuration object instead of randomly calling process.env throughout the app,
 * we ensure the application safely crashes on startup if critical secrets are missing!
 */

// Explicitly load the environment variables from the .env file
require('dotenv').config();

const env = {
    // ==========================================
    // Server Configuration
    // ==========================================
    NODE_ENV: process.env.NODE_ENV || 'development',
    PORT: process.env.PORT || 5000,
    ENABLE_STORY_CLEANUP_JOB: process.env.ENABLE_STORY_CLEANUP_JOB !== 'false',

    // ==========================================
    // Database Configuration
    // ==========================================
    POSTGRES_URL: process.env.POSTGRES_URL,
    POSTGRES_HOST: process.env.POSTGRES_HOST || '127.0.0.1',
    POSTGRES_PORT: Number(process.env.POSTGRES_PORT) || 5432,
    POSTGRES_DB: process.env.POSTGRES_DB,
    POSTGRES_USER: process.env.POSTGRES_USER,
    POSTGRES_PASSWORD: process.env.POSTGRES_PASSWORD,
    POSTGRES_SSL: process.env.POSTGRES_SSL === 'true',
    POSTGRES_POOL_MAX: Number(process.env.POSTGRES_POOL_MAX) || 10,

    // ==========================================
    // Authentication & Security 
    // ==========================================
    JWT_SECRET: process.env.JWT_SECRET || 'your_temporary_secret_key',
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
    BCRYPT_SALT_ROUNDS: Number(process.env.BCRYPT_SALT_ROUNDS) || 10,

    // ==========================================
    // API Keys (Payments)
    // ==========================================
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,

    // ==========================================
    // API Keys (Media Storage)
    // ==========================================
    AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
    AWS_REGION: process.env.AWS_REGION || 'us-east-1',
    AWS_BUCKET_NAME: process.env.AWS_BUCKET_NAME
};

// ------------------------------------------------------------------
// Fail Fast Validation
// If a required variable is missing, crash the server immediately 
// so it doesn't fail silently in production!
// ------------------------------------------------------------------
const hasConnectionString = Boolean(env.POSTGRES_URL);
const hasDiscreteConfig =
    Boolean(env.POSTGRES_HOST) &&
    Boolean(env.POSTGRES_DB) &&
    Boolean(env.POSTGRES_USER) &&
    Boolean(env.POSTGRES_PASSWORD);

if (!hasConnectionString && !hasDiscreteConfig) {
    console.error(
        '❌ POSTGRES CONFIG ERROR: Set POSTGRES_URL or provide POSTGRES_HOST/POSTGRES_DB/POSTGRES_USER/POSTGRES_PASSWORD.',
    );
    process.exit(1);
}

if (env.NODE_ENV === 'production' && env.JWT_SECRET === 'your_temporary_secret_key') {
    console.error('❌ SECURITY ALERT: You are running in Production but lack a secure JWT_SECRET!');
    process.exit(1); 
}

// Export the centralized configuration object
module.exports = env;
