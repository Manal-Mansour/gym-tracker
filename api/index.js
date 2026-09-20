require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectToDatabase = require('./lib/db');

// Route imports
const authRoutes = require('./routes/auth');
const progressRoutes = require('./routes/progress');
const workoutRoutes = require('./routes/workouts');
const syncRoutes = require('./routes/sync');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Health check endpoint (always accessible for monitoring & liveness checks)
app.get('/api/health', (req, res) => {
    const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    res.json({
        status: 'online',
        database: states[mongoose.connection.readyState] || 'unknown',
        timestamp: new Date().toISOString()
    });
});

// Ensure database connection before processing data & auth API requests
app.use(async (req, res, next) => {
    try {
        await connectToDatabase();
        next();
    } catch (err) {
        console.error('[API Database Connection Error]:', err.message);
        return res.status(500).json({
            success: false,
            message: 'فشل الاتصال بقاعدة البيانات (MongoDB connection/auth error)',
            details: err.message
        });
    }
});

// API Routes mounting
app.use('/api/auth', authRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/workouts', workoutRoutes);
app.use('/api/sync', syncRoutes);

// Fallback 404 for unmatched API routes
app.use('/api/*', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'Endpoint not found'
    });
});

module.exports = app;
