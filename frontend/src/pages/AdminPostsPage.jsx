import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/Collaborate.css'; // We can reuse the same CSS

const API_BASE_URL = 'http://localhost:5000';

function AdminPostsPage({ currentUser }) {
    const [allPosts, setAllPosts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState('');

    useEffect(() => {
        fetchAllPosts();
    }, []);

    const fetchAllPosts = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await axios.get(`${API_BASE_URL}/api/admin/posts/all`);
            setAllPosts(response.data);
        } catch (err) {
            console.error("Error fetching all posts:", err);
            setError("Could not load posts.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleDeletePost = async (postId) => {
        if (!window.confirm("Are you sure you want to PERMANENTLY DELETE this post? This cannot be undone.")) return;

        try {
            await axios.delete(`${API_BASE_URL}/api/admin/posts/${postId}`);
            setMessage('Post successfully deleted.');
            // Refresh list
            fetchAllPosts();
        } catch (err) {
            console.error("Error deleting post:", err.response?.data || err);
            setMessage(`Error: ${err.response?.data?.error || 'Failed to delete post.'}`);
        }
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <h1>Admin: Post Moderation</h1>
                <p>View and manage all posts from all users on the platform.</p>
            </div>

            {message && (
                <p className={`message ${message.startsWith('Error') ? 'error' : 'success'}`}>
                    {message}
                </p>
            )}

            <div className="card">
                <h2>All Posts ({allPosts.length})</h2>
                {isLoading ? (<p>Loading all posts...</p>) :
                 error ? (<p className="message error">{error}</p>) :
                 allPosts.length === 0 ? (
                    <p>No posts found on the platform.</p>
                ) : (
                    <ul className="collab-post-list">
                        {allPosts.map(post => (
                            <li key={post.post_id} className="collab-post-item">
                                <div className="post-header">
                                    <span className={`post-type post-type-${post.post_type.toLowerCase().replace(' ', '-')}`}>{post.post_type}</span>
                                    <span className="post-author">By: {post.author_name}</span>
                                </div>
                                <h3 className="post-title">{post.title}</h3>
                                <p className="post-description">{post.description}</p>
                                <div className="post-footer">
                                    <span className={`post-status ${post.status === 'Active' ? 'status-active' : 'status-closed'}`}>
                                        Status: {post.status}
                                    </span>
                                    <button 
                                        className="remove-btn" 
                                        onClick={() => handleDeletePost(post.post_id)}
                                    >
                                        Delete Post
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}

export default AdminPostsPage;