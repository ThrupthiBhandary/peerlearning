const express = require('express');
const router = express.Router();

// Endpoint: POST /api/sessions
// Purpose: Create a new peer-learning session
router.post('/', async (req, res) => {
    const pool = req.pool;
    // Get data from the React frontend request body
    const { tutor_id, learner_id, subject_id, session_date, topic_covered } = req.body;

    // Basic Validation (Crucial for database integrity)
    if (!tutor_id || !learner_id || !subject_id || !session_date) {
        return res.status(400).json({ error: 'Missing required session fields.' });
    }

    try {
        // --- SQL INSERT QUERY ---
        const query = `
            INSERT INTO Sessions 
            (subject_id, tutor_id, learner_id, session_date, topic_covered, status) 
            VALUES (?, ?, ?, ?, ?, 'Scheduled');
        `;
        
        const [result] = await pool.query(query, [
            subject_id, 
            tutor_id, 
            learner_id, 
            session_date, 
            topic_covered
        ]);
        
        // Respond with success and the ID of the new session
        res.status(201).json({ 
            message: 'Session scheduled successfully!', 
            sessionId: result.insertId 
        });

    } catch (error) {
        console.error("Error creating session:", error);
        // Common error: a foreign key (user/subject ID) doesn't exist
        res.status(500).json({ error: 'Failed to schedule session due to a server or database error.' });
    }
});

// Endpoint: GET /api/sessions/:user_id
// Purpose: Retrieve all scheduled and completed sessions for a specific user (as tutor or learner)
router.get('/:userId', async (req, res) => {
    const pool = req.pool;
    const userId = req.params.userId; // Get the user ID from the URL parameter

    // Basic Validation
    if (!userId) {
        return res.status(400).json({ error: 'User ID is required.' });
    }

    try {
        // --- SQL SELECT QUERY (Retrieves comprehensive session details) ---
        const query = `
            SELECT
                S.session_id,
                DATE_FORMAT(S.session_date, '%Y-%m-%d %H:%i:%s') AS session_date, -- Clean date format
                S.topic_covered,
                S.status,
                S.tutor_id,           -- ⭐ CRITICAL FIX: Select the raw tutor_id
                S.learner_id,         -- ⭐ CRITICAL FIX: Select the raw learner_id
                SUB.subject_name,
                TUTOR.username AS tutor_name,
                LEARNER.username AS learner_name
            FROM 
                Sessions S
            JOIN 
                Subjects SUB ON S.subject_id = SUB.subject_id
            JOIN 
                Users TUTOR ON S.tutor_id = TUTOR.user_id
            JOIN 
                Users LEARNER ON S.learner_id = LEARNER.user_id
            WHERE 
                S.tutor_id = ? OR S.learner_id = ? 
            ORDER BY 
                S.session_date DESC;
        `;
        
        // Execute the query, passing the userId twice (once for tutor_id and once for learner_id)
        const [results] = await pool.query(query, [userId, userId]);
        
        // Send the JSON results back to the React frontend
        res.json(results);
        
    } catch (error) {
        console.error("Error retrieving sessions:", error);
        res.status(500).json({ error: 'Failed to retrieve sessions due to a database error.' });
    }
});

// Endpoint: PUT /api/sessions/:sessionId
// Purpose: Update the status (e.g., 'Canceled') or date/time of a session.
router.put('/:sessionId', async (req, res) => {
    const pool = req.pool;
    const sessionId = req.params.sessionId; // Session ID from the URL
    // Data from the request body (can include 'status' or 'session_date')
    const { status, session_date } = req.body; 

    // Basic Validation: Ensure we have something to update
    if (!status && !session_date) {
        return res.status(400).json({ error: 'No update parameters provided (status or session_date required).' });
    }

    // Build the SQL SET clause dynamically
    let updateFields = [];
    let queryParams = [];

    if (status) {
        updateFields.push('status = ?');
        queryParams.push(status);
    }
    
    // This allows rescheduling as well
    if (session_date) {
        updateFields.push('session_date = ?');
        queryParams.push(session_date);
    }
    
    // Check if any fields were actually set for update
    if (updateFields.length === 0) {
        return res.status(400).json({ error: 'Invalid update parameters.' });
    }

    // Append the WHERE clause criteria
    queryParams.push(sessionId);

    try {
        // --- SQL UPDATE QUERY ---
        const query = `
            UPDATE Sessions 
            SET ${updateFields.join(', ')} 
            WHERE session_id = ?;
        `;
        
        const [result] = await pool.query(query, queryParams);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: `Session with ID ${sessionId} not found.` });
        }
        
        res.json({ 
            message: `Session ${sessionId} successfully updated! New status: ${status || 'Date/Time changed'}.`
        });

    } catch (error) {
        console.error("Error updating session:", error);
        res.status(500).json({ error: 'Failed to update session due to a database error.' });
    }
});

