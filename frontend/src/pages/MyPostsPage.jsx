import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import '../styles/Collaborate.css'; // Use the same CSS file

const API_BASE_URL = 'http://localhost:5000';

function MyPostsPage({ currentUserId }) {
    const [myPosts, setMyPosts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (currentUserId) {
            fetchMyPosts();
        } else {
            setIsLoading(false);
        }
    }, [currentUserId]);

    const fetchMyPosts = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await axios.get(`${API_BASE_URL}/api/collaborate/my-posts/${currentUserId}`);
            setMyPosts(response.data);
        } catch (err) {
            console.error("Error fetching my posts:", err);
            setError("Could not load your posts.");
        } finally {
            setIsLoading(false);
        }
    };

    const getStatusClass = (status) => {
        if (status === 'Closed') return 'status-closed';
        return 'status-active';
    };

    if (isLoading) {
        return <div className="page-container"><p>Loading your posts...</p></div>;
    }
    
    if (error) {
        return <div className="page-container"><p className="message error">{error}</p></div>;
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <h1>My Collaboration Posts</h1>
                <p>Manage your posts and review applicants.</p>
            </div>

            <div className="card">
                <h2>My Posts</h2>
                {myPosts.length === 0 ? (
                    <p>You have not created any collaboration posts yet.</p>
                ) : (
                    <ul className="my-posts-list">
                        {myPosts.map(post => (
                            <li key={post.post_id} className="my-post-item">
                                <div className="my-post-info">
                                    <h3>{post.title}</h3>
                                    <span className={`post-status ${getStatusClass(post.status)}`}>
                                        {post.status}
                                    </span>
                                </div>
                                <div className="my-post-stats">
                                    <strong>{post.pending_applicants}</strong>
                                    <span>Pending Applicant(s)</span>
                                </div>
                                <div className="item-actions">
                                    <Link to={`/my-posts/${post.post_id}/manage`}>
                                        <button className="apply-btn">Manage Applicants</button>
                                    </Link>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}

export default MyPostsPage;