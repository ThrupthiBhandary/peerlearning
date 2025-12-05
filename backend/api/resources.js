const express = require('express');
const router = express.Router();

// Endpoint: GET /api/resources
// Purpose: Get all *verified* resources to display on the page
router.get('/', async (req, res) => {
    const pool = req.pool;
    try {
        const query = `
            SELECT 
                R.resource_id,
                R.title,
                R.url_link,
                R.file_type,
                R.uploaded_at,
                S.subject_name,
                U.username AS uploader_name
            FROM 
                Resources R
            JOIN 
                Subjects S ON R.subject_id = S.subject_id
            JOIN 
                Users U ON R.uploaded_by_user_id = U.user_id
            WHERE 
                R.is_verified = TRUE  -- Only show admin-verified resources
            ORDER BY 
                S.subject_name, R.uploaded_at DESC;
        `;
        const [resources] = await pool.query(query);
        res.json(resources);
    } catch (error) {
        console.error("Error fetching resources:", error);
        res.status(500).json({ error: 'Failed to retrieve resources.' });
    }
});

// Endpoint: POST /api/resources
// Purpose: Submit a new resource (Auto-approved if user is a tutor)
router.post('/', async (req, res) => {
    const pool = req.pool;
    // Get all data from the frontend form
    const { subject_id, uploaded_by_user_id, title, url_link, file_type } = req.body;

    if (!subject_id || !uploaded_by_user_id || !title || !url_link || !file_type) {
        return res.status(400).json({ error: 'Missing required fields.' });
    }

    try {
        // --- Smart Verification Logic ---
        let isVerified = false; // Default to FALSE
        let message = 'Resource submitted successfully! It will be visible after admin review.';

        // Check if the user submitting is a tutor
        const [userRows] = await pool.query('SELECT is_tutor FROM Users WHERE user_id = ?', [uploaded_by_user_id]);
        
        // is_tutor is a BOOLEAN (TINYINT(1)) in SQL, so 1 means TRUE
        if (userRows.length > 0 && userRows[0].is_tutor === 1) { 
            isVerified = true; // Auto-approve this resource
            message = 'Resource submitted and auto-approved!';
        }
        // --- End of new logic ---

        const query = `
            INSERT INTO Resources 
                (subject_id, uploaded_by_user_id, title, url_link, file_type, is_verified)
            VALUES 
                (?, ?, ?, ?, ?, ?); -- Use the new isVerified variable
        `;
        
        await pool.query(query, [subject_id, uploaded_by_user_id, title, url_link, file_type, isVerified]);
        
        res.status(201).json({ 
            message: message // Send the dynamic message
        });

    } catch (error) {
        console.error("Error submitting resource:", error);
        res.status(500).json({ error: 'Failed to submit resource.' });
    }
});

module.exports = router;