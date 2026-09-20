const express = require('express');
const WorkoutLog = require('../models/WorkoutLog');
const authMiddleware = require('../lib/authMiddleware');

const router = express.Router();

// All workout routes require authentication
router.use(authMiddleware);

// GET /api/workouts - List workouts for authenticated user
router.get('/', async (req, res) => {
    try {
        const { day, week } = req.query;
        const filter = { userId: req.user.id };

        if (day) filter.day = String(day).toUpperCase();
        if (week) filter.week = parseInt(week, 10);

        const workouts = await WorkoutLog.find(filter).sort({ week: 1, day: 1, exerciseIndex: 1 });

        return res.json({
            success: true,
            count: workouts.length,
            workouts
        });
    } catch (err) {
        console.error('[Workouts GET Error]:', err);
        return res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء استرجاع سجلات التمارين'
        });
    }
});

// POST /api/workouts - Save or update workout log (single or batch)
router.post('/', async (req, res) => {
    try {
        const { day, week, exerciseIndex, exerciseName, sets, rir, note, workouts } = req.body;

        // Support batch upsert
        if (Array.isArray(workouts)) {
            const bulkOps = workouts.map(item => ({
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

            if (bulkOps.length > 0) {
                await WorkoutLog.bulkWrite(bulkOps);
            }

            return res.json({
                success: true,
                message: 'تم حفظ جميع التمارين بنجاح'
            });
        }

        // Single exercise upsert
        if (!day || week === undefined || exerciseIndex === undefined) {
            return res.status(400).json({
                success: false,
                message: 'بيانات التمرين غير مكتملة (day, week, exerciseIndex مطلوبة)'
            });
        }

        const updateData = {
            exerciseName: exerciseName || `تمرين ${exerciseIndex}`,
            updatedAt: new Date()
        };

        if (Array.isArray(sets)) updateData.sets = sets;
        if (rir !== undefined) updateData.rir = String(rir);
        if (note !== undefined) updateData.note = String(note);

        const savedWorkout = await WorkoutLog.findOneAndUpdate(
            {
                userId: req.user.id,
                day: String(day).toUpperCase(),
                week: parseInt(week, 10),
                exerciseIndex: parseInt(exerciseIndex, 10)
            },
            { $set: updateData },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        return res.json({
            success: true,
            message: 'تم حفظ التمرين بنجاح',
            workout: savedWorkout
        });
    } catch (err) {
        console.error('[Workouts POST Error]:', err);
        return res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء حفظ التمرين'
        });
    }
});

module.exports = router;
