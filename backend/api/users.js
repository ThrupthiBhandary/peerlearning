const express = require('express');
const router = express.Router();

// Endpoint: GET /api/users/:userId/info
// Purpose: Get a user's public-facing information
router.get('/:userId/info', async (req, res) => {
    const pool = req.pool;
    const { userId } = req.params;

    try {
        const query = `
            SELECT 
                user_id,
                username,
                user_type,
                reputation_score,
                is_tutor,
                created_at
            FROM Users 
            WHERE user_id = ?;
        `;
        const [userRows] = await pool.query(query, [userId]);

        if (userRows.length === 0) {
            return res.status(404).json({ error: 'User not found.' });
        }

        res.json(userRows[0]); // Send the user's public info
    } catch (error) {
        console.error("Error fetching user info:", error);
        res.status(500).json({ error: 'Failed to retrieve user info.' });
    }
});

// --- ⭐ NEW ENDPOINT ---
// Endpoint: GET /api/users/:userId/portfolio
// Purpose: Get a user's public portfolio entries (skills, certs, etc.)
router.get('/:userId/portfolio', async (req, res) => {
    const pool = req.pool;
    const { userId } = req.params;

    try {
        const query = `
            SELECT entry_id, entry_type, title, description, created_at
            FROM ProfileEntries
            WHERE user_id = ?
            ORDER BY entry_type, created_at DESC;
        `;
        const [entries] = await pool.query(query, [userId]);
        res.json(entries);
    } catch (error) {
        console.error("Error fetching user portfolio:", error);
        res.status(500).json({ error: 'Failed to retrieve user portfolio.' });
    }
});
router.get('/:userId/stats', async (req, res) => {
    const pool = req.pool;
    const { userId } = req.params;

    try {
        // Run two queries in parallel to get the counts
        const [sessionCountRows] = await pool.query(
            `SELECT COUNT(*) AS count FROM Sessions WHERE (tutor_id = ? OR learner_id = ?) AND status = 'Completed'`,
            [userId, userId]
        );

        const [quizCountRows] = await pool.query(
            `SELECT COUNT(*) AS count FROM QuizAttempts WHERE user_id = ?`,
            [userId]
        );

        res.json({
            sessions_completed: sessionCountRows[0].count,
            quizzes_taken: quizCountRows[0].count
        });

    } catch (error) {
        console.error("Error fetching user stats:", error);
        res.status(500).json({ error: 'Failed to retrieve stats.' });
    }
});


module.exports = router;