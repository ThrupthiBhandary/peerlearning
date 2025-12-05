import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/ProfilePage.css'; // <-- Make sure this is imported
import AvailabilityManager from '../components/AvailabilityManager'; // <-- Import AvailabilityManager

const API_BASE_URL = 'http://localhost:5000';

function ProfilePage({ currentUserId }) {
    // State for all data
    const [allSubjects, setAllSubjects] = useState([]);
    const [mySubjects, setMySubjects] = useState([]);
    const [myFeedback, setMyFeedback] = useState([]);
    const [myPortfolio, setMyPortfolio] = useState([]);
    const [myInfo, setMyInfo] = useState(null);

    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(''); // For tutor subjects
    const [portfolioMessage, setPortfolioMessage] = useState(''); // For portfolio
    const [infoMessage, setInfoMessage] = useState(''); // For user info

    // --- ⭐ NEW: State to control View/Edit Mode ---
    const [isEditMode, setIsEditMode] = useState(false);

    // Form state for "Become a Tutor"
    const [selectedSubjectId, setSelectedSubjectId] = useState('');
    const [proficiency, setProficiency] = useState('Intermediate');
    
    // Form state for "Edit Info"
    const [editUsername, setEditUsername] = useState('');

    // Form state for "Add Portfolio"
    const [entryType, setEntryType] = useState('Skill');
    const [entryTitle, setEntryTitle] = useState('');
    const [entryDescription, setEntryDescription] = useState('');


    useEffect(() => {
        if (currentUserId) {
            fetchProfileData();
        }
    }, [currentUserId]);

    const fetchProfileData = async () => {
        setIsLoading(true);
        setError(null);
        try {
            // ⭐ UPDATE: Fetch 5 endpoints in parallel
            const [
                allSubjectsRes, 
                mySubjectsRes, 
                myFeedbackRes,
                myInfoRes,
                myPortfolioRes
            ] = await Promise.all([
                axios.get(`${API_BASE_URL}/api/profile/subjects`),
                axios.get(`${API_BASE_URL}/api/profile/my-subjects/${currentUserId}`),
                axios.get(`${API_BASE_URL}/api/profile/my-feedback/${currentUserId}`),
                axios.get(`${API_BASE_URL}/api/users/${currentUserId}/info`), // Get my info
                axios.get(`${API_BASE_URL}/api/profile/my-entries/${currentUserId}`) // Get my portfolio
            ]);
            
            setAllSubjects(allSubjectsRes.data);
            setMySubjects(mySubjectsRes.data);
            setMyFeedback(myFeedbackRes.data);
            setMyInfo(myInfoRes.data);
            setMyPortfolio(myPortfolioRes.data);

            // Pre-fill edit form with current username
            setEditUsername(myInfoRes.data.username); 
            
            // Set default for subject dropdown
            if (allSubjectsRes.data.length > 0 && !selectedSubjectId) {
                setSelectedSubjectId(allSubjectsRes.data[0].subject_id);
            }
            
        } catch (err) {
            console.error("Error fetching profile data:", err);
            setError("Could not load profile data.");
        } finally {
            setIsLoading(false);
        }
    };

    // --- Handler to update username ---
    const handleUpdateInfo = async (e) => {
        e.preventDefault();
        setInfoMessage('');
        try {
            const payload = { username: editUsername };
            const response = await axios.put(`${API_BASE_URL}/api/profile/my-info`, payload, {
                params: { userId: currentUserId } // Send userId as a query param
            });
            setInfoMessage(response.data.message);
            // Update the 'user' object in localStorage so the sidebar updates on next refresh
            const storedUser = JSON.parse(localStorage.getItem('user'));
            storedUser.username = editUsername;
            localStorage.setItem('user', JSON.stringify(storedUser));
            
            // Update local state to show new username
            setMyInfo(prev => ({ ...prev, username: editUsername }));

        } catch (err) {
            console.error("Error updating info:", err);
            setInfoMessage(`Error: ${err.response?.data?.error || 'Failed to update.'}`);
        }
    };

    // --- Handler to add a tutor subject ---
    const handleAddSubject = async (e) => {
        e.preventDefault();
        setMessage('');
        try {
            const payload = {
                userId: currentUserId,
                subjectId: selectedSubjectId,
                proficiency: proficiency,
                role: 'Tutor' // Explicitly setting the role
            };

            const response = await axios.post(`${API_BASE_URL}/api/profile/my-subjects`, payload);
            setMessage(response.data.message || 'Subject added successfully!');
            
            // Refresh all profile data
            fetchProfileData(); 
            
        } catch (err) {
            console.error("Error adding subject:", err.response?.data || err);
            setMessage(`Error: ${err.response?.data?.error || 'Failed to add subject.'}`);
        }
    };

    // --- Handler to remove a tutor subject ---
    const handleRemoveSubject = async (userSubjectId) => {
        if (!window.confirm("Are you sure you want to stop tutoring this subject?")) {
            return;
        }
        
        try {
            const response = await axios.delete(`${API_BASE_URL}/api/profile/my-subjects/${userSubjectId}`);
            setMessage(response.data.message || 'Subject removed.');
            
            // Refresh all profile data
            fetchProfileData();

        } catch (err) {
            console.error("Error removing subject:", err.response?.data || err);
            setMessage(`Error: ${err.response?.data?.error || 'Failed to remove subject.'}`);
        }
    };
    
    // --- Handlers for Portfolio ---
    const handleAddPortfolioEntry = async (e) => {
        e.preventDefault();
        setPortfolioMessage('');
        try {
            const payload = {
                user_id: currentUserId,
                entry_type: entryType,
                title: entryTitle,
                description: entryDescription
            };
            const response = await axios.post(`${API_BASE_URL}/api/profile/my-entries`, payload);
            setPortfolioMessage(response.data.message);
            
            // Clear form and refresh data
            setEntryTitle('');
            setEntryDescription('');
            fetchProfileData();

        } catch (err) {
            console.error("Error adding portfolio entry:", err);
            setPortfolioMessage(`Error: ${err.response?.data?.error || 'Failed to add entry.'}`);
        }
    };

    const handleRemovePortfolioEntry = async (entryId) => {
        if (!window.confirm("Are you sure you want to remove this entry?")) return;

        try {
            const response = await axios.delete(`${API_BASE_URL}/api/profile/my-entries/${entryId}`);
            setPortfolioMessage(response.data.message);
            fetchProfileData(); // Refresh data
        } catch (err) {
            console.error("Error removing portfolio entry:", err);
            setPortfolioMessage(`Error: ${err.response?.data?.error || 'Failed to remove entry.'}`);
        }
    };

    // Helper to render star ratings
    const renderStars = (rating) => {
        return "★".repeat(rating) + "☆".repeat(5 - rating);
    };
    
    // Logic to group portfolio items by type
    const groupedPortfolio = myPortfolio.reduce((acc, entry) => {
        const type = entry.entry_type; // 'Skill', 'Achievement', 'Certification'
        if (!acc[type]) {
            acc[type] = [];
        }
        acc[type].push(entry);
        return acc;
    }, {}); // Creates an object like: { Skill: [...], Achievement: [...] }


    if (isLoading || !myInfo) { // Wait for myInfo as well
        return <div className="page-container"><p>Loading Profile...</p></div>;
    }
    
    if (error) {
        return <div className="page-container"><p className="message error">{error}</p></div>;
    }

    // --- Refactored JSX for View/Edit Modes ---
    return (
        <div className="page-container">
            <div className="page-header profile-page-header">
                {/* Show username or the edit form */}
                {!isEditMode ? (
                    <h1>{myInfo.username}</h1>
                ) : (
                    <form onSubmit={handleUpdateInfo} className="inline-edit-form">
                        <input
                            type="text"
                            value={editUsername}
                            onChange={(e) => setEditUsername(e.target.value)}
                        />
                        <button typeT="submit" className="btn-approve">Save</button>
                    </form>
                )}
                
                {infoMessage && <p className={`message ${infoMessage.startsWith('Error')? 'error' : 'success'}`}>{infoMessage}</p>}
                
                {/* The main "Settings" toggle button */}
                <button 
                    onClick={() => setIsEditMode(!isEditMode)} 
                    className="edit-profile-btn"
                >
                    {isEditMode ? 'Close Settings' : 'Edit Profile'}
                </button>
            </div>

            {/* General message bar for tutor subjects */}
            {message && (
                <p className={`message ${message.startsWith('Error') ? 'error' : 'success'}`}>
                    {message}
                </p>
            )}

            {/* --- ⭐ NEW: Show Edit Mode Forms --- */}
            {isEditMode && (
                <div className="edit-mode-container">
                    {/* Card 1: Edit My Info - This is now handled by the inline-edit-form above */}
                    
                    {/* Card 2: Become a Tutor */}
                    <div className="card">
                        <h2>Become a Tutor</h2>
                        <p>Add a subject you are proficient in to appear in search results.</p>
                        <form onSubmit={handleAddSubject} className="profile-form content-grid">
                            <select 
                                id="subject"
                                value={selectedSubjectId} 
                                onChange={(e) => setSelectedSubjectId(e.target.value)}
                            >
                                {allSubjects.map(subject => (
                                    <option key={subject.subject_id} value={subject.subject_id}>
                                        {subject.subject_name}
                                    </option>
                                ))}
                            </select>
                            <select 
                                id="proficiency"
                                value={proficiency} 
                                onChange={(e) => setProficiency(e.target.value)}
                            >
                                <option value="Intermediate">Intermediate</option>
                                <option value="Expert">Expert</option>
                            </select>
                            <button type="submit">Add Subject</button>
                        </form>
                    </div>

                    {/* Card 3: Add Portfolio Entry */}
                    <div className="card">
                        <h3>Add Portfolio Entry</h3>
                        {portfolioMessage && <p className={`message ${portfolioMessage.startsWith('Error')? 'error' : 'success'}`}>{portfolioMessage}</p>}
                        <form onSubmit={handleAddPortfolioEntry} className="profile-form">
                            <div className="content-grid">
                                <select id="entryType" value={entryType} onChange={(e) => setEntryType(e.target.value)}>
                                    <option value="Skill">Skill</option>
                                    <option value="Achievement">Achievement</option>
                                    <option value="Certification">Certification</option>
                                </select>
                                <input
                                    type="text"
                                    id="entryTitle"
                                    value={entryTitle}
                                    onChange={(e) => setEntryTitle(e.target.value)}
                                    placeholder={
                                        entryType === 'Skill' ? "e.g., Python" :
                                        entryType === 'Achievement' ? "e.g., Dean's List" :
                                        "e.g., AWS Cloud Practitioner"
                                    }
                                    required
                                />
                                <input
                                    type="text"
                                    id="entryDescription"
                                    value={entryDescription}
                                    onChange={(e) => setEntryDescription(e.target.value)}
                                    placeholder={
                                        entryType === 'Skill' ? "e.g., 3+ years experience" :
                                        entryType === 'Achievement' ? "e.g., Spring 2025" :
                                        "e.g., Amazon Web Services"
                                    }
                                />
                            </div>
                            <button type="submit" style={{width: 'auto', alignSelf: 'flex-start'}}>Add to Portfolio</button>
                        </form>
                    </div>
                    
                    {/* --- ⭐ NEW: Card 4: Manage Availability --- */}
                    <div className="card">
                        <AvailabilityManager currentUserId={currentUserId} />
                    </div>
                </div>
            )}


            {/* --- View Mode: Tutor Subjects --- */}
            <div className="card">
                <h2>Tutor Dashboard</h2>
                <h3>My Tutoring Subjects</h3>
                {mySubjects.length === 0 ? (
                    <p>You are not currently listed as a tutor for any subjects.</p>
                ) : (
                    <ul className="profile-subjects-list">
                        {mySubjects.map(sub => (
                            <li key={sub.user_subject_id} className="profile-subject-item">
                                <div className="profile-subject-info">
                                    <strong>{sub.subject_name}</strong>
                                    <span>Proficiency: {sub.proficiency_level}</span>
                                </div>
                                {isEditMode && (
                                    <button 
                                        onClick={() => handleRemoveSubject(sub.user_subject_id)}
                                        className="remove-btn"
                                    >
                                        Remove
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
            
            {/* --- View Mode: Portfolio Card --- */}
            <div className="card" style={{marginTop: '2rem'}}>
                <h2>My Portfolio</h2>
                {myPortfolio.length === 0 ? (
                    <p>You have no portfolio items yet. Add some in 'Edit Profile' mode!</p>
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
                                            {isEditMode && (
                                                <button 
                                                    className="remove-btn"
                                                    onClick={() => handleRemovePortfolioEntry(entry.entry_id)}
                                                >
                                                    Remove
                                                </button>
                                            )}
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
                                            {isEditMode && (
                                                <button 
                                                    className="remove-btn"
                                                    onClick={() => handleRemovePortfolioEntry(entry.entry_id)}
                                                >
                                                    Remove
                                                </button>
                                            )}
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
                                            {isEditMode && (
                                                <button 
                                                    className="remove-btn"
                                                    onClick={() => handleRemovePortfolioEntry(entry.entry_id)}
                                                >
                                                    Remove
                                                </button>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* --- View Mode: Feedback Card (Always View-Only) --- */}
            <div className="card" style={{marginTop: '2rem'}}>
                <h2>My Feedback as a Tutor</h2>
                {myFeedback.length === 0 ? (
                    <p>You have not received any feedback yet.</p>
                ) : (
                    <ul className="feedback-list">
                        {myFeedback.map(fb => (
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
    );
}

export default ProfilePage;