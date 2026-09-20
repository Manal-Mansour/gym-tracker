const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME || 'gym_tracker';

/**
 * Global cache across Vercel serverless function invocations
 */
let cached = global.mongoose;

if (!cached) {
    cached = global.mongoose = { conn: null, promise: null };
}

async function connectToDatabase() {
    if (cached.conn) {
        return cached.conn;
    }

    if (!cached.promise) {
        if (!MONGODB_URI) {
            throw new Error('MONGODB_URI is not set in environment variables');
        }

        const opts = {
            bufferCommands: false,
            dbName: MONGODB_DB_NAME,
            serverSelectionTimeoutMS: 8000,
        };

        cached.promise = mongoose.connect(MONGODB_URI, opts).then((m) => {
            console.log(`[MongoDB] Connected to database: ${m.connection.name}`);
            return m;
        });
    }

    try {
        cached.conn = await cached.promise;
    } catch (err) {
        cached.promise = null;
        console.error('[MongoDB] Connection error:', err.message);
        throw err;
    }

    return cached.conn;
}

module.exports = connectToDatabase;
