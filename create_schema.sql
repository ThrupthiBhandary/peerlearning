-- 1. CREATE THE DATABASE (Safe Check)
CREATE DATABASE IF NOT EXISTS peer_learning_db;

-- 2. USE THE DATABASE
USE peer_learning_db;

-- =======================================================
-- TABLE CREATION (WITH 'IF NOT EXISTS' SAFETY)
-- =======================================================

-- Table: Users (Stores all user profiles)
CREATE TABLE IF NOT EXISTS Users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    user_type ENUM('Student', 'Admin') NOT NULL DEFAULT 'Student',
    reputation_score INT DEFAULT 0,
    is_tutor BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table: Subjects (List of all subjects)
CREATE TABLE IF NOT EXISTS Subjects (
    subject_id INT PRIMARY KEY AUTO_INCREMENT,
    subject_name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT
);

-- Table: UserSubjects (Links users to subjects they tutor or learn)
CREATE TABLE IF NOT EXISTS UserSubjects (
    user_subject_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    subject_id INT NOT NULL,
    proficiency_level ENUM('Beginner', 'Intermediate', 'Expert') NOT NULL,
    role ENUM('Tutor', 'Learner') NOT NULL,
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES Subjects(subject_id) ON DELETE CASCADE,
    UNIQUE (user_id, subject_id, role)
);

-- Table: Sessions (Records every peer-learning session)
CREATE TABLE IF NOT EXISTS Sessions (
    session_id INT PRIMARY KEY AUTO_INCREMENT,
    subject_id INT NOT NULL,
    tutor_id INT NOT NULL,
    learner_id INT NOT NULL,
    session_date DATETIME NOT NULL,
    topic_covered VARCHAR(255),
    status ENUM('Scheduled', 'Completed', 'Canceled', 'Rescheduled') NOT NULL,
    FOREIGN KEY (subject_id) REFERENCES Subjects(subject_id),
    FOREIGN KEY (tutor_id) REFERENCES Users(user_id),
    FOREIGN KEY (learner_id) REFERENCES Users(user_id)
);

-- Table: Feedback (Stores ratings and comments after a session)
CREATE TABLE IF NOT EXISTS Feedback (
    feedback_id INT PRIMARY KEY AUTO_INCREMENT,
    session_id INT UNIQUE NOT NULL,
    rating INT CHECK (rating >= 1 AND rating <= 5) NOT NULL,
    comments TEXT,
    feedback_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES Sessions(session_id) ON DELETE CASCADE
);

-- Table: Projects (Defines hackathons or long-term projects)
-- CREATE TABLE IF NOT EXISTS Projects (
--     project_id INT PRIMARY KEY AUTO_INCREMENT,
--     project_name VARCHAR(255) NOT NULL,
--     topic VARCHAR(255),
--     start_date DATE,
--     end_date DATE,
--     status ENUM('Planning', 'Active', 'Completed', 'Archived') NOT NULL
-- );

-- Table: Teams (Groups of users working on a project)
-- CREATE TABLE IF NOT EXISTS Teams (
--     team_id INT PRIMARY KEY AUTO_INCREMENT,
--     project_id INT NOT NULL,
--     team_name VARCHAR(100) NOT NULL,
--     leader_user_id INT NOT NULL,
--     FOREIGN KEY (project_id) REFERENCES Projects(project_id) ON DELETE CASCADE,
--     FOREIGN KEY (leader_user_id) REFERENCES Users(user_id),
--     UNIQUE (project_id, team_name)
-- );

-- Table: TeamMembers (Links users to their teams)
-- CREATE TABLE IF NOT EXISTS TeamMembers (
--     team_member_id INT PRIMARY KEY AUTO_INCREMENT,
--     team_id INT NOT NULL,
--     user_id INT NOT NULL,
--     joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--     FOREIGN KEY (team_id) REFERENCES Teams(team_id) ON DELETE CASCADE,
--     FOREIGN KEY (user_id) REFERENCES Users(user_id),
--     UNIQUE (team_id, user_id)
-- );

-- Table: Meetups (Records collaboration meetings)
-- CREATE TABLE IF NOT EXISTS Meetups (
--     meetup_id INT PRIMARY KEY AUTO_INCREMENT,
--     team_id INT NOT NULL,
--     scheduled_time DATETIME NOT NULL,
--     location VARCHAR(255),
--     outcome_notes TEXT,
--     FOREIGN KEY (team_id) REFERENCES Teams(team_id) ON DELETE CASCADE
-- );

-- Table: Attendance (Tracks who attended a specific meetup)
-- CREATE TABLE IF NOT EXISTS Attendance (
--     attendance_id INT PRIMARY KEY AUTO_INCREMENT,
--     meetup_id INT NOT NULL,
--     user_id INT NOT NULL,
--     is_present BOOLEAN DEFAULT FALSE,
--     FOREIGN KEY (meetup_id) REFERENCES Meetups(meetup_id) ON DELETE CASCADE,
--     FOREIGN KEY (user_id) REFERENCES Users(user_id),
--     UNIQUE (meetup_id, user_id)
-- );

-- Table: Resources (Stores links/info for learning materials)
CREATE TABLE IF NOT EXISTS Resources (
    resource_id INT PRIMARY KEY AUTO_INCREMENT,
    subject_id INT NOT NULL,
    uploaded_by_user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    url_link VARCHAR(2048),
    file_type ENUM('PDF', 'Link', 'Note', 'Video') NOT NULL,
    is_verified BOOLEAN DEFAULT FALSE,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (subject_id) REFERENCES Subjects(subject_id),
    FOREIGN KEY (uploaded_by_user_id) REFERENCES Users(user_id)
);

-- Table: Notifications (Stores all system notifications and reminders)
-- CREATE TABLE IF NOT EXISTS Notifications (
--     notification_id INT PRIMARY KEY AUTO_INCREMENT,
--     user_id INT NOT NULL,
--     message TEXT NOT NULL,
--     type ENUM('Session Reminder', 'Feedback Request', 'Hackathon Update', 'Resource Approved', 'Quiz Due') NOT NULL,
--     is_read BOOLEAN DEFAULT FALSE,
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--     FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
-- );

-- =======================================================
-- NEW QUIZ TABLES (WITH ALL FIXES)
-- =======================================================

-- Table: Quizzes (Defines the self-assessment quizzes)
CREATE TABLE IF NOT EXISTS Quizzes (
    quiz_id INT PRIMARY KEY AUTO_INCREMENT,
    subject_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    FOREIGN KEY (subject_id) REFERENCES Subjects(subject_id)
);

-- Table: Questions (Stores individual quiz questions)
CREATE TABLE IF NOT EXISTS Questions (
    question_id INT PRIMARY KEY AUTO_INCREMENT,
    quiz_id INT NOT NULL,
    question_text TEXT NOT NULL,
    options JSON NOT NULL, -- <-- Includes the 'options' fix
    correct_answer VARCHAR(255) NOT NULL,
    FOREIGN KEY (quiz_id) REFERENCES Quizzes(quiz_id) ON DELETE CASCADE
);

-- Table: QuizAttempts (Tracks a student's attempt on a quiz)
CREATE TABLE IF NOT EXISTS QuizAttempts (
    attempt_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    quiz_id INT NOT NULL,
    score INT NOT NULL,
    total_questions INT NOT NULL, -- <-- Includes the 'total_questions' fix
    attempt_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(user_id),
    FOREIGN KEY (quiz_id) REFERENCES Quizzes(quiz_id)
);


-- -- =======================================================
-- -- INITIAL DATA INSERTION (WILL SAFELY SKIP DUPLICATES)
-- -- =======================================================

-- -- Initial Users (Will fail safely if usernames/emails are duplicates)
-- INSERT IGNORE INTO Users (username, email, password_hash, user_type, is_tutor) VALUES
-- ('alice_student', 'alice@university.edu', 'hashed_pass_1', 'Student', FALSE),
-- ('bob_tutor', 'bob@university.edu', 'hashed_pass_2', 'Student', TRUE),
-- ('admin_user', 'admin@university.edu', 'hashed_pass_3', 'Admin', TRUE),
-- ('charlie_learner', 'charlie@university.edu', 'hashed_pass_4', 'Student', FALSE);

-- -- Initial Subjects (Will fail safely if subject_names are duplicates)
-- INSERT IGNORE INTO Subjects (subject_name, description) VALUES
-- ('Database Management Systems (DBMS)', 'Relational databases, SQL, and data modeling.'),
-- ('React Development', 'Building user interfaces with the React library.'),
-- ('Calculus I', 'Limits, derivatives, and integrals.');

-- -- User Proficiency (Will fail safely if (user_id, subject_id, role) is a duplicate)
-- INSERT IGNORE INTO UserSubjects (user_id, subject_id, proficiency_level, role) VALUES
-- (2, 1, 'Expert', 'Tutor'),
-- (2, 2, 'Expert', 'Tutor'),
-- (1, 1, 'Beginner', 'Learner'),
-- (4, 2, 'Beginner', 'Learner');

-- -- =======================================================
-- -- SAMPLE QUIZ DATA (WILL SAFELY SKIP DUPLICATES)
-- -- =======================================================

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