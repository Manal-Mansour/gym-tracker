const express = require('express');
const Progress = require('../models/Progress');
const WorkoutLog = require('../models/WorkoutLog');
const authMiddleware = require('../lib/authMiddleware');

const router = express.Router();

// All sync routes require authentication
router.use(authMiddleware);

// GET /api/sync - Load entire user data bundle
router.get('/', async (req, res) => {
    try {
        const [progressList, workoutLogs] = await Promise.all([
            Progress.find({ userId: req.user.id }).sort({ week: 1 }),
            WorkoutLog.find({ userId: req.user.id }).sort({ week: 1, day: 1, exerciseIndex: 1 })
        ]);

        return res.json({
            success: true,
            user: {
                id: req.user.id,
                email: req.user.email
            },
            progress: progressList,
            workouts: workoutLogs
        });
    } catch (err) {
        console.error('[Sync GET Error]:', err);
        return res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء مزامنة البيانات'
        });
    }
});

// POST /api/sync - Batch upload/sync complete user data bundle
router.post('/', async (req, res) => {
    try {
        const { progress, workouts } = req.body;
        const operations = [];

        // Process progress
        if (Array.isArray(progress) && progress.length > 0) {
            const progressOps = progress.map(item => ({
                updateOne: {
                    filter: { userId: req.user.id, week: parseInt(item.week, 10) },
                    update: {
                        $set: {
                            weight: item.weight !== undefined ? String(item.weight) : '',
                            waist: item.waist !== undefined ? String(item.waist) : '',
                            progress: item.progress !== undefined ? String(item.progress) : '',
                            notes: item.notes !== undefined ? String(item.notes) : '',
                            updatedAt: new Date()
                        }
                    },
                    upsert: true
                }
            }));
            operations.push(Progress.bulkWrite(progressOps));
        }

        // Process workouts
        if (Array.isArray(workouts) && workouts.length > 0) {
            const workoutOps = workouts.map(item => ({
                updateOne: {
                    filter: {
                        userId: req.user.id,
                        day: String(item.day).toUpperCase(),
                        week: parseInt(item.week, 10),
                        exerciseIndex: parseInt(item.exerciseIndex, 10)
                    },
                    update: {
                        $set: {
                            exerciseName: item.exerciseName || `تمرين ${item.exerciseIndex}`,
                            sets: Array.isArray(item.sets) ? item.sets : [],
                            rir: item.rir !== undefined ? String(item.rir) : '',
                            note: item.note !== undefined ? String(item.note) : '',
                            updatedAt: new Date()
                        }
                    },
                    upsert: true
                }
            }));
            operations.push(WorkoutLog.bulkWrite(workoutOps));
        }

        await Promise.all(operations);

        return res.json({
            success: true,
            message: 'تمت المزامنة وحفظ البيانات سحابياً بنجاح'
        });
    } catch (err) {
        console.error('[Sync POST Error]:', err);
        return res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء المزامنة السحابية'
        });
    }
});

module.exports = router;
