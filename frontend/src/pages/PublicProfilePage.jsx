import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams } from 'react-router-dom';
import '../styles/ProfilePage.css'; // <-- ⭐ FIX: Import the correct CSS file
import '../styles/Collaborate.css'; // Re-use for feedback list styles

const API_BASE_URL = 'http://localhost:5000';

function PublicProfilePage() {
    const { userId } = useParams(); // Get the user ID from the URL
    
    // ⭐ UPDATE: State for all 4 data points
    const [user, setUser] = useState(null);
    const [subjects, setSubjects] = useState([]);
    const [feedback, setFeedback] = useState([]);
    const [portfolio, setPortfolio] = useState([]); // <-- NEW

    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (userId) {
            fetchPublicProfileData();
        }
    }, [userId]);

    const fetchPublicProfileData = async () => {
        setIsLoading(true);
        setError(null);
        try {
            // ⭐ UPDATE: Fetch all 4 endpoints in parallel
            const [
                userRes, 
                subjectsRes, 
                feedbackRes,
                portfolioRes // <-- NEW
            ] = await Promise.all([
                axios.get(`${API_BASE_URL}/api/users/${userId}/info`),
                axios.get(`${API_BASE_URL}/api/profile/my-subjects/${userId}`),
                axios.get(`${API_BASE_URL}/api/profile/my-feedback/${userId}`),
                axios.get(`${API_BASE_URL}/api/users/${userId}/portfolio`) // <-- NEW
            ]);
            
            setUser(userRes.data);
            setSubjects(subjectsRes.data);
            setFeedback(feedbackRes.data);
            setPortfolio(portfolioRes.data); // <-- NEW
            
        } catch (err) {
            console.error("Error fetching public profile data:", err);
            setError("Could not load user profile.");
        } finally {
            setIsLoading(false);
        }
    };

    // Helper to render star ratings
    const renderStars = (rating) => {
        if (!rating) return null;
        return "★".repeat(rating) + "☆".repeat(5 - rating);
    };

    // --- ⭐ NEW: Logic to group portfolio items by type ---
    const groupedPortfolio = portfolio.reduce((acc, entry) => {
        const type = entry.entry_type; // 'Skill', 'Achievement', 'Certification'
        if (!acc[type]) {
            acc[type] = [];
        }
        acc[type].push(entry);
        return acc;
    }, {});

    if (isLoading) {
        return <div className="page-container"><p>Loading Profile...</p></div>;
    }
    
    if (error) {
        return <div className="page-container"><p className="message error">{error}</p></div>;
    }

    if (!user) {
        return <div className="page-container"><p className="message error">User not found.</p></div>;
    }

    return (
        <div className="page-container">
            <div className="page-header">
                {/* Use the new .public-profile-header style */}
                <div className="public-profile-header">
                    <h1>{user.username}</h1>
                    <span className={`user-status ${user.is_tutor ? 'status-active' : 'status-closed'}`}>
                        {user.is_tutor ? 'Verified Tutor' : 'Student'}
                    </span>
                </div>
                <p>Reputation Score: {user.reputation_score} | Member Since: {new Date(user.created_at).toLocaleDateString()}</p>
            </div>

            <div className="content-grid">
                {/* Column 1: Tutoring Subjects */}
                <div className="card">
                    <h2>Tutor Subjects</h2>
                    {subjects.length === 0 ? (
                        <p>{user.username} is not listed as a tutor for any subjects yet.</p>
                    ) : (
                        <ul className="profile-subjects-list">
                            {subjects.map(sub => (
                                <li key={sub.user_subject_id} className="profile-subject-item">
                                    <div className="profile-subject-info">
                                        <strong>{sub.subject_name}</strong>
                                        <span>Proficiency: {sub.proficiency_level}</span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {/* Column 2: Received Feedback */}
                <div className="card">
                    <h2>Feedback Received as Tutor</h2>
                    {feedback.length === 0 ? (
                        <p>{user.username} has not received any feedback yet.</p>
                    ) : (
                        <ul className="feedback-list">
                            {feedback.map(fb => (
                                <li key={fb.feedback_id} className="feedback-item">
                                    <span className="feedback-rating">{renderStars(fb.rating)}</span>
                                    <p className="feedback-comment">"{fb.comments || 'No comment left'}"</p>
                                    <span className="feedback-details">
                                        From: <strong>{fb.learner_name}</strong> for <strong>{fb.subject_name}</strong>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>

            {/* --- ⭐ NEW: Card 3: Public Portfolio (Grouped View) --- */}
            <div className="card" style={{marginTop: '2rem'}}>
                <h2>Portfolio</h2>
                {portfolio.length === 0 ? (
                    <p>{user.username} has not added any skills or achievements yet.</p>
                ) : (
                    <div className="portfolio-view">
                        {/* We check if the group exists before trying to map it */}
                        {groupedPortfolio['Skill'] && (
                            <div className="portfolio-group">
                                <h4>Skills</h4>
                                <ul className="portfolio-list">
                                    {groupedPortfolio['Skill'].map(entry => (
                                        <li key={entry.entry_id} className="portfolio-item">
                                            <div className="portfolio-item-info">
                                                <strong>{entry.title}</strong>
                                                {entry.description && <p>{entry.description}</p>}
                                            </div>
                                            {/* No remove button on public page */}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        {groupedPortfolio['Achievement'] && (
                            <div className="portfolio-group">
                                <h4>Achievements</h4>
                                <ul className="portfolio-list">
                                    {groupedPortfolio['Achievement'].map(entry => (
                                        <li key={entry.entry_id} className="portfolio-item">
                                            <div className="portfolio-item-info">
                                                <strong>{entry.title}</strong>
                                                {entry.description && <p>{entry.description}</p>}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        {groupedPortfolio['Certification'] && (
                            <div className="portfolio-group">
                                <h4>Certifications</h4>
                                <ul className="portfolio-list">
                                    {groupedPortfolio['Certification'].map(entry => (
                                        <li key={entry.entry_id} className="portfolio-item">
                                            <div className="portfolio-item-info">
                                                <strong>{entry.title}</strong>
                                                {entry.description && <p>{entry.description}</p>}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}
            </div>

        </div>
    );
}

export default PublicProfilePage;