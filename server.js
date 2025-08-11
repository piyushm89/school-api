// server.js
require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const db = require('./db');

const app = express();
app.use(bodyParser.json());

// Create table if it doesn't exist
(async () => {
    try {
        await db.query(`
            CREATE TABLE IF NOT EXISTS schools (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                address VARCHAR(255) NOT NULL,
                latitude FLOAT NOT NULL,
                longitude FLOAT NOT NULL
            )
        `);
        console.log("✅ Table 'schools' is ready.");
    } catch (err) {
        console.error("Error creating table:", err);
    }
})();

// ✅ Add School API
app.post('/addSchool', async (req, res) => {
    console.log("Received request to add school:", req.body);
    const { name, address, latitude, longitude } = req.body;

    // if (!name || !address || isNaN(latitude) || isNaN(longitude)) {
    //     return res.status(400).json({ error: 'Invalid input. Please provide all fields correctly.' });
    

    try {
        const [result] = await db.query(
            'INSERT INTO schools (name, address, latitude, longitude) VALUES (?, ?, ?, ?)',
            [name, address, latitude, longitude]
        );
        res.status(201).json({ message: 'School added successfully', id: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// ✅ List Schools API (sorted by proximity)
app.get('/listSchools', async (req, res) => {
    const { latitude, longitude } = req.query;

    if (isNaN(latitude) || isNaN(longitude)) {
        return res.status(400).json({ error: 'Please provide valid latitude and longitude' });
    }

    try {
        const [schools] = await db.query('SELECT * FROM schools');

        const sortedSchools = schools.map(school => {
            const dist = getDistance(latitude, longitude, school.latitude, school.longitude);
            return { ...school, distance: dist };
        }).sort((a, b) => a.distance - b.distance);

        res.json(sortedSchools);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Haversine distance function
function getDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
        Math.sin(dLon / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function deg2rad(deg) {
    return deg * (Math.PI / 180);
}

// Start server
app.listen(process.env.PORT, () => {
    console.log(`🚀 Server running on port ${process.env.PORT}`);
});
