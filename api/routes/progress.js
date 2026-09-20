const express = require('express');
const Progress = require('../models/Progress');
const authMiddleware = require('../lib/authMiddleware');

const router = express.Router();

// All progress routes require authentication
router.use(authMiddleware);

// GET /api/progress - List all progress records for authenticated user
router.get('/', async (req, res) => {
    try {
        const { week } = req.query;
        const filter = { userId: req.user.id };

        if (week) {
            filter.week = parseInt(week, 10);
        }

        const progressList = await Progress.find(filter).sort({ week: 1 });

        return res.json({
            success: true,
            count: progressList.length,
            progress: progressList
        });
    } catch (err) {
        console.error('[Progress GET Error]:', err);
        return res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء استرجاع بيانات القياسات والتقدم'
        });
    }
});

// POST /api/progress - Store or update progress entry (single or batch)
router.post('/', async (req, res) => {
    try {
        const { week, weight, waist, progress, notes, entries } = req.body;

        // Support batch upsert if 'entries' array is provided
        if (Array.isArray(entries)) {
            const bulkOps = entries.map(item => ({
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

            if (bulkOps.length > 0) {
                await Progress.bulkWrite(bulkOps);
            }

            const updatedList = await Progress.find({ userId: req.user.id }).sort({ week: 1 });
            return res.json({
                success: true,
                message: 'تم تحديث سجل القياسات بنجاح',
                progress: updatedList
            });
        }

        // Single week upsert
        if (!week) {
            return res.status(400).json({
                success: false,
                message: 'رقم الأسبوع (week) مطلوب'
            });
        }

        const weekNum = parseInt(week, 10);
        const updateData = {
            updatedAt: new Date()
        };

        if (weight !== undefined) updateData.weight = String(weight);
        if (waist !== undefined) updateData.waist = String(waist);
        if (progress !== undefined) updateData.progress = String(progress);
        if (notes !== undefined) updateData.notes = String(notes);

        const savedEntry = await Progress.findOneAndUpdate(
            { userId: req.user.id, week: weekNum },
            { $set: updateData },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        return res.json({
            success: true,
            message: `تم حفظ قياسات الأسبوع ${weekNum} بنجاح`,
            entry: savedEntry
        });
    } catch (err) {
        console.error('[Progress POST Error]:', err);
        return res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء حفظ القياسات'
        });
    }
});

module.exports = router;
