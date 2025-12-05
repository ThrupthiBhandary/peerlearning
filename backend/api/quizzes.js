const express = require('express');
const router = express.Router();

// Endpoint: GET /api/quizzes
// Purpose: Get a list of all available quizzes, grouped by subject
router.get('/', async (req, res) => {
    const pool = req.pool;
    try {
        // This query joins with Subjects to show the subject name
        const query = `
            SELECT Q.quiz_id, Q.title, Q.description, S.subject_name 
            FROM Quizzes Q
            JOIN Subjects S ON Q.subject_id = S.subject_id
            ORDER BY S.subject_name, Q.title;
        `;
        const [quizzes] = await pool.query(query);
        res.json(quizzes);
    } catch (error) {
        console.error("Error fetching quizzes:", error);
        res.status(500).json({ error: 'Failed to retrieve quizzes.' });
    }
});

// Endpoint: GET /api/quizzes/:quizId
// Purpose: Get the details for a *single* quiz, including its questions and options
router.get('/:quizId', async (req, res) => {
    const pool = req.pool;
    const { quizId } = req.params;
    try {
        // First, get the quiz title
        const [quizRows] = await pool.query('SELECT title FROM Quizzes WHERE quiz_id = ?', [quizId]);
        if (quizRows.length === 0) {
            return res.status(404).json({ error: 'Quiz not found.' });
        }
        
        // Next, get all questions for that quiz
        // IMPORTANT: We do NOT select 'correct_answer' to prevent cheating
        const questionsQuery = `
            SELECT question_id, question_text, options 
            FROM Questions 
            WHERE quiz_id = ?;
        `;
        const [questions] = await pool.query(questionsQuery, [quizId]);

        res.json({
            title: quizRows[0].title,
            questions: questions
        });

    } catch (error) {
        console.error("Error fetching single quiz:", error);
        res.status(500).json({ error: 'Failed to retrieve quiz.' });
    }
});

// Endpoint: POST /api/quizzes/submit
// Purpose: Grade a user's quiz submission and save their attempt
router.post('/submit', async (req, res) => {
    const pool = req.pool;
    const { userId, quizId, answers } = req.body; // answers is e.g., { '1': 'Option A', '2': 'Option B' }

    if (!userId || !quizId || !answers) {
        return res.status(400).json({ error: 'User ID, Quiz ID, and answers are required.' });
    }

    try {
        // 1. Get the correct answers from the database
        const answersQuery = 'SELECT question_id, correct_answer FROM Questions WHERE quiz_id = ?';
        const [correctAnswersRows] = await pool.query(answersQuery, [quizId]);

        if (correctAnswersRows.length === 0) {
            return res.status(404).json({ error: 'Quiz questions not found.' });
        }
        
        // 2. Grade the quiz
        let score = 0;
        const totalQuestions = correctAnswersRows.length;
        
        for (const question of correctAnswersRows) {
            const questionId = question.question_id;
            const correctAnswer = question.correct_answer;
            const userAnswer = answers[questionId]; // Get the user's answer for this question

            if (userAnswer === correctAnswer) {
                score++; // Increment score if correct
            }
        }

        // 3. Save the attempt to the database
        const saveAttemptQuery = `
            INSERT INTO QuizAttempts (user_id, quiz_id, score, total_questions)
            VALUES (?, ?, ?, ?);
        `;
        await pool.query(saveAttemptQuery, [userId, quizId, score, totalQuestions]);

        // 4. Return the final score
        res.status(201).json({
            message: 'Quiz submitted successfully!',
            score: score,
            total: totalQuestions
        });

    } catch (error) {
        console.error("Error submitting quiz:", error);
        res.status(500).json({ error: 'Failed to submit quiz.' });
    }
});

// --- ⭐ NEW ENDPOINT ---
// Endpoint: GET /api/quizzes/my-attempts/:userId
// Purpose: Get a user's best score for every quiz they have taken
router.get('/my-attempts/:userId', async (req, res) => {
    const pool = req.pool;
    const { userId } = req.params;

    try {
        // This query finds the HIGHEST score for each quiz the user has attempted
        const query = `
            SELECT 
                quiz_id, 
                MAX(score) AS best_score, 
                total_questions
            FROM 
                QuizAttempts
            WHERE 
                user_id = ?
            GROUP BY 
                quiz_id, total_questions;
        `;
        const [attempts] = await pool.query(query, [userId]);
        
        // Convert the array to a simple map for the frontend
        // e.g., { "1": { "best_score": 2, "total": 2 } }
        const attemptsMap = {};
        for (const attempt of attempts) {
            attemptsMap[attempt.quiz_id] = {
                best_score: attempt.best_score,
                total: attempt.total_questions
            };
        }
        
        res.json(attemptsMap);

    } catch (error) {
        console.error("Error fetching user attempts:", error);
        res.status(500).json({ error: 'Failed to retrieve your quiz attempts.' });
    }
});


module.exports = router;