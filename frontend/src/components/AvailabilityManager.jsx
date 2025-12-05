import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Calendar from 'react-calendar'; // <-- ⭐ NEW: Import react-calendar
 // <-- NEW: Import calendar styles
import '../styles/ProfilePage.css'; // Use the ProfilePage.css for styling
import '../styles/Calendar.css';
const API_BASE_URL = 'http://localhost:5000';
const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Helper to generate 1-hour time slots for a day
const generateDaySlots = () => {
    const slots = [];
    for (let hour = 0; hour < 24; hour++) {
        slots.push(`${String(hour).padStart(2, '0')}:00:00`); // e.g., "09:00:00"
    }
    return slots;
};
const ALL_DAY_SLOTS = generateDaySlots(); // ['00:00:00', '01:00:00', ...]

function AvailabilityManager({ currentUserId }) {
    // --- State for Weekly Rules (Part 1) ---
    const [weeklySchedule, setWeeklySchedule] = useState({});
    const [isLoadingRules, setIsLoadingRules] = useState(true);
    const [message, setMessage] = useState('');

    // --- State for Calendar Overrides (Part 2) ---
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [overrides, setOverrides] = useState({}); // Stores overrides for the *visible* month
    const [isLoadingOverrides, setIsLoadingOverrides] = useState(false);
    
    // This state tracks the *combined* view of rules + overrides for a *single selected day*
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [daySlots, setDaySlots] = useState([]); // Slots for the selected day

    // Fetch both weekly rules and monthly overrides on load
    useEffect(() => {
        if (currentUserId) {
            fetchWeeklyRules();
            fetchOverrides(currentMonth);
        }
    }, [currentUserId]);

    // --- API Call 1: Fetch the default weekly rules ---
    const fetchWeeklyRules = async () => {
        setIsLoadingRules(true);
        try {
            const res = await axios.get(`${API_BASE_URL}/api/profile/my-availability/${currentUserId}`);
            setWeeklySchedule(res.data); // e.g., { "Tuesday": { "start_time": "17:00:00", ... } }
        } catch (err) {
            console.error("Error fetching weekly rules:", err);
            setMessage(`Error: ${err.response?.data?.error || 'Could not load rules.'}`);
        } finally {
            setIsLoadingRules(false);
        }
    };

    // --- API Call 2: Fetch the specific overrides for a given month ---
    const fetchOverrides = async (date) => {
        setIsLoadingOverrides(true);
        try {
            const res = await axios.get(`${API_BASE_URL}/api/profile/availability-overrides`, {
                params: {
                    userId: currentUserId,
                    month: date.getMonth(), // 0-11
                    year: date.getFullYear()
                }
            });
            // Convert array to a map for fast lookup: e.g., { '2025-11-25': { '17:00': true, '18:00': false } }
            const overrideMap = {};
            for (const override of res.data) {
                const dateStr = override.override_date.split('T')[0];
                if (!overrideMap[dateStr]) {
                    overrideMap[dateStr] = {};
                }
                overrideMap[dateStr][override.start_time] = override.is_available;
            }
            setOverrides(overrideMap);
        } catch (err) {
            console.error("Error fetching overrides:", err);
            setMessage(`Error: ${err.response?.data?.error || 'Could not load overrides.'}`);
        } finally {
            setIsLoadingOverrides(false);
        }
    };
    
    // --- MAIN LOGIC: Calculate slots for the *selected* day ---
    const calculateDaySlots = (date) => {
        const dayName = DAYS_OF_WEEK[date.getDay()]; // 'Tuesday'
        const dateStr = date.toISOString().split('T')[0]; // '2025-11-25'

        const defaultRule = weeklySchedule[dayName];
        const dayOverrides = overrides[dateStr] || {};

        const calculatedSlots = ALL_DAY_SLOTS.map(time => {
            let isAvailable = false; // Default to unavailable
            
            // 1. Check default rule
            if (defaultRule) {
                const startTime = defaultRule.start_time;
                const endTime = defaultRule.end_time;
                if (time >= startTime && time < endTime) {
                    isAvailable = true;
                }
            }

            // 2. Check for an override (it always wins)
            const overrideStatus = dayOverrides[time.substring(0, 5)]; // '17:00'
            if (overrideStatus === true) {
                isAvailable = true; // Specifically made available
            } else if (overrideStatus === false) {
                isAvailable = false; // Specifically blocked
            }

            return { time, isAvailable };
        });

        setDaySlots(calculatedSlots);
    };

    // Recalculate slots whenever the rules, overrides, or selected date change
    useEffect(() => {
        if (!isLoadingRules) { // Only calculate after rules are loaded
            calculateDaySlots(selectedDate);
        }
    }, [selectedDate, weeklySchedule, overrides, isLoadingRules]);
    
    // --- Event Handlers ---

    // User clicks a different month on the calendar
    const handleMonthChange = ({ activeStartDate }) => {
        setCurrentMonth(activeStartDate);
        fetchOverrides(activeStartDate);
    };

    // User clicks a new day on the calendar
    const handleDateChange = (date) => {
        setSelectedDate(date);
    };

    // User clicks a 1-hour time slot
    const handleSlotClick = async (time, currentStatus) => {
        const dateStr = selectedDate.toISOString().split('T')[0];
        const newStatus = !currentStatus; // Flip availability

        try {
            const payload = {
                userId: currentUserId,
                date: dateStr,
                time: time,
                is_available: newStatus
            };
            
            // Save this one change to the DB
            await axios.post(`${API_BASE_URL}/api/profile/availability-overrides`, payload);

            // Optimistically update the UI
            // 1. Update the overrides map
            setOverrides(prev => {
                const newOverrides = { ...prev };
                if (!newOverrides[dateStr]) {
                    newOverrides[dateStr] = {};
                }
                newOverrides[dateStr][time.substring(0, 5)] = newStatus;
                return newOverrides;
            });
            
            // 2. The `useEffect` will see that `overrides` changed
            // and automatically call `calculateDaySlots` to update the list.

        } catch (err) {
            console.error("Error saving override:", err);
            setMessage(`Error: ${err.response?.data?.error || 'Failed to save override.'}`);
        }
    };
    
    // Helper to format "17:00:00" as "5:00 PM"
    const formatTimeSlot = (time) => {
        const [hour] = time.split(':').map(Number);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const formattedHour = hour % 12 === 0 ? 12 : hour % 12;
        return `${formattedHour}:00 ${ampm}`;
    };

    return (
        <div className="availability-manager-v2">
            <h3>Manage My Availability</h3>
            <p>Select a day on the calendar to add or remove 1-hour time slots. (Weekly rules are not yet supported by this UI).</p>

            {message && (
                <p className={`message ${message.startsWith('Error') ? 'error' : 'success'}`}>
                    {message}
                </p>
            )}

            <div className="availability-grid">
                {/* Column 1: The Calendar */}
                <div className="calendar-container">
                    <Calendar
                        onChange={handleDateChange}
                        value={selectedDate}
                        onActiveStartDateChange={handleMonthChange}
                        minDate={new Date()} // Can't edit past dates
                        // We can add tileContent/tileClassName here later
                        // to show which days have availability
                    />
                </div>
                
                {/* Column 2: The Time Slots for the Selected Day */}
                <div className="slots-container">
                    <h4>Available Slots for {selectedDate.toLocaleDateString()}</h4>
                    {isLoadingRules || isLoadingOverrides ? (
                        <p>Loading slots...</p>
                    ) : (
                        <div className="slots-grid">
                            {daySlots.map(({ time, isAvailable }) => (
                                <button
                                    key={time}
                                    type="button"
                                    className={`slot-btn ${isAvailable ? 'available' : 'unavailable'}`}
                                    onClick={() => handleSlotClick(time, isAvailable)}
                                >
                                    {formatTimeSlot(time)}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default AvailabilityManager;