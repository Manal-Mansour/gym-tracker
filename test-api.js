require('dotenv').config();
const mongoose = require('mongoose');
const connectToDatabase = require('./api/lib/db');
const User = require('./api/models/User');
const Progress = require('./api/models/Progress');
const WorkoutLog = require('./api/models/WorkoutLog');
const jwt = require('jsonwebtoken');

async function runTests() {
    console.log('🧪 Starting API & Database Integration Tests...\n');

    try {
        // 1. Connect to MongoDB
        console.log('1️⃣ Connecting to MongoDB Atlas...');
        await connectToDatabase();
        console.log(`   Connected to: ${mongoose.connection.name}\n`);

        // 2. User Signup test
        const testEmail = `test_${Date.now()}@example.com`;
        const testPassword = 'password123';
        console.log(`2️⃣ Testing User Signup (${testEmail})...`);

        const user = new User({ email: testEmail, password: testPassword });
        await user.save();
        console.log(`   User created successfully with ID: ${user._id}`);

        // Verify password hashing
        const isMatch = await user.comparePassword(testPassword);
        const isWrongMatch = await user.comparePassword('wrongpassword');
        if (!isMatch || isWrongMatch) {
            throw new Error('Password hashing / comparison failed');
        }
        console.log('   Password hashing verified successfully.\n');

        // 3. JWT Token generation & verification
        console.log('3️⃣ Testing JWT generation & verification...');
        const token = jwt.sign(
            { id: user._id, email: user.email },
            process.env.JWT_SECRET || 'gym_tracker_super_secret_jwt_key_change_in_production_2026',
            { expiresIn: '30d' }
        );
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'gym_tracker_super_secret_jwt_key_change_in_production_2026');
        if (decoded.email !== testEmail) {
            throw new Error('JWT token verification failed');
        }
        console.log('   JWT verified successfully.\n');

        // 4. Progress Store & List test
        console.log('4️⃣ Testing Progress Store & List...');
        const progress1 = await Progress.findOneAndUpdate(
            { userId: user._id, week: 1 },
            {
                $set: {
                    weight: '72.5',
                    waist: '78',
                    progress: 'Increased hip thrust to 80kg',
                    notes: 'Feeling strong in week 1',
                    updatedAt: new Date()
                }
            },
            { upsert: true, new: true }
        );
        console.log(`   Stored Week 1 Progress: Weight=${progress1.weight}kg, Waist=${progress1.waist}cm`);

        const progressList = await Progress.find({ userId: user._id }).sort({ week: 1 });
        if (progressList.length !== 1 || progressList[0].weight !== '72.5') {
            throw new Error('Progress listing failed');
        }
        console.log(`   Listed ${progressList.length} progress record(s) successfully.\n`);

        // 5. Workout Store & List test
        console.log('5️⃣ Testing Workout Store & List...');
        const workout1 = await WorkoutLog.findOneAndUpdate(
            { userId: user._id, day: 'A', week: 1, exerciseIndex: 0 },
            {
                $set: {
                    exerciseName: 'Smith Hip Thrust',
                    sets: [
                        { setNumber: 1, weight: '70', reps: '10', raw: '70 × 10' },
                        { setNumber: 2, weight: '75', reps: '10', raw: '75 × 10' },
                        { setNumber: 3, weight: '80', reps: '8', raw: '80 × 8' }
                    ],
                    rir: '2',
                    note: 'Felt great, paused at top',
                    updatedAt: new Date()
                }
            },
            { upsert: true, new: true }
        );
        console.log(`   Stored Workout: ${workout1.exerciseName} on Day ${workout1.day}, Week ${workout1.week}`);

        const workoutList = await WorkoutLog.find({ userId: user._id });
        if (workoutList.length !== 1 || workoutList[0].sets.length !== 3) {
            throw new Error('Workout listing failed');
        }
        console.log(`   Listed ${workoutList.length} workout record(s) successfully.\n`);

        // 6. Clean up test user & data
        console.log('6️⃣ Cleaning up test records...');
        await Progress.deleteMany({ userId: user._id });
        await WorkoutLog.deleteMany({ userId: user._id });
        await User.findByIdAndDelete(user._id);
        console.log('   Cleaned up test user and records.\n');

        console.log('🎉 ALL INTEGRATION TESTS PASSED SUCCESSFULLY! 🎉');
        await mongoose.disconnect();
        process.exit(0);
    } catch (err) {
        console.error('❌ Test failed with error:', err);
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
        process.exit(1);
    }
}

runTests();
