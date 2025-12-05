USE peer_learning_db;

-- 1. Defines the quiz itself
CREATE TABLE Quizzes (
    quiz_id INT PRIMARY KEY AUTO_INCREMENT,
    subject_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    FOREIGN KEY (subject_id) REFERENCES Subjects(subject_id)
);

-- 2. Stores each question for a quiz
CREATE TABLE Questions (
    question_id INT PRIMARY KEY AUTO_INCREMENT,
    quiz_id INT NOT NULL,
    question_text TEXT NOT NULL,
    -- Store options as a JSON array of strings
    options JSON NOT NULL, -- e.g., '["Option A", "Option B", "Option C"]'
    -- Store the correct answer as a string that matches one of the options
    correct_answer VARCHAR(255) NOT NULL,
    FOREIGN KEY (quiz_id) REFERENCES Quizzes(quiz_id) ON DELETE CASCADE
);

-- 3. Stores a user's score after they take a quiz
CREATE TABLE QuizAttempts (
    attempt_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    quiz_id INT NOT NULL,
    score INT NOT NULL, -- e.g., 8 (for 8/10)
    total_questions INT NOT NULL, -- e.g., 10
    attempt_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(user_id),
    FOREIGN KEY (quiz_id) REFERENCES Quizzes(quiz_id)
);

-- -- 4. --- SAMPLE QUIZ DATA (FOR TESTING) ---

-- -- Create a new quiz for DBMS (subject_id 1)
-- INSERT INTO Quizzes (subject_id, title, description) 
-- VALUES (1, 'DBMS Basics', 'Test your knowledge of fundamental database concepts.');

-- -- Get the ID of the quiz we just created (it should be 1)
-- SET @last_quiz_id = LAST_INSERT_ID();

-- -- Add questions to that quiz
-- INSERT INTO Questions (quiz_id, question_text, options, correct_answer)
-- VALUES 
-- (
--     @last_quiz_id, 
--     'What does SQL stand for?',
--     '["Strong Query Language", "Structured Query Language", "Simple Query Language"]',
--     'Structured Query Language'
-- ),
-- (
--     @last_quiz_id,
--     'Which of the following is NOT a DML command?',
--     '["SELECT", "INSERT", "CREATE", "UPDATE"]',
--     'CREATE'
-- );