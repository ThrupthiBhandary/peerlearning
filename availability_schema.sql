USE peer_learning_db;

-- This table stores the weekly "rules" for a tutor's availability
CREATE TABLE IF NOT EXISTS TutorAvailability (
    availability_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    
    -- Day of the week (e.g., 'Monday', 'Tuesday')
    day_of_week VARCHAR(10) NOT NULL, 
    
    -- Start and end time for that day
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,

    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    -- A user can only have one rule per day
    UNIQUE(user_id, day_of_week) 
);