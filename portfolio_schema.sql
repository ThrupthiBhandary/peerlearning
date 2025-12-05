USE peer_learning_db;

-- This table will store all "LinkedIn-style" entries
CREATE TABLE IF NOT EXISTS ProfileEntries (
    entry_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    
    -- This 'type' lets us use one table for all your ideas
    entry_type ENUM('Skill', 'Achievement', 'Certification') NOT NULL, 
    
    title VARCHAR(255) NOT NULL, -- e.g., "Python" or "Dean's List" or "AWS Cloud Practitioner"
    description TEXT, -- e.g., "Spring 2025" or "Amazon Web Services"
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
);