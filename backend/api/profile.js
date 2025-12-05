const express = require('express');
const router = express.Router();

// Endpoint: GET /api/profile/subjects
// Purpose: Get a list of ALL available subjects for the dropdown menu
router.get('/subjects', async (req, res) => {
    const pool = req.pool;
    try {
        const [subjects] = await pool.query('SELECT * FROM Subjects ORDER BY subject_name ASC');
        res.json(subjects);
    } catch (error) {
        console.error("Error fetching all subjects:", error);
        res.status(500).json({ error: 'Failed to retrieve subjects.' });
    }
});

// Endpoint: POST /api/profile/subjects
// Purpose: Add a new subject to the main Subjects table (for the "Add New" button)
router.post('/subjects', async (req, res) => {
    const pool = req.pool;
    const { subject_name } = req.body;

    if (!subject_name || !subject_name.trim()) {
        return res.status(400).json({ error: 'Subject name is required.' });
    }

    try {
        const query = 'INSERT INTO Subjects (subject_name) VALUES (?)';
        const [result] = await pool.query(query, [subject_name.trim()]);
        
        // Return the newly created subject object
        res.status(201).json({
            subject_id: result.insertId,
            subject_name: subject_name.trim()
        });

    } catch (error) {
        console.error("Error adding new subject:", error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'This subject already exists.' });
        }
        res.status(500).json({ error: 'Failed to add new subject.' });
    }
});


// Endpoint: GET /api/profile/my-subjects/:userId
// Purpose: Get the specific subjects a user is registered to teach
router.get('/my-subjects/:userId', async (req, res) => {
    const pool = req.pool;
    const { userId } = req.params;

    try {
        const query = `
            SELECT 
                US.user_subject_id, 
                S.subject_name, 
                US.proficiency_level
            FROM 
                UserSubjects US
            JOIN 
                Subjects S ON US.subject_id = S.subject_id
            WHERE 
                US.user_id = ? AND US.role = 'Tutor';
        `;
        const [mySubjects] = await pool.query(query, [userId]);
        res.json(mySubjects);
    } catch (error) {
        console.error("Error fetching user's subjects:", error);
        res.status(500).json({ error: "Failed to retrieve user's subjects." });
    }
});

// Endpoint: POST /api/profile/my-subjects
// Purpose: Add a new subject to a user's tutor profile
router.post('/my-subjects', async (req, res) => {
    const pool = req.pool;
    const { userId, subjectId, proficiency, role } = req.body;

    if (!userId || !subjectId || !proficiency || !role) {
        return res.status(400).json({ error: 'Missing required fields.' });
    }

    try {
        // Also update the user's main profile to mark them as a tutor
        await pool.query('UPDATE Users SET is_tutor = TRUE WHERE user_id = ?', [userId]);

        const query = `
            INSERT INTO UserSubjects (user_id, subject_id, proficiency_level, role) 
            VALUES (?, ?, ?, ?);
        `;
        await pool.query(query, [userId, subjectId, proficiency, role]);
        
        res.status(201).json({ message: 'Subject added to your tutor profile!' });

    } catch (error) {
        console.error("Error adding user subject:", error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'You are already registered for this subject and role.' });
        }
        res.status(500).json({ error: 'Failed to add subject.' });
    }
});