// Endpoint: POST /api/sessions/feedback
// Purpose: Record rating and comments into the Feedback table and update tutor reputation.
// Endpoint: POST /api/sessions/feedback
// Purpose: Record rating and comments into the Feedback table and update tutor reputation.
router.post('/feedback', async (req, res) => {
    const pool = req.pool;
    const { sessionId, rating, comments } = req.body;

    // Validation
    if (!sessionId || !rating) {
        return res.status(400).json({ error: 'Session ID and rating are required.' });
    }
    if (rating < 1 || rating > 5) {
        return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
    }

    try {
        // --- TRANSACTION START ---
        await pool.query('START TRANSACTION');

        // 1. Insert the feedback record
        const insertFeedbackQuery = `
            INSERT INTO Feedback (session_id, rating, comments) 
            VALUES (?, ?, ?);
        `;
        await pool.query(insertFeedbackQuery, [sessionId, rating, comments]);

        // 2. Mark the session as 'Completed'
        const updateSessionQuery = `
            UPDATE Sessions SET status = 'Completed' WHERE session_id = ?;
        `;
        await pool.query(updateSessionQuery, [sessionId]);
        
        // 3. Recalculate tutor's average rating and update reputation_score
        //    3.1 Get tutor_id for this session
        const [sessionRows] = await pool.query(
            'SELECT tutor_id FROM Sessions WHERE session_id = ?',
            [sessionId]
        );
        
        if (sessionRows.length === 0) {
            await pool.query('ROLLBACK');
            return res.status(404).json({ error: 'Session not found.' });
        }
        
        const tutorId = sessionRows[0].tutor_id;
        
        //    3.2 Compute AVG rating across all feedback for this tutor
        const [avgRows] = await pool.query(
            `
            SELECT AVG(F.rating) AS avg_rating
            FROM Sessions S
            JOIN Feedback F ON S.session_id = F.session_id
            WHERE S.tutor_id = ?;
            `,
            [tutorId]
        );

        const avgRating = avgRows[0].avg_rating || 0; // null -> 0 fallback

        //    3.3 Update Users.reputation_score with the average
        const updateTutorScoreQuery = `
            UPDATE Users SET reputation_score = ? WHERE user_id = ?;
        `;
        await pool.query(updateTutorScoreQuery, [avgRating, tutorId]);

        // --- COMMIT ---
        await pool.query('COMMIT');

        res.status(201).json({ 
            message: 'Feedback submitted, session marked as complete, and reputation updated!' 
        });
        

    } catch (error) {
        await pool.query('ROLLBACK');
        console.error("Error submitting feedback:", error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Feedback has already been submitted for this session.' });
        }
        res.status(500).json({ error: 'Failed to submit feedback due to a database error.' });
    }
});

router.get('/chat/permission/:sessionId', async (req, res) => {
    const pool = req.pool;
    const sessionId = req.params.sessionId;

    if (!sessionId) return res.status(400).json({ error: "Missing Session ID" });

    try {
        // 1. Check Session Status & Time Logic
        const sessionQuery = `
            SELECT status, session_date, tutor_id, learner_id 
            FROM Sessions 
            WHERE session_id = ?
        `;
        const [rows] = await pool.query(sessionQuery, [sessionId]);

        if (rows.length === 0) return res.status(404).json({ allowed: false, reason: "Session not found" });

        const session = rows[0];
        const now = new Date();
        const sessionDate = new Date(session.session_date);
        
        // Logic: Allowed if Scheduled OR (Completed AND within 24 hours)
        let isAllowed = false;
        let reason = "";

        if (session.status === 'Scheduled') {
            isAllowed = true;
        } else if (session.status === 'Completed') {
            const hoursDiff = Math.abs(now - sessionDate) / 36e5; // Calculate difference in hours
            // Note: Usually we check completion date, but session_date is a good proxy for now
            if (hoursDiff <= 24) {
                isAllowed = true;
            } else {
                reason = "Chat closed. Session ended over 24 hours ago.";
            }
        } else {
            reason = "Chat is unavailable for Canceled sessions.";
        }

        // 2. Fetch Chat History
        // ⭐ FIX: Filter by session_id to ensure chats are separated by subject
        let history = [];
        if (isAllowed) {
            const historyQuery = `
                SELECT * FROM ChatMessages 
                WHERE session_id = ?
                ORDER BY sent_at ASC
            `;
            // ⭐ FIX: We only need sessionId now to get the correct history for this specific session
            const [msgs] = await pool.query(historyQuery, [sessionId]);
            history = msgs;
        }

        res.json({ 
            allowed: isAllowed, 
            reason, 
            tutorId: session.tutor_id, 
            learnerId: session.learner_id,
            history 
        });

    } catch (error) {
        console.error("Chat permission error:", error);
        res.status(500).json({ error: "Server error checking chat permissions" });
    }
});
router.get('/ratings/:tutorId', async (req, res) => {
    const pool = req.pool;
    const { tutorId } = req.params;

    try {
        const [rows] = await pool.query(`
            SELECT 
                S.session_id,
                F.rating,
                F.comments
            FROM Sessions S
            JOIN Feedback F ON S.session_id = F.session_id
            WHERE S.tutor_id = ?
        `, [tutorId]);

        res.json(rows);
    } catch (error) {
        console.error("Error fetching tutor ratings:", error);
        res.status(500).json({ error: 'Failed to get ratings' });
    }
});


module.exports = router;