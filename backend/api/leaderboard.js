// File: /backend/api/leaderboard.js

const express = require('express');
const router = express.Router();

// Endpoint: GET /api/leaderboard/tutors
// Purpose: Calculate and return the ranked list of top tutors based on feedback
router.get('/tutors', async (req, res) => {
    const pool = req.pool;

    try {
        // --- COMPLEX SQL QUERY FOR LEADERBOARD ---
        const query = `
            SELECT
                U.user_id,
                U.username,
                U.reputation_score,
                SUB.subject_name,      -- ⭐ FIX 1: Changed from S.subject_name to SUB.subject_name
                AVG(F.rating) AS average_rating,
                COUNT(S.session_id) AS total_sessions
            FROM 
                Users U
            JOIN 
                Sessions S ON U.user_id = S.tutor_id
            JOIN 
                Feedback F ON S.session_id = F.session_id
            JOIN
                Subjects SUB ON S.subject_id = SUB.subject_id
            WHERE
                U.is_tutor = TRUE 
            GROUP BY
                U.user_id, U.username, U.reputation_score, SUB.subject_name  -- ⭐ FIX 2: Changed from S.subject_name to SUB.subject_name
            HAVING
                COUNT(S.session_id) >= 1
            ORDER BY
                average_rating DESC, total_sessions DESC;
        `;
        
        const [results] = await pool.query(query);
        
        // Send the JSON results back to the React frontend
        res.json(results);
        
    } catch (error) {
        console.error("Error generating leaderboard:", error);
        res.status(500).json({ error: 'Failed to generate leaderboard.' });
    }
});

module.exports = router;