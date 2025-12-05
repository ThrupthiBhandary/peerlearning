USE peer_learning_db;

-- 1. DROP THE OLD, BROKEN TABLES
-- We drop these in reverse order to avoid foreign key errors
DROP TABLE IF EXISTS QuizAttempts;
DROP TABLE IF EXISTS Questions;
DROP TABLE IF EXISTS Quizzes;

-- 2. CREATE THE NEW, CORRECT TABLES

-- Table: Quizzes
CREATE TABLE IF NOT EXISTS Quizzes (
    quiz_id INT PRIMARY KEY AUTO_INCREMENT,
    subject_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    FOREIGN KEY (subject_id) REFERENCES Subjects(subject_id)
);

-- Table: Questions
CREATE TABLE IF NOT EXISTS Questions (
    question_id INT PRIMARY KEY AUTO_INCREMENT,
    quiz_id INT NOT NULL,
    question_text TEXT NOT NULL,
    options JSON NOT NULL,
    correct_answer VARCHAR(255) NOT NULL,
    FOREIGN KEY (quiz_id) REFERENCES Quizzes(quiz_id) ON DELETE CASCADE
);

-- Table: QuizAttempts
CREATE TABLE IF NOT EXISTS QuizAttempts (
    attempt_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    quiz_id INT NOT NULL,
    score INT NOT NULL,
    total_questions INT NOT NULL,
    attempt_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(user_id),
    FOREIGN KEY (quiz_id) REFERENCES Quizzes(quiz_id)
);

-- -- 3. ADD THE SAMPLE QUIZ DATA
-- -- (This will now work because the tables are correct)

-- -- Check if the 'DBMS Basics' quiz already exists
-- SELECT COUNT(*) INTO @quizExists FROM Quizzes WHERE title = 'DBMS Basics';

-- -- Only insert if the quiz does not exist
-- IF @quizExists = 0 THEN
--     -- Create a new quiz for DBMS (subject_id 1)
--     INSERT INTO Quizzes (subject_id, title, description) 
--     VALUES (1, 'DBMS Basics', 'Test your knowledge of fundamental database concepts.');
--     -- Get the ID of the quiz we just created
--     SET @last_quiz_id = LAST_INSERT_ID();

--     -- Add questions to that quiz
--     INSERT INTO Questions (quiz_id, question_text, options, correct_answer)
--     VALUES 
--     (
--         @last_quiz_id, 
--         'What does SQL stand for?',
--         '["Strong Query Language", "Structured Query Language", "Simple Query Language"]',
--         'Structured Query Language'
--     ),
--     (
--         @last_quiz_id,
--         'Which of the following is NOT a DML command?',
--         '["SELECT", "INSERT", "CREATE", "UPDATE"]',
--         'CREATE'
--     );
-- END IF;

-- SELECT 'Quiz schema fixed and sample data added successfully!' AS message;