import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000';

function ResourcesPage({ currentUserId }) {
    const [resources, setResources] = useState([]);
    const [allSubjects, setAllSubjects] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState('');

    // Form state
    const [title, setTitle] = useState('');
    const [urlLink, setUrlLink] = useState('');
    const [fileType, setFileType] = useState('Link');
    const [selectedSubjectId, setSelectedSubjectId] = useState('');

    // --- ⭐ NEW: State for adding a new subject ---
    const [showNewSubjectForm, setShowNewSubjectForm] = useState(false);
    const [newSubjectName, setNewSubjectName] = useState('');
    // ----------------------------------------------

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        // We only need to set loading on the initial full-page load
        // setIsLoading(true); 
        setError(null);
        try {
            // Fetch both resources and subjects at the same time
            const [resourcesRes, subjectsRes] = await Promise.all([
                axios.get(`${API_BASE_URL}/api/resources`),
                axios.get(`${API_BASE_URL}/api/profile/subjects`) // Use existing profile endpoint
            ]);
            
            setResources(resourcesRes.data);
            setAllSubjects(subjectsRes.data);
            
            // Set a default for the dropdown
            if (subjectsRes.data.length > 0 && !selectedSubjectId) {
                setSelectedSubjectId(subjectsRes.data[0].subject_id);
            }
        } catch (err) {
            console.error("Error fetching data:", err);
            setError("Could not load resources. Please try again later.");
        } finally {
            setIsLoading(false);
        }
    };

    // --- ⭐ NEW: Handler for adding a new subject ---
    const handleAddNewSubject = async () => {
        if (!newSubjectName.trim()) {
            setMessage('Error: New subject name cannot be empty.');
            return;
        }
        
        try {
            const response = await axios.post(`${API_BASE_URL}/api/profile/subjects`, {
                subject_name: newSubjectName
            });
            
            // Success!
            const newSubject = response.data; // e.g., { subject_id: 5, subject_name: 'Python' }
            setMessage(`Subject "${newSubject.subject_name}" added successfully!`);
            
            // Add new subject to our state and auto-select it
            setAllSubjects(prevSubjects => [...prevSubjects, newSubject]);
            setSelectedSubjectId(newSubject.subject_id);
            
            // Clear the input and hide the form
            setNewSubjectName('');
            setShowNewSubjectForm(false);
            
        } catch (err) {
            console.error("Error adding new subject:", err.response?.data || err);
            setMessage(`Error: ${err.response?.data?.error || 'Failed to add subject.'}`);
        }
    };
    // -------------------------------------------------

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage('');
        
        try {
            const payload = {
                subject_id: selectedSubjectId,
                uploaded_by_user_id: currentUserId,
                title,
                url_link: urlLink,
                file_type: fileType
            };

            const response = await axios.post(`${API_BASE_URL}/api/resources`, payload);
            setMessage(response.data.message);
            
            // Clear form
            setTitle('');
            setUrlLink('');
            
            // If it was auto-approved, refresh the resource list
            if (response.data.message.includes('auto-approved')) {
                // We only need to re-fetch resources, not subjects
                const resourcesRes = await axios.get(`${API_BASE_URL}/api/resources`);
                setResources(resourcesRes.data);
            }

        } catch (err) {
            console.error("Error submitting resource:", err.response?.data || err);
            setMessage(`Error: ${err.response?.data?.error || 'Failed to submit resource.'}`);
        }
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <h1>Learning Resources</h1>
                <p>A community-driven library of helpful links, notes, and videos.</p>
            </div>

            {message && (
                <p className={`message ${message.startsWith('Error') ? 'error' : 'success'}`}>
                    {message}
                </p>
            )}

            <div className="content-grid">
                {/* Column 1: Submit a new resource */}
                <div className="card">
                    <h2>Share a Resource</h2>
                    <form onSubmit={handleSubmit} className="resource-form">
                        <label htmlFor="title">Title</label>
                        <input
                            type="text"
                            id="title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g., 'Awesome SQL Joins Tutorial'"
                            required
                        />
                        
                        <label htmlFor="urlLink">URL / Link</label>
                        <input
                            type="text"
                            id="urlLink"
                            value={urlLink}
                            onChange={(e) => setUrlLink(e.target.value)}
                            placeholder="https://www.youtube.com/..."
                            required
                        />

                        <label htmlFor="subject">Subject</label>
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
                        
                        {/* --- ⭐ NEW: "Add New Subject" Toggle --- */}
                        {!showNewSubjectForm ? (
                            <button 
                                type="button" 
                                className="toggle-auth-btn" 
                                onClick={() => setShowNewSubjectForm(true)}
                            >
                                + Add a new subject
                            </button>
                        ) : (
                            <div className="inline-add-form">
                                <input
                                    type="text"
                                    placeholder="New subject name (e.g., Python)"
                                    value={newSubjectName}
                                    onChange={(e) => setNewSubjectName(e.target.value)}
                                />
                                <button type="button" onClick={handleAddNewSubject}>Save</button>
                                <button 
                                    type="button" 
                                    className="remove-btn" 
                                    onClick={() => setShowNewSubjectForm(false)}
                                >
                                    Cancel
                                </button>
                            </div>
                        )}
                        {/* ------------------------------------------- */}


                        <label htmlFor="fileType" style={{marginTop: '1rem'}}>Resource Type</label>
                        <select
                            id="fileType"
                            value={fileType}
                            onChange={(e) => setFileType(e.target.value)}
                        >
                            <option value="Link">Link</option>
                            <option value="Video">Video</option>
                            <option value="PDF">PDF</option>
                            <option value="Note">Note</option>
                        </select>
                        
                        <button type="submit" style={{marginTop: '1rem'}}>Submit Resource for Review</button>
                    </form>
                </div>

                {/* Column 2: View existing resources */}
                <div className="card">
                    <h2>Verified Resources</h2>
                    {isLoading ? (<p>Loading resources...</p>) :
                     error ? (<p className="message error">{error}</p>) :
                     resources.length === 0 ? (
                        <p>No verified resources found. Be the first to share one!</p>
                    ) : (
                        <ul className="resource-list">
                            {resources.map(res => (
                                <li key={res.resource_id} className="resource-item">
                                    <div className="resource-info">
                                        <a href={res.url_link} target="_blank" rel="noopener noreferrer" className="resource-title">
                                            {res.title}
                                        </a>
                                        <span className="resource-subject">{res.subject_name}</span>
                                    </div>
                                    <div className="resource-details">
                                        <span className="resource-type">{res.file_type}</span>
                                        <span className="resource-uploader">Shared by {res.uploader_name}</span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
}

export default ResourcesPage;