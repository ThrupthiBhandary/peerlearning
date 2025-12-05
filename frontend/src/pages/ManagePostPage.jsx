import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, Link } from 'react-router-dom';
import '../styles/Collaborate.css'; // Use the same CSS file

const API_BASE_URL = 'http://localhost:5000';

function ManagePostPage({ currentUser }) {
    const { postId } = useParams(); // Get the post ID from the URL
    const [applicants, setApplicants] = useState([]);
    const [postTitle, setPostTitle] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState('');

    useEffect(() => {
        // Renamed function to avoid confusion with the one in CollaboratePage
        fetchApplicantData(); 
    }, [postId]);

    const fetchApplicantData = async () => {
        setIsLoading(true);
        setError(null);
        try {
            // We can fetch the post details and applicants in parallel
            const [applicantsRes, postsRes] = await Promise.all([
                axios.get(`${API_BASE_URL}/api/collaborate/posts/${postId}/applicants`),
                axios.get(`${API_BASE_URL}/api/collaborate/posts`) // Fetch all posts to find title
            ]);

            setApplicants(applicantsRes.data);
            
            // Find the title of this post
            const currentPost = postsRes.data.find(p => p.post_id === parseInt(postId));
            if (currentPost) {
                setPostTitle(currentPost.title);
            }

        } catch (err) {
            console.error("Error fetching applicants:", err);
            setError("Could not load applicants for this post.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleUpdateStatus = async (applicantId, newStatus) => {
        setMessage('');
        try {
            const payload = { newStatus: newStatus };
            // Call the new backend endpoint to update the status
            await axios.put(`${API_BASE_URL}/api/collaborate/applicants/${applicantId}`, payload);
            
            setMessage(`Applicant ${newStatus.toLowerCase()} successfully.`);

            // Update the UI instantly
            setApplicants(prevApplicants =>
                prevApplicants.map(app =>
                    app.applicant_id === applicantId ? { ...app, status: newStatus } : app
                )
            );
        } catch (err) {
            console.error("Error updating status:", err);
            setMessage(`Error: ${err.response?.data?.error || 'Failed to update status.'}`);
        }
    };

    if (isLoading) {
        return <div className="page-container"><p>Loading applicants...</p></div>;
    }
    
    if (error) {
        return <div className="page-container"><p className="message error">{error}</p></div>;
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <h1>Manage Applicants</h1>
                <p>Review applications for your post: <strong>{postTitle}</strong></p>
            </div>

            {message && (
                <p className={`message ${message.startsWith('Error') ? 'error' : 'success'}`}>
                    {message}
                </p>
            )}

            <div className="card">
                <h2>Applications</h2>
                <ul className="applicant-list">
                    {applicants.length > 0 ? applicants.map(app => (
                        <li key={app.applicant_id} className="applicant-item">
                            <div className="applicant-info">
                                <h3>
                                    {/* This is where you "check their profile" - a link to a future public profile page */}
                                    <Link to={`/user/${app.user_id}`} title="View public profile (feature coming soon!)">
                                        {app.username}
                                    </Link>
                                </h3>
                                <p className="applicant-message">"{app.application_message}"</p>
                                <span className="applicant-date">Applied: {new Date(app.applied_at).toLocaleDateString()}</span>
                            </div>
                            <div className="item-actions applicant-actions">
                                {app.status === 'Pending' ? (
                                    <>
                                        <button 
                                            className="btn-approve"
                                            onClick={() => handleUpdateStatus(app.applicant_id, 'Accepted')}
                                        >
                                            Accept
                                        </button>
                                        <button 
                                            className="btn-reject"
                                            onClick={() => handleUpdateStatus(app.applicant_id, 'Rejected')}
                                        >
                                            Reject
                                        </button>
                                    </>
                                ) : (
                                    <span className={`post-status ${app.status === 'Accepted' ? 'status-active' : 'status-closed'}`}>
                                        {app.status}
                                    </span>
                                )}
                            </div>
                        </li>
                    )) : (
                        <p>No one has applied to this post yet.</p>
                    )}
                </ul>
            </div>
        </div>
    );
}

export default ManagePostPage;