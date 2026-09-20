const mongoose = require('mongoose');

const setSchema = new mongoose.Schema({
    setNumber: {
        type: Number,
        required: true
    },
    weight: {
        type: String,
        default: ''
    },
    reps: {
        type: String,
        default: ''
    },
    raw: {
        type: String,
        default: ''
    }
}, { _id: false });

const workoutLogSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    day: {
        type: String,
        enum: ['A', 'B', 'C'],
        required: true
    },
    week: {
        type: Number,
        required: true
    },
    exerciseIndex: {
        type: Number,
        required: true
    },
    exerciseName: {
        type: String,
        required: true
    },
    sets: [setSchema],
    rir: {
        type: String,
        default: ''
    },
    note: {
        type: String,
        default: ''
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Ensure unique entry per user, day, week, and exercise
workoutLogSchema.index({ userId: 1, day: 1, week: 1, exerciseIndex: 1 }, { unique: true });

module.exports = mongoose.models.WorkoutLog || mongoose.model('WorkoutLog', workoutLogSchema);