// Endpoint: DELETE /api/profile/my-subjects/:userSubjectId
// Purpose: Remove a subject from a user's tutor profile
router.delete('/my-subjects/:userSubjectId', async (req, res) => {
    const pool = req.pool;
    const { userSubjectId } = req.params;

    try {
        const [result] = await pool.query('DELETE FROM UserSubjects WHERE user_subject_id = ?', [userSubjectId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Subject entry not found.' });
        }
        
        res.json({ message: 'Subject removed from your profile.' });

    } catch (error) {
        console.error("Error removing user subject:", error);
        res.status(500).json({ error: 'Failed to remove subject.' });
    }
});

// Endpoint: GET /api/profile/my-feedback/:userId
// Purpose: Get all feedback comments and ratings for a specific tutor
router.get('/my-feedback/:userId', async (req, res) => {
    const pool = req.pool;
    const { userId } = req.params; // This is the tutor's ID

    try {
        const query = `
            SELECT 
                F.feedback_id,
                F.rating,
                F.comments,
                DATE_FORMAT(S.session_date, '%Y-%m-%d') AS session_date, -- Add session date
                L_USER.username AS learner_name, -- Get the learner's name
                SUB.subject_name                 -- Get the subject name
            FROM 
                Feedback F
            JOIN 
                Sessions S ON F.session_id = S.session_id
            JOIN
                Users L_USER ON S.learner_id = L_USER.user_id -- Join Users table for the learner
            JOIN
                Subjects SUB ON S.subject_id = SUB.subject_id -- Join Subjects table
            WHERE 
                S.tutor_id = ? -- Filter by the tutor's ID
            ORDER BY 
                S.session_date DESC;
        `;
        
        const [feedback] = await pool.query(query, [userId]);
        res.json(feedback);

    } catch (error) {
        console.error("Error fetching tutor feedback:", error);
        res.status(500).json({ error: "Failed to retrieve your feedback." });
    }
});


// --- Endpoints for "Edit Info" ---

// Endpoint: PUT /api/profile/my-info
// Purpose: Update a user's basic info (like username)
router.put('/my-info', async (req, res) => {
    const pool = req.pool;
    const { userId } = req.query; // Get user ID from query parameter
    const { username } = req.body; // Get new username from body

    if (!userId || !username) {
        return res.status(400).json({ error: 'User ID and username are required.' });
    }

    try {
        const query = 'UPDATE Users SET username = ? WHERE user_id = ?';
        const [result] = await pool.query(query, [username, userId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'User not found.' });
        }
        res.json({ message: 'Username updated successfully.' });
    } catch (error) {
        console.error("Error updating username:", error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'This username is already taken.' });
        }
        res.status(500).json({ error: 'Failed to update username.' });
    }
});

// --- Endpoints for "Portfolio Entries" ---

// Endpoint: GET /api/profile/my-entries/:userId
// Purpose: Get all portfolio entries for *your own* profile
router.get('/my-entries/:userId', async (req, res) => {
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
        console.error("Error fetching portfolio entries:", error);
        res.status(500).json({ error: 'Failed to retrieve portfolio entries.' });
    }
});

// Endpoint: POST /api/profile/my-entries
// Purpose: Add a new portfolio entry (skill, cert, etc.)
router.post('/my-entries', async (req, res) => {
    const pool = req.pool;
    const { user_id, entry_type, title, description } = req.body;

    if (!user_id || !entry_type || !title) {
        return res.status(400).json({ error: 'User ID, type, and title are required.' });
    }

    try {
        const query = `
            INSERT INTO ProfileEntries (user_id, entry_type, title, description)
            VALUES (?, ?, ?, ?);
        `;
        await pool.query(query, [user_id, entry_type, title, description]);
        res.status(201).json({ message: 'Portfolio entry added successfully!' });
    } catch (error) {
        console.error("Error adding portfolio entry:", error);
        res.status(500).json({ error: 'Failed to add portfolio entry.' });
    }
});

// Endpoint: DELETE /api/profile/my-entries/:entryId
// Purpose: Delete a portfolio entry
router.delete('/my-entries/:entryId', async (req, res) => {
    const pool = req.pool;
    const { entryId } = req.params;

    try {
        const query = 'DELETE FROM ProfileEntries WHERE entry_id = ?';
        const [result] = await pool.query(query, [entryId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Entry not found.' });
        }
        res.json({ message: 'Portfolio entry removed.' });
    } catch (error) {
        console.error("Error removing portfolio entry:", error);
        res.status(500).json({ error: 'Failed to remove entry.' });
    }
});

// --- Endpoints for "Tutor Availability" (Weekly Rules) ---

// Endpoint: GET /api/profile/my-availability/:userId
// Purpose: Get the tutor's saved weekly availability rules
router.get('/my-availability/:userId', async (req, res) => {
    const pool = req.pool;
    const { userId } = req.params;

    try {
        const query = 'SELECT day_of_week, start_time, end_time FROM TutorAvailability WHERE user_id = ?';
        const [rows] = await pool.query(query, [userId]);
        
        // Convert the array of rules into a map for easy frontend use
        // e.g., { "Monday": { "start_time": "09:00", "end_time": "17:00" }, ... }
        const availabilityMap = {};
        for (const row of rows) {
            availabilityMap[row.day_of_week] = {
                start_time: row.start_time,
                end_time: row.end_time
            };
        }
        
        res.json(availabilityMap);
    } catch (error) {
        console.error("Error fetching availability:", error);
        res.status(500).json({ error: 'Failed to retrieve availability.' });
    }
});

// Endpoint: PUT /api/profile/my-availability
// Purpose: Save/Update the tutor's weekly availability rules
router.put('/my-availability', async (req, res) => {
    const pool = req.pool;
    const { userId } = req.query;
    const availabilityData = req.body; // e.g., { "Monday": { "start": "09:00", "end": "17:00" }, ... }

    if (!userId) {
        return res.status(400).json({ error: 'User ID is required.' });
    }

    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction(); // Start a transaction

        // 1. Delete all old availability rules for this user
        await connection.query('DELETE FROM TutorAvailability WHERE user_id = ?', [userId]);

        // 2. Insert all the new rules
        const insertQuery = `
            INSERT INTO TutorAvailability (user_id, day_of_week, start_time, end_time)
            VALUES ?;
        `;
        
        const newRules = [];
        for (const day in availabilityData) {
            const { start, end } = availabilityData[day];
            // Only insert if both start and end times are provided
            if (start && end) {
                newRules.push([userId, day, start, end]);
            }
        }

        // Only run the insert query if there are new rules to add
        if (newRules.length > 0) {
            await connection.query(insertQuery, [newRules]);
        }

        // 3. Commit the transaction
        await connection.commit();
        
        res.json({ message: 'Availability updated successfully!' });

    } catch (error) {
        if (connection) {
            await connection.rollback(); // Rollback on error
        }
        console.error("Error updating availability:", error);
        res.status(500).json({ error: 'Failed to update availability.' });
    } finally {
        if (connection) {
            connection.release(); // Always release the connection
        }
    }
});

// --- ⭐ NEW: Endpoints for "Smart Calendar" Overrides ---

// Endpoint: GET /api/profile/availability-overrides
// Purpose: Get all specific date overrides for a tutor
router.get('/availability-overrides', async (req, res) => {
    const pool = req.pool;
    const { userId, month, year } = req.query; // e.g., month=10 (for Nov), year=2025

    try {
        // Get all overrides for a given month/year
        const query = `
            SELECT 
                override_date, 
                DATE_FORMAT(start_time, '%H:%i') as start_time, 
                is_available
            FROM TutorAvailabilityOverrides
            WHERE 
                user_id = ? AND 
                MONTH(override_date) = ? AND 
                YEAR(override_date) = ?;
        `;
        // Note: MySQL MONTH() is 1-12, but JavaScript Date() is 0-11.
        // We will send the 0-11 month from JS and add 1 here.
        const [overrides] = await pool.query(query, [userId, parseInt(month) + 1, year]);
        res.json(overrides);
    } catch (error) {
        console.error("Error fetching overrides:", error);
        res.status(500).json({ error: 'Failed to retrieve availability overrides.' });
    }
});

// Endpoint: POST /api/profile/availability-overrides
// Purpose: Add or remove a specific 1-hour slot on a specific date
router.post('/availability-overrides', async (req, res) => {
    const pool = req.pool;
    const { userId, date, time, is_available } = req.body;

    if (!userId || !date || !time) {
        return res.status(400).json({ error: 'User ID, date, and time are required.' });
    }
    
    try {
        // 'REPLACE INTO' is a powerful MySQL command that works like
        // "INSERT this new rule, but if a rule for this UNIQUE key (user_id, date, time)
        // already exists, DELETE the old one and INSERT the new one."
        // This handles adds, updates, and deletes all in one query.
        const query = `
            REPLACE INTO TutorAvailabilityOverrides (user_id, override_date, start_time, is_available)
            VALUES (?, ?, ?, ?);
        `;
        
        await pool.query(query, [userId, date, time, is_available]);
        
        res.status(201).json({ message: 'Availability override saved.' });

    } catch (error) {
        console.error("Error saving override:", error);
        res.status(500).json({ error: 'Failed to save availability override.' });
    }
});


module.exports = router;