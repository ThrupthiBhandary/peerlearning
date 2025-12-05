USE peer_learning_db;

-- Table 1: CollabApplicants
-- This stores all the "requests-to-join" that users submit
CREATE TABLE IF NOT EXISTS CollabApplicants (
    applicant_id INT PRIMARY KEY AUTO_INCREMENT,
    post_id INT NOT NULL,
    user_id INT NOT NULL, -- Who applied
    application_message TEXT,
    status ENUM('Pending', 'Accepted', 'Rejected') NOT NULL DEFAULT 'Pending',
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (post_id) REFERENCES CollabPosts(post_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    UNIQUE(post_id, user_id) -- Prevent a user from applying to the same post twice
);

-- Table 2: ChatMessages
-- This stores every 1-on-1 chat message between two users
CREATE TABLE IF NOT EXISTS ChatMessages (
    message_id INT PRIMARY KEY AUTO_INCREMENT,
    session_id INT, -- <--- Add this new line here
    sender_id INT NOT NULL,
    receiver_id INT NOT NULL,
    message_text TEXT NOT NULL,
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_read BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (sender_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (session_id) REFERENCES Sessions(session_id) ON DELETE CASCADE -- <--- And this line
);