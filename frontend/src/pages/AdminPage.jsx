import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const API_BASE_URL = 'http://localhost:5000';

function AdminPage({ currentUser }) {
    const [pendingResources, setPendingResources] = useState([]);
    const [isLoading, setIsLoading] = useState(true); // This now only tracks resources
    const [error, setError] = useState(null);
    const [message, setMessage] = useState('');

    useEffect(() => {
        fetchPendingResources();
    }, []);

    const fetchPendingResources = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await axios.get(`${API_BASE_URL}/api/admin/resources/pending`);
            setPendingResources(response.data);
        } catch (err) {
            console.error("Error fetching pending resources:", err);
            setError("Could not load resources. Are you an Admin?");
        } finally {
            setIsLoading(false);
        }
    };

    const handleApprove = async (resourceId) => {
        setMessage('');
        try {
            const response = await axios.put(`${API_BASE_URL}/api/admin/resources/approve/${resourceId}`);
            setMessage(response.data.message);
            // Refresh the list by removing the approved item
            setPendingResources(prev => prev.filter(res => res.resource_id !== resourceId));
        } catch (err) {
            setMessage(`Error: ${err.response?.data?.error || 'Failed to approve.'}`);
        }
    };

    const handleReject = async (resourceId) => {
        if (!window.confirm("Are you sure you want to permanently delete this submission?")) return;
        
        setMessage('');
        try {
            const response = await axios.delete(`${API_BASE_URL}/api/admin/resources/reject/${resourceId}`);
            setMessage(response.data.message);
            // Refresh the list by removing the rejected item
            setPendingResources(prev => prev.filter(res => res.resource_id !== resourceId));
        } catch (err) {
            setMessage(`Error: ${err.response?.data?.error || 'Failed to reject.'}`);
        }
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <h1>Admin Panel</h1>
                <p>Welcome, {currentUser.username}. Manage platform content here.</p>
            </div>

            {message && (
                <p className={`message ${message.startsWith('Error') ? 'error' : 'success'}`}>
                    {message}
                </p>
            )}

            {/* ⭐ MODIFICATION: Use a grid for all admin tools */}
            <div className="content-grid">
                {/* Card 1: Pending Resources */}
                <div className="card">
                    <h2>Pending Resource Approvals</h2>
                    {isLoading ? (<p>Loading pending resources...</p>) :
                     error ? (<p className="message error">{error}</p>) :
                     pendingResources.length === 0 ? (
                        <p>No resources are currently awaiting approval. Good job!</p>
                    ) : (
                        <ul className="admin-list">
                            {pendingResources.map(res => (
                                <li key={res.resource_id} className="admin-list-item">
                                    <div className="admin-item-info">
                                        <a href={res.url_link} target="_blank" rel="noopener noreferrer" className="resource-title">
                                            {res.title}
                                        </a>
                                        <span className="resource-subject">{res.subject_name}</span>
                                        <span className="admin-item-details">
                                            Type: {res.file_type} | By: {res.uploader_name}
                                        </span>
                                    </div>
                                    <div className="item-actions">
                                        <button 
                                            style={{ backgroundColor: 'var(--accent-green)'}}
                                            onClick={() => handleApprove(res.resource_id)}
                                        >
                                            Approve
                                        </button>
                                        <button 
                                            style={{ backgroundColor: 'var(--accent-red)'}}
                                            onClick={() => handleReject(res.resource_id)}
                                        >
                                            Reject
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
                
                {/* Card 2: Link to Quiz Management */}
                <div className="card admin-link-card">
                    <h2>Quiz Management</h2>
                    <p>Create new quizzes and add questions for students to take.</p>
                    <Link to="/admin/quizzes" className="admin-link-button">
                        Manage Quizzes
                    </Link>
                </div>

                {/* ⭐ NEW: Card 3: Link to Post Management */}
                <div className="card admin-link-card">
                    <h2>Post Moderation</h2>
                    <p>View, manage, and delete any post from the Collaboration Hub.</p>
                    <Link to="/admin/posts" className="admin-link-button" style={{backgroundColor: 'var(--accent-orange)'}}>
                        Manage All Posts
                    </Link>
                </div>
            </div>

        </div>
    );
}

export default AdminPage;