USE peer_learning_db;

-- This table will store all the "bulletin board" posts
CREATE TABLE IF NOT EXISTS CollabPosts (
    post_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    post_type ENUM('Hackathon', 'Project', 'Help Wanted', 'Guidance') NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    status ENUM('Active', 'Closed') NOT NULL DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
);