import React, { useState } from 'react';
import axios from 'axios'; 

const API_BASE_URL = 'http://localhost:5000';

// Component now expects props from SearchPage.jsx
function PeerSearch({ currentUserId, setSelectedTutor, setSelectedSubject }) { 
    const [subject, setSubject] = useState('');
    const [tutors, setTutors] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!subject) return;

        setIsLoading(true); 
        setError(null);
        setTutors([]); // Clear previous results
        
        try {
            // API call to the corrected /api/tutors/search endpoint
            const response = await axios.get(`${API_BASE_URL}/api/tutors/search`, {
                params: { 
                    subject_name: subject 
                }
            });
            
            // Filter out the current user from the search results
            const filteredTutors = response.data.filter(tutor => tutor.user_id !== currentUserId);
            setTutors(filteredTutors);
            
            if (filteredTutors.length === 0) {
                setError("No tutors found for this subject (or you are the only tutor!).");
            }
            
        } catch (err) {
            console.error("Error fetching tutors:", err);
            setError("Failed to connect to the server. Please ensure the backend is running.");
            setTutors([]);
        } finally {
            setIsLoading(false); 
        }
    };

    const handleBookSession = (tutor) => {
        // This connects to App.js (via SearchPage.jsx) to display the scheduler
        // ⭐ CRITICAL FIX: Pass the entire tutor object up
        setSelectedTutor({ 
            id: tutor.user_id, 
            name: tutor.username 
        });
        
        // ⭐ CRITICAL FIX: Pass the subject info up to remove the MOCK_SUBJECT_ID
        setSelectedSubject({
            id: tutor.subject_id,
            name: tutor.subject_name
        });
    };
    
    // Helper to render the rating safely
    const renderRating = (rating) => {
        if (!rating) {
            return <span className="rating">N/A</span>;
        }
        const numericRating = parseFloat(rating);
        return <span className="rating">{numericRating.toFixed(1)} ★</span>;
    };

    return (
        <div className="peer-search-container">
            {/* The <h2> is now in the parent page */}
            <form onSubmit={handleSearch} className="search-form">
                <input
                    type="text"
                    placeholder="Enter Subject (e.g., DBMS, React)"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    required
                />
                <button type="submit" disabled={isLoading}>
                    {isLoading ? 'Searching...' : 'Search'}
                </button>
            </form>

            {error && <p className="message error" style={{marginTop: '1rem'}}>{error}</p>}
            
            {/* Use the new 'item-list' class for the results */}
            <ul className="item-list tutor-list"> 
                {tutors.map((tutor) => (
                    // Use the new 'tutor-card' class for each item
                    <li key={tutor.user_id} className="tutor-card"> 
                        <div className="tutor-info">
                            <span className="tutor-name">{tutor.username}</span>
                            {/* ⭐ FIX: Display the *actual* subject name from the DB */}
                            <span className="tutor-subject">{tutor.subject_name}</span>
                        </div>
                        <div className="tutor-stats">
                            <span>Proficiency: <strong>{tutor.proficiency_level}</strong></span>
                            <span>Rating: {renderRating(tutor.average_rating)}</span>
                        </div>
                        
                        <div className="item-actions">
                            <button 
                                onClick={() => handleBookSession(tutor)}
                            >
                                Book Session
                            </button>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default PeerSearch;