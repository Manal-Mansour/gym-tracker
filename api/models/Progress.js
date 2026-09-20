const mongoose = require('mongoose');

const progressSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    week: {
        type: Number,
        required: true,
        min: 1,
        max: 52
    },
    weight: {
        type: String,
        default: ''
    },
    waist: {
        type: String,
        default: ''
    },
    progress: {
        type: String,
        default: ''
    },
    notes: {
        type: String,
        default: ''
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Ensure a user only has one progress entry per week
progressSchema.index({ userId: 1, week: 1 }, { unique: true });

module.exports = mongoose.models.Progress || mongoose.model('Progress', progressSchema);
