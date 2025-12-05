const express = require('express');
const router = express.Router();

// NOTE: In a production app, we would add middleware here
// to check if the user's token says they are an 'Admin'.
// For now, we will rely on the frontend to hide the links.

// --- Resource Management ---

// Endpoint: GET /api/admin/resources/pending
// Purpose: Get all resources that are NOT verified yet.
router.get('/resources/pending', async (req, res) => {
    const pool = req.pool;
    try {
        const query = `
            SELECT 
                R.resource_id, R.title, R.url_link, R.file_type,
                S.subject_name, U.username AS uploader_name
            FROM Resources R
            JOIN Subjects S ON R.subject_id = S.subject_id
            JOIN Users U ON R.uploaded_by_user_id = U.user_id
            WHERE R.is_verified = FALSE
            ORDER BY R.uploaded_at ASC;
        `;
        const [pendingResources] = await pool.query(query);
        res.json(pendingResources);
    } catch (error) {
        console.error("Error fetching pending resources:", error);
        res.status(500).json({ error: 'Failed to retrieve pending resources.' });
    }
});

// Endpoint: PUT /api/admin/resources/approve/:resourceId
// Purpose: Approve a resource by setting is_verified = TRUE
router.put('/resources/approve/:resourceId', async (req, res) => {
    const pool = req.pool;
    const { resourceId } = req.params;

    try {
        const query = 'UPDATE Resources SET is_verified = TRUE WHERE resource_id = ?';
        const [result] = await pool.query(query, [resourceId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Resource not found.' });
        }
        res.json({ message: 'Resource approved successfully.' });
    } catch (error) {
        console.error("Error approving resource:", error);
        res.status(500).json({ error: 'Failed to approve resource.' });
    }
});

// Endpoint: DELETE /api/admin/resources/reject/:resourceId
// Purpose: Reject a resource by deleting it from the database
router.delete('/resources/reject/:resourceId', async (req, res) => {
    const pool = req.pool;
    const { resourceId } = req.params;

    try {
        const query = 'DELETE FROM Resources WHERE resource_id = ?';
        const [result] = await pool.query(query, [resourceId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Resource not found.' });
        }
        res.json({ message: 'Resource rejected and deleted.' });
    } catch (error) {
        console.error("Error rejecting resource:", error);
        res.status(500).json({ error: 'Failed to reject resource.' });
    }
});

// --- Quiz Management ---

// Endpoint: POST /api/admin/quizzes
// Purpose: Create a new quiz shell
router.post('/quizzes', async (req, res) => {
    const pool = req.pool;
    const { title, description, subject_id } = req.body;

    if (!title || !subject_id) {
        return res.status(400).json({ error: 'Title and Subject ID are required.' });
    }

    try {
        const query = `
            INSERT INTO Quizzes (title, description, subject_id)
            VALUES (?, ?, ?);
        `;
        const [result] = await pool.query(query, [title, description, subject_id]);
        
        res.status(201).json({
            quiz_id: result.insertId,
            title: title,
            message: 'Quiz created successfully.'
        });

    } catch (error) {
        console.error("Error creating quiz:", error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'A quiz with this title already exists.' });
        }
        res.status(500).json({ error: 'Failed to create quiz.' });
    }
});

// Endpoint: POST /api/admin/questions
// Purpose: Add a new question to an existing quiz
router.post('/questions', async (req, res) => {
    const pool = req.pool;
    const { quiz_id, question_text, options, correct_answer } = req.body;

    if (!quiz_id || !question_text || !options || !correct_answer) {
        return res.status(400).json({ error: 'All fields are required.' });
    }

    try {
        // 'options' is sent as a JSON string from React
        const query = `
            INSERT INTO Questions (quiz_id, question_text, options, correct_answer)
            VALUES (?, ?, ?, ?);
        `;
        
        await pool.query(query, [quiz_id, question_text, options, correct_answer]);
        
        res.status(201).json({ message: 'Question added successfully!' });

    } catch (error) {
        console.error("Error adding question:", error);
        res.status(500).json({ error: 'Failed to add question.' });
    }
});


// Endpoint: POST /api/admin/quizzes/full
// Purpose: Create a new quiz and all its questions in a single transaction
router.post('/quizzes/full', async (req, res) => {
    const pool = req.pool;
    const { title, description, subject_id, questions } = req.body;

    if (!title || !subject_id || !questions || questions.length === 0) {
        return res.status(400).json({ error: 'Title, subject, and at least one question are required.' });
    }

    // Get a connection from the pool for the transaction
    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction(); // Start the transaction

        // 1. Create the Quiz Shell
        const quizQuery = `
            INSERT INTO Quizzes (title, description, subject_id)
            VALUES (?, ?, ?);
        `;
        const [quizResult] = await connection.query(quizQuery, [title, description, subject_id]);
        const newQuizId = quizResult.insertId;

        // 2. Prepare to insert all questions
        const questionQuery = `
            INSERT INTO Questions (quiz_id, question_text, options, correct_answer)
            VALUES ?; -- Use '?' for bulk insert
        `;
        
        // 3. Format the questions data for bulk insert
        // The data needs to be an array of arrays: [ [quizId, text, options, answer], [...] ]
        const questionValues = questions.map(q => [
            newQuizId,
            q.question_text,
            JSON.stringify(q.options), // Convert options array to JSON string
            q.correct_answer
        ]);

        // 4. Run the bulk insert query
        await connection.query(questionQuery, [questionValues]);

        // 5. If all queries succeeded, commit the transaction
        await connection.commit();
        
        res.status(201).json({
            quiz_id: newQuizId,
            title: title,
            questionsAdded: questions.length,
            message: 'Quiz and questions created successfully.'
        });

    } catch (error) {
        // 6. If any query failed, roll back all changes
        if (connection) {
            await connection.rollback();
        }
        console.error("Error creating full quiz:", error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'A quiz with this title already exists.' });
        }
        res.status(500).json({ error: 'Failed to create quiz.' });
    } finally {
        // 7. Always release the connection back to the pool
        if (connection) {
            connection.release();
        }
    }
});


// --- ⭐ NEW: Post Moderation ---

// Endpoint: GET /api/admin/posts/all
// Purpose: Get ALL posts from ALL users for moderation
router.get('/posts/all', async (req, res) => {
    const pool = req.pool;
    try {
        const query = `
            SELECT 
                P.post_id, P.user_id, P.post_type, P.title,
                P.description, P.status, P.created_at,
                U.username AS author_name
            FROM 
                CollabPosts P
            JOIN 
                Users U ON P.user_id = U.user_id
            ORDER BY 
                P.created_at DESC;
        `;
        const [posts] = await pool.query(query);
        res.json(posts);
    } catch (error) {
        console.error("Error fetching all posts:", error);
        res.status(500).json({ error: 'Failed to retrieve posts.' });
    }
});

// Endpoint: DELETE /api/admin/posts/:postId
// Purpose: (Admin) Force-delete any post
router.delete('/posts/:postId', async (req, res) => {
    const pool = req.pool;
    const { postId } = req.params;

    try {
        const query = 'DELETE FROM CollabPosts WHERE post_id = ?';
        const [result] = await pool.query(query, [postId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Post not found.' });
        }
        res.json({ message: 'Post successfully deleted by admin.' });
    } catch (error) {
        console.error("Error deleting post:", error);
        res.status(500).json({ error: 'Failed to delete post.' });
    }
});


module.exports = router;