const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { isDatabaseHealthy } = require('./config/database');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { globalApiLimiter } = require('./middleware/rateLimiter');

const authRoutes = require('./modules/auth/auth.routes');
const userRoutes = require('./modules/users/user.routes');
const followRoutes = require('./modules/follow/follow.routes');
const postRoutes = require('./modules/posts/post.routes');
const likeRoutes = require('./modules/likes/like.routes');
const storyRoutes = require('./modules/stories/story.routes');
const paymentRoutes = require('./modules/payments/payment.routes');
const notificationRoutes = require('./modules/notifications/notification.routes');
const feedRoutes = require('./modules/feed/feed.routes');

const app = express();

// Required for express-rate-limit / req.ip to work correctly when the app is
// deployed behind a load balancer or reverse proxy (Render, Heroku, nginx, etc.).
app.set('trust proxy', 1);

app.use(helmet());

// Restrict CORS origins in production, wide-open during local dev so Vite's
// proxy and any tooling work without extra configuration.
const clientOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            // Allow same-origin / curl / tooling requests with no Origin header.
            if (!origin) return callback(null, true);
            if (process.env.NODE_ENV !== 'production') return callback(null, true);
            if (clientOrigins.length === 0 || clientOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(new Error(`Origin not allowed by CORS: ${origin}`));
        },
        credentials: true,
    })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.use('/api', globalApiLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/follows', followRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/likes', likeRoutes);
app.use('/api/stories', storyRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/feed', feedRoutes);

// Lightweight health probe. Reports PostgreSQL connectivity.
app.get('/health', async (req, res) => {
    const healthy = await isDatabaseHealthy();

    res.status(healthy ? 200 : 503).json({
        status: healthy ? 'success' : 'degraded',
        message: healthy ? 'Server is up and running!' : 'Server up but database is not connected',
        db: healthy ? 'connected' : 'disconnected',
        uptime: process.uptime(),
    });
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;
