const path = require('path');
const express = require('express');
const app = require('./api/index');

const PORT = process.env.PORT || 3000;

// Serve static frontend files
app.use(express.static(path.join(__dirname)));

// Fallback to index.html for any non-API navigation
app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
        return next();
    }
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`===============================================`);
    console.log(`🏋️  Gym Tracker Server running!`);
    console.log(`👉 Local: http://localhost:${PORT}`);
    console.log(`👉 API:   http://localhost:${PORT}/api/health`);
    console.log(`===============================================`);
});
