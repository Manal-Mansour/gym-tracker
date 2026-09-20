const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const authMiddleware = require('../lib/authMiddleware');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'gym_tracker_super_secret_jwt_key_change_in_production_2026';

// Helper to generate JWT token (30 days validity)
function generateToken(user) {
    return jwt.sign(
        { id: user._id, email: user.email },
        JWT_SECRET,
        { expiresIn: '30d' }
    );
}

// POST /api/auth/signup
router.post('/signup', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'يرجى إدخال البريد الإلكتروني وكلمة المرور'
            });
        }

        const trimmedEmail = String(email).trim().toLowerCase();
        if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
            return res.status(400).json({
                success: false,
                message: 'صيغة البريد الإلكتروني غير صحيحة'
            });
        }

        if (String(password).length < 6) {
            return res.status(400).json({
                success: false,
                message: 'كلمة المرور يجب أن لا تقل عن 6 أحرف'
            });
        }

        const existingUser = await User.findOne({ email: trimmedEmail });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'هذا البريد الإلكتروني مسجل بالفعل، يرجى تسجيل الدخول'
            });
        }

        const newUser = new User({
            email: trimmedEmail,
            password
        });
        await newUser.save();

        const token = generateToken(newUser);

        return res.status(201).json({
            success: true,
            message: 'تم إنشاء الحساب بنجاح',
            token,
            user: {
                id: newUser._id,
                email: newUser.email
            }
        });
    } catch (err) {
        console.error('[Auth Signup Error]:', err);
        return res.status(500).json({
            success: false,
            message: 'حدث خطأ في الخادم أثناء إنشاء الحساب'
        });
    }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'يرجى إدخال البريد الإلكتروني وكلمة المرور'
            });
        }

        const trimmedEmail = String(email).trim().toLowerCase();
        const user = await User.findOne({ email: trimmedEmail });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
            });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
            });
        }

        const token = generateToken(user);

        return res.json({
            success: true,
            message: 'تم تسجيل الدخول بنجاح',
            token,
            user: {
                id: user._id,
                email: user.email
            }
        });
    } catch (err) {
        console.error('[Auth Login Error]:', err);
        return res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء تسجيل الدخول'
        });
    }
});

// GET /api/auth/me
router.get('/me', authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'المستخدم غير موجود'
            });
        }

        return res.json({
            success: true,
            user: {
                id: user._id,
                email: user.email
            }
        });
    } catch (err) {
        console.error('[Auth Me Error]:', err);
        return res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء استرجاع بيانات المستخدم'
        });
    }
});

module.exports = router;
