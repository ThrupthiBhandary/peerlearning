import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Calendar from 'react-calendar'; // <-- 1. Import the calendar component
// 2. We do NOT import 'react-calendar/dist/Calendar.css' here
//    because it's now imported in App.css
import '../styles/Calendar.css';
const API_BASE_URL = 'http://localhost:5000';

function SessionScheduler({ 
    currentUserId, 
    selectedTutorId, 
    selectedTutorName, 
    selectedSubjectId, 
    onSessionBooked 
}) {
    // --- ⭐ NEW: State for the "Smart" Calendar ---
    const [selectedDate, setSelectedDate] = useState(new Date()); // Default to today
    const [availableSlots, setAvailableSlots] = useState([]);
    const [selectedTime, setSelectedTime] = useState('');
    const [isLoadingSlots, setIsLoadingSlots] = useState(false);
    
    // State for submission
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [message, setMessage] = useState('');
    const [topic, setTopic] = useState('');

    // --- ⭐ NEW: Effect to fetch slots when the date changes ---
    useEffect(() => {
        // Don't fetch if no date is selected
        if (!selectedDate) {
            setAvailableSlots([]);
            setSelectedTime('');
            return;
        }

        // Format the date as 'YYYY-MM-DD' for the API
        const dateStr = selectedDate.toISOString().split('T')[0];

        const fetchSlots = async () => {
            setIsLoadingSlots(true);
            setMessage('');
            setAvailableSlots([]);
            setSelectedTime('');
            try {
                const response = await axios.get(`${API_BASE_URL}/api/tutors/${selectedTutorId}/available-slots`, {
                    params: { date: dateStr }
                });
                setAvailableSlots(response.data); // e.g., ['17:00', '18:00', '19:00']
            } catch (err) {
                console.error("Error fetching slots:", err);
                setMessage(`Error: ${err.response?.data?.error || 'Could not load slots.'}`);
            } finally {
                setIsLoadingSlots(false);
            }
        };

        fetchSlots();
    }, [selectedDate, selectedTutorId]); // Re-run when date or tutor changes

    
    // --- ⭐ MODIFIED: Submit handler now uses the selected slot ---
    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!selectedTime) {
            setMessage('Error: Please select an available time slot.');
            return;
        }
        if (!topic.trim()) {
            setMessage('Error: Please enter a topic.');
            return;
        }

        setIsSubmitting(true);
        setMessage('');
        
        // Combine the selected date and time for the SQL DATETIME format
        const dateStr = selectedDate.toISOString().split('T')[0];
        const finalSessionDate = `${dateStr} ${selectedTime}:00`;

        try {
            const payload = {
                tutor_id: selectedTutorId,
                learner_id: currentUserId, 
                subject_id: selectedSubjectId, 
                session_date: finalSessionDate, 
                topic_covered: topic,
            };

            const response = await axios.post(`${API_BASE_URL}/api/sessions`, payload);

            // 3. Handle Success
            setMessage(`Success! Session scheduled. ID: ${response.data.sessionId}`);
            
            if (onSessionBooked) {
                onSessionBooked();
            }
            
            // Clear form
            setTopic('');
            setSelectedTime('');
            setSelectedDate(new Date()); // Reset to today
            setAvailableSlots([]);

        } catch (error) {
            console.error('Session Scheduling Error:', error.response ? error.response.data : error.message);
            const errorMessage = error.response?.data?.error || 'Could not schedule session.';
            setMessage(`Error: ${errorMessage}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    // Helper to format "17:00" as "5:00 PM"
    const formatTimeSlot = (time) => {
        const [hour] = time.split(':');
        const hourNum = parseInt(hour);
        const ampm = hourNum >= 12 ? 'PM' : 'AM';
        const formattedHour = hourNum % 12 === 0 ? 12 : hourNum % 12;
        return `${formattedHour}:00 ${ampm}`;
    };
    
    // Handle date change from the calendar
    const handleDateChange = (date) => {
        setSelectedDate(date);
    };

    return (
        // Use the CSS class from App.css for styling
        <form onSubmit={handleSubmit} className="session-form">
            {/* The <h3> is in the parent SearchPage.jsx */}
            
            {message && (
                <p className={`message ${message.startsWith('Success') ? 'success' : 'error'}`}>
                    {message}
                </p>
            )}

            {/* --- ⭐ NEW: Smart Availability Fields --- */}
            
            <label>1. Select a Date</label>
            {/* This is the new Calendar component */}
            <Calendar
                onChange={handleDateChange}
                value={selectedDate}
                minDate={new Date()} // Users cannot select a date in the past
                // This component is now styled by App.css
            />

            {/* This section will show available slots */}
            {selectedDate && (
                <div className="time-slot-picker">
                    <label>2. Select an Available Time Slot</label>
                    {isLoadingSlots ? (
                        <p>Loading slots...</p>
                    ) : availableSlots.length > 0 ? (
                        <div className="time-slot-grid">
                            {availableSlots.map(time => (
                                <button
                                    type="button"
                                    key={time}
                                    // Set 'active' class if this slot is the one selected
                                    className={`time-slot-btn ${selectedTime === time ? 'active' : ''}`}
                                    onClick={() => setSelectedTime(time)}
                                    disabled={isSubmitting}
                                >
                                    {formatTimeSlot(time)}
                                </button>
                            ))}
                        </div>
                    ) : (
                        <p>No available slots for this tutor on this day.</p>
                    )}
                </div>
            )}
            
            {/* This section only appears after a slot is chosen */}
            {selectedTime && (
                <>
                    <label htmlFor="topic" style={{marginTop: '1rem'}}>3. Topic to Cover</label>
                    <input 
                        type="text" 
                        id="topic"
                        placeholder="e.g., 'SQL Joins', 'React Hooks'"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        required
                        disabled={isSubmitting}
                    />
                    <button type="submit" disabled={isSubmitting || !selectedTime || !topic}>
                        {isSubmitting ? 'Booking...' : 'Confirm Booking'}
                    </button>
                </>
            )}
        </form>
    );
}

export default SessionScheduler;