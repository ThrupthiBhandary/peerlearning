// File: /backend/api/auth.js

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs'); // For password hashing
const jwt = require('jsonwebtoken'); // For secure tokens

// SECRET KEY (IMPORTANT: Store this securely in your .env file in a real project!)
const JWT_SECRET = 'your_super_secret_jwt_key'; // CHANGE THIS LATER!

// Endpoint: POST /api/auth/register
router.post('/register', async (req, res) => {
    const pool = req.pool;
    const { username, email, password, user_type } = req.body;

    // Basic input validation
    if (!username || !email || !password) {
        return res.status(400).json({ error: 'Please enter all required fields.' });
    }

    try {
        // 1. Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // 2. Insert new user into the database
        const result = await pool.query(
            `INSERT INTO Users (username, email, password_hash, user_type) VALUES (?, ?, ?, ?)`,
            [username, email, hashedPassword, user_type || 'Student']
        );

        // 3. Respond with success
        res.status(201).json({ 
            message: 'Registration successful!', 
            userId: result[0].insertId 
        });

    } catch (error) {
        console.error("Registration error:", error);
        if (error.code === 'ER_DUP_ENTRY') {
             return res.status(409).json({ error: 'Username or email already exists.' });
        }
        res.status(500).json({ error: 'Failed to register user.' });
    }
});

// Endpoint: POST /api/auth/login
router.post('/login', async (req, res) => {
    const pool = req.pool;
    const { email, password } = req.body;

    try {
        // 1. Find user by email
        const [users] = await pool.query('SELECT user_id, password_hash, username, user_type FROM Users WHERE email = ?', [email]);
        const user = users[0];

        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }

        // 2. Compare password hash
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }

        // 3. Generate JWT Token
        const token = jwt.sign(
            { id: user.user_id, type: user.user_type },
            JWT_SECRET,
            { expiresIn: '1h' }
        );

        // 4. Respond with user data and token
        res.json({
            message: 'Login successful!',
            token,
            user: { id: user.user_id, username: user.username, type: user.user_type }
        });

    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ error: 'Login failed.' });
    }
});

module.exports = router;