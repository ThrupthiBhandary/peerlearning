const express = require('express');
const router = express.Router();

// Endpoint: GET /api/collaborate/posts
// Purpose: Get all *active* posts to display on the hub
router.get('/posts', async (req, res) => {
    const pool = req.pool;
    try {
        const query = `
            SELECT 
                P.post_id,
                P.user_id, -- Send the author's ID
                P.post_type,
                P.title,
                P.description,
                P.status,
                P.created_at,
                U.username AS author_name,
                U.email AS author_email -- Include email for contact
            FROM 
                CollabPosts P
            JOIN 
                Users U ON P.user_id = U.user_id
            WHERE 
                P.status = 'Active'
            ORDER BY 
                P.created_at DESC;
        `;
        const [posts] = await pool.query(query);
        res.json(posts);
    } catch (error) {
        console.error("Error fetching collab posts:", error);
        res.status(500).json({ error: 'Failed to retrieve posts.' });
    }
});

// Endpoint: POST /api/collaborate/posts
// Purpose: Create a new collaboration post
router.post('/posts', async (req, res) => {
    const pool = req.pool;
    const { user_id, post_type, title, description } = req.body;

    if (!user_id || !post_type || !title || !description) {
        return res.status(400).json({ error: 'All fields are required.' });
    }

    try {
        const query = `
            INSERT INTO CollabPosts (user_id, post_type, title, description)
            VALUES (?, ?, ?, ?);
        `;
        const [result] = await pool.query(query, [user_id, post_type, title, description]);
        
        res.status(201).json({ 
            message: 'Post created successfully!',
            postId: result.insertId
        });

    } catch (error) {
        console.error("Error creating post:", error);
        res.status(500).json({ error: 'Failed to create post.' });
    }
});

// Endpoint: PUT /api/collaborate/posts/:postId/close
// Purpose: Allow the author of a post to close it (marks it as 'Closed')
router.put('/posts/:postId/close', async (req, res) => {
    const pool = req.pool;
    const { postId } = req.params;
    const { userId } = req.body; // We need the user's ID to verify they are the author

    try {
        // First, check if the user is the author
        const [postRows] = await pool.query('SELECT user_id FROM CollabPosts WHERE post_id = ?', [postId]);
        
        if (postRows.length === 0) {
            return res.status(404).json({ error: 'Post not found.' });
        }

        if (postRows[0].user_id !== userId) {
            // Check if user is also an admin
            const [userRows] = await pool.query('SELECT user_type FROM Users WHERE user_id = ?', [userId]);
            if (userRows.length === 0 || userRows[0].user_type !== 'Admin') {
                return res.status(403).json({ error: 'You are not authorized to close this post.' });
            }
        }
        
        // If they are the author OR an admin, close it
        const updateQuery = `UPDATE CollabPosts SET status = 'Closed' WHERE post_id = ?`;
        await pool.query(updateQuery, [postId]);

        res.json({ message: 'Post closed successfully.' });

    } catch (error) {
        console.error("Error closing post:", error);
        res.status(500).json({ error: 'Failed to close post.' });
    }
});


// --- Endpoints for "Request-to-Collaborate" (Phase 1) ---

// Endpoint: POST /api/collaborate/posts/:postId/apply
// Purpose: Submit an application to join a post
router.post('/posts/:postId/apply', async (req, res) => {
    const pool = req.pool;
    const { postId } = req.params;
    const { user_id, application_message } = req.body; // user_id is the applicant

    if (!user_id || !application_message) {
        return res.status(400).json({ error: 'User ID and application message are required.' });
    }

    try {
        // Check if user is applying to their own post
        const [postRows] = await pool.query('SELECT user_id FROM CollabPosts WHERE post_id = ?', [postId]);
        if (postRows.length > 0 && postRows[0].user_id === user_id) {
            return res.status(400).json({ error: 'You cannot apply to your own post.' });
        }

        const query = `
            INSERT INTO CollabApplicants (post_id, user_id, application_message, status)
            VALUES (?, ?, ?, 'Pending');
        `;
        await pool.query(query, [postId, user_id, application_message]);
        
        res.status(201).json({ message: 'Application submitted successfully!' });

    } catch (error) {
        console.error("Error submitting application:", error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'You have already applied to this post.' });
        }
        res.status(500).json({ error: 'Failed to submit application.' });
    }
});

// Endpoint: GET /api/collaborate/my-applications/:userId
// Purpose: Get all applications (and their status) for the current user
router.get('/my-applications/:userId', async (req, res) => {
    const pool = req.pool;
    const { userId } = req.params;

    try {
        const query = `
            SELECT post_id, status 
            FROM CollabApplicants 
            WHERE user_id = ?;
        `;
        const [applications] = await pool.query(query, [userId]);
        
        // Convert array to a simple map for easier lookup on the frontend
        // e.g., { 12: 'Pending', 15: 'Accepted' }
        const appStatusMap = new Map();
        for (const app of applications) {
            appStatusMap.set(app.post_id, app.status);
        }
        
        res.json(Object.fromEntries(appStatusMap));

    } catch (error) {
        console.error("Error fetching user applications:", error);
        res.status(500).json({ error: 'Failed to retrieve applications.' });
    }
});


// --- ⭐ NEW: Endpoints for "Review Applications" (Phase 2) ---

// Endpoint: GET /api/collaborate/my-posts/:userId
// Purpose: Get all posts created by a specific user (so they can manage them)
router.get('/my-posts/:userId', async (req, res) => {
    const pool = req.pool;
    const { userId } = req.params;
    try {
        // This query also counts pending applicants for the UI
        const query = `
            SELECT 
                P.post_id, 
                P.title, 
                P.status, 
                (SELECT COUNT(*) FROM CollabApplicants A WHERE A.post_id = P.post_id AND A.status = 'Pending') AS pending_applicants
            FROM 
                CollabPosts P
            WHERE 
                P.user_id = ?
            ORDER BY 
                P.created_at DESC;
        `;
        const [posts] = await pool.query(query, [userId]);
        res.json(posts);
    } catch (error) {
        console.error("Error fetching user's posts:", error);
        res.status(500).json({ error: 'Failed to retrieve your posts.' });
    }
});

// Endpoint: GET /api/collaborate/posts/:postId/applicants
// Purpose: Get all applicants for a *single* post
router.get('/posts/:postId/applicants', async (req, res) => {
    const pool = req.pool;
    const { postId } = req.params;
    try {
        const query = `
            SELECT 
                A.applicant_id,
                A.application_message,
                A.status,
                A.applied_at,
                U.user_id,
                U.username
            FROM 
                CollabApplicants A
            JOIN 
                Users U ON A.user_id = U.user_id
            WHERE 
                A.post_id = ?
            ORDER BY 
                A.applied_at ASC;
        `;
        const [applicants] = await pool.query(query, [postId]);
        res.json(applicants);
    } catch (error) {
        console.error("Error fetching applicants:", error);
        res.status(500).json({ error: 'Failed to retrieve applicants.' });
    }
});

// Endpoint: PUT /api/collaborate/applicants/:applicantId
// Purpose: Accept or Reject an applicant
router.put('/applicants/:applicantId', async (req, res) => {
    const pool = req.pool;
    const { applicantId } = req.params;
    const { newStatus } = req.body; // 'Accepted' or 'Rejected'

    if (newStatus !== 'Accepted' && newStatus !== 'Rejected') {
        return res.status(400).json({ error: "Invalid status. Must be 'Accepted' or 'Rejected'." });
    }

    try {
        const query = `
            UPDATE CollabApplicants 
            SET status = ? 
            WHERE applicant_id = ?;
        `;
        await pool.query(query, [newStatus, applicantId]);
        
        res.json({ message: `Applicant ${newStatus.toLowerCase()} successfully.` });

    } catch (error) {
        console.error("Error updating applicant status:", error);
        res.status(500).json({ error: 'Failed to update applicant status.' });
    }
});


module.exports = router;