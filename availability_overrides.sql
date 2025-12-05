USE peer_learning_db;

-- This table stores specific exceptions (overrides) to the weekly rules
CREATE TABLE IF NOT EXISTS TutorAvailabilityOverrides (
    override_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    
    -- A specific date (e.g., '2025-11-25')
    override_date DATE NOT NULL, 
    
    -- The specific 1-hour slot (e.g., '17:00:00')
    start_time TIME NOT NULL,

    -- 'Available' means adding a new slot
    -- 'Booked' means blocking a default slot
    is_available BOOLEAN NOT NULL, 
    
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    -- A user can only have one rule for a specific time on a specific date
    UNIQUE(user_id, override_date, start_time) 
);