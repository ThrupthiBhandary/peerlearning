const express = require('express');
const router = express.Router();

// Route to handle the tutor search functionality
router.get('/search', async (req, res) => {
    const subjectName = req.query.subject_name;
    const pool = req.pool; // Access the database pool from the middleware

    if (!subjectName) {
        return res.status(400).json({ error: 'Subject name is required for search.' });
    }

    try {
        // --- CORRECTED SQL QUERY ---
        const query = `
            SELECT
                U.user_id,
                U.username,
                US.proficiency_level,
                SUB.subject_id,      -- ⭐ FIX: Select the subject ID
                SUB.subject_name,    -- ⭐ FIX: Select the subject name from the 'Subjects' table (alias 'SUB')
                (
                    -- Use a different alias for the subquery to avoid ambiguity
                    SELECT AVG(F.rating) FROM Sessions S_inner 
                    JOIN Feedback F ON S_inner.session_id = F.session_id 
                    WHERE S_inner.tutor_id = U.user_id
                ) AS average_rating
            FROM
                Users U
            JOIN
                UserSubjects US ON U.user_id = US.user_id
            JOIN
                Subjects SUB ON US.subject_id = SUB.subject_id -- ⭐ ALIAS: 'Subjects' table is 'SUB'
            WHERE
                -- ⭐ FIX: Search by subject name from 'SUB' table and use LIKE for partial matching
                SUB.subject_name LIKE ? AND US.role = 'Tutor'
            ORDER BY
                average_rating DESC;
        `;
        
        // Execute the query, adding '%' wildcards for the LIKE search
        const [results] = await pool.query(query, [`%${subjectName}%`]);
        
        // Send the JSON results back to the React frontend
        res.json(results);
        
    } catch (error) {
        console.error("Error executing tutor search query:", error);
        res.status(500).json({ error: 'Failed to retrieve tutors.' });
    }
});

// --- ⭐ NEW: "Smart" Availability Endpoint (Part 2) ---

// Helper function to generate 1-hour time slots in 'HH:MM:SS' format
function generateTimeSlots(start, end) {
    const slots = [];
    let [startHour] = start.split(':').map(Number);
    const [endHour] = end.split(':').map(Number);
    
    for (let hour = startHour; hour < endHour; hour++) {
        const time = `${String(hour).padStart(2, '0')}:00:00`; // e.g., "17:00:00"
        slots.push(time);
    }
    return slots;
}

// Endpoint: GET /api/tutors/:tutorId/available-slots
// Purpose: Get a tutor's free slots for a *specific date*
router.get('/:tutorId/available-slots', async (req, res) => {
    const pool = req.pool;
    const { tutorId } = req.params;
    const { date } = req.query; // e.g., '2025-11-25'

    if (!date) {
        return res.status(400).json({ error: 'A date is required.' });
    }

    try {
        // --- This is the "Magic" Logic ---

        // 1. Get the day of the week (e.g., 'Tuesday') from the date
        const [dayNameRows] = await pool.query('SELECT DAYNAME(?) AS day_of_week', [date]);
        const dayOfWeek = dayNameRows[0].day_of_week;

        // 2. Get the tutor's default *rule* for that day of the week
        const ruleQuery = 'SELECT start_time, end_time FROM TutorAvailability WHERE user_id = ? AND day_of_week = ?';
        const [ruleRows] = await pool.query(ruleQuery, [tutorId, dayOfWeek]);

        let baseSlots = new Set();
        if (ruleRows.length > 0) {
            const { start_time, end_time } = ruleRows[0];
            // Generate all possible 1-hour slots from their rule
            // e.g., ['09:00:00', '10:00:00', ...]
            const defaultSlots = generateTimeSlots(start_time, end_time);
            defaultSlots.forEach(slot => baseSlots.add(slot));
        }

        // 3. Get all *overrides* for that specific date
        const overrideQuery = 'SELECT start_time, is_available FROM TutorAvailabilityOverrides WHERE user_id = ? AND override_date = ?';
        const [overrideRows] = await pool.query(overrideQuery, [tutorId, date]);

        for (const override of overrideRows) {
            if (override.is_available) {
                // 'Available' (true/1) means ADD this slot
                baseSlots.add(override.start_time);
            } else {
                // 'Booked' (false/0) means REMOVE this slot
                baseSlots.delete(override.start_time);
            }
        }

        // 4. Get all sessions *already booked* for this tutor on this *exact date*
        const bookedQuery = `
            SELECT DATE_FORMAT(session_date, '%H:00:00') AS booked_time 
            FROM Sessions 
            WHERE tutor_id = ? AND DATE(session_date) = ? AND status = 'Scheduled';
        `;
        const [bookedRows] = await pool.query(bookedQuery, [tutorId, date]);
        
        // 5. Remove any booked slots from our set
        for (const row of bookedRows) {
            baseSlots.delete(row.booked_time);
        }

        // 6. Convert the final Set back to a sorted array and send to frontend
        const availableSlots = Array.from(baseSlots).sort();
        
        // Format to 'HH:MM' for the frontend
        const finalSlots = availableSlots.map(time => time.substring(0, 5));

        res.json(finalSlots);

    } catch (error) {
        console.error("Error fetching available slots:", error);
        res.status(500).json({ error: 'Failed to retrieve slots.' });
    }
});


module.exports = router;