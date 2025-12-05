import React, { useState, useEffect } from 'react';
import axios from 'axios';
// We don't need useNavigate for this step anymore
// import { useNavigate } from 'react-router-dom'; 
import '../styles/Collaborate.css'; // Make sure to import the CSS

const API_BASE_URL = 'http://localhost:5000';

function CollaboratePage({ currentUser }) {
    const [posts, setPosts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState('');

    // Form state
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [postType, setPostType] = useState('Project');

    // --- ⭐ NEW: State for the "Apply" feature ---
    const [applicationMessage, setApplicationMessage] = useState('');
    const [selectedPost, setSelectedPost] = useState(null); // Tracks which post modal is open for
    const [myApplications, setMyApplications] = useState({}); // Stores status, e.g., { 12: 'Pending' }
    
    // const navigate = useNavigate(); // We will use this in Phase 3 (Chat)

    useEffect(() => {
        fetchData(); // <-- Function is defined as fetchData
    }, [currentUser.id]); // Re-fetch if user changes

    const fetchData = async () => {
        setIsLoading(true);
        setError(null);
        try {
            // Fetch both posts and the user's application statuses
            const [postsRes, appsRes] = await Promise.all([
                axios.get(`${API_BASE_URL}/api/collaborate/posts`),
                axios.get(`${API_BASE_URL}/api/collaborate/my-applications/${currentUser.id}`)
            ]);
            
            setPosts(postsRes.data);
            setMyApplications(appsRes.data); // e.g., { 12: 'Pending', 15: 'Accepted' }

        } catch (err) {
            console.error("Error fetching data:", err);
            setError("Could not load posts. Please try again later.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleCreatePost = async (e) => {
        e.preventDefault();
        setMessage('');
        
        try {
            const payload = {
                user_id: currentUser.id,
                post_type: postType,
                title,
                description
            };
            const response = await axios.post(`${API_BASE_URL}/api/collaborate/posts`, payload);
            setMessage(response.data.message);
            setTitle('');
            setDescription('');
            
            // ⭐ FIX: Call the correct function name
            fetchData(); 

        } catch (err) {
            console.error("Error creating post:", err.response?.data || err);
            setMessage(`Error: ${err.response?.data?.error || 'Failed to create post.'}`);
        }
    };

    const handleClosePost = async (postId) => {
        if (!window.confirm("Are you sure you want to close this post? This will remove it from the list.")) return;

        try {
            const payload = { userId: currentUser.id }; 
            await axios.put(`${API_BASE_URL}/api/collaborate/posts/${postId}/close`, payload);
            
            // ⭐ FIX: Call the correct function name
            fetchData(); 

        } catch (err) {
            console.error("Error closing post:", err.response?.data || err);
            setMessage(`Error: ${err.response?.data?.error || 'Failed to close post.'}`);
        }
    };
    
    // --- ⭐ NEW: Handlers for the "Apply" Modal ---

    // 1. Open the modal
    const handleOpenApplyModal = (post) => {
        setSelectedPost(post);
        setApplicationMessage(''); // Clear any old message
    };

    // 2. Close the modal
    const handleCloseModal = () => {
        setSelectedPost(null);
    };

    // 3. Submit the application
    const handleApplySubmit = async (e) => {
        e.preventDefault();
        if (!applicationMessage.trim()) {
            setMessage('Please include a brief message with your application.');
            return;
        }

        try {
            const payload = {
                user_id: currentUser.id,
                application_message: applicationMessage
            };
            await axios.post(`${API_BASE_URL}/api/collaborate/posts/${selectedPost.post_id}/apply`, payload);
            
            setMessage('Application submitted successfully!');
            handleCloseModal();
            
            // ⭐ FIX: Call the correct function name
            fetchData(); // Refresh data to show "Pending" status

        } catch (err) {
            console.error("Error submitting application:", err.response?.data || err);
            setMessage(`Error: ${err.response?.data?.error || 'Failed to apply.'}`);
        }
    };

    // --- ⭐ NEW: Render the correct button based on status ---
    const renderApplyButton = (post) => {
        // Check if this is the user's own post
        if (currentUser.id === post.user_id) {
            return <span className="post-contact">This is your post.</span>;
        }

        // Check if the user has already applied
        const myAppStatus = myApplications[post.post_id];

        if (myAppStatus === 'Pending') {
            return <button className="apply-btn pending" disabled>Applied (Pending)</button>;
        }

        if (myAppStatus === 'Accepted') {
            return <button className="chat-btn">Chat with Author</button>; // Phase 3
        }
        
        if (myAppStatus === 'Rejected') {
            return <button className="apply-btn rejected" disabled>Application Rejected</button>;
        }

        // If no application, show the "Apply" button
        return (
            <button 
                className="apply-btn"
                onClick={() => handleOpenApplyModal(post)}
            >
                Apply to Join
            </button>
        );
    };


    return (
        <div className="page-container">
            <div className="page-header">
                <h1>Collaboration Hub</h1>
                <p>Find project partners, ask for guidance, or join a hackathon team.</p>
            </div>

            {message && (
                <p className={`message ${message.startsWith('Error') ? 'error' : 'success'}`}>
                    {message}
                </p>
            )}

            <div className="content-grid">
                {/* Column 1: Create a Post */}
                <div className="card">
                    <h2>Create a New Post</h2>
                    <form onSubmit={handleCreatePost} className="collab-form">
                        <label htmlFor="title">Title</label>
                        <input
                            type="text"
                            id="title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g., 'Need 2 for Hackathon'"
                            required
                        />
                        
                        <label htmlFor="postType">Post Type</label>
                        <select
                            id="postType"
                            value={postType}
                            onChange={(e) => setPostType(e.target.value)}
                        >
                            <option value="Project">Project</option>
                            <option value="Hackathon">Hackathon</option>
                            <option value="Help Wanted">Help Wanted</option>
                            <option value="Guidance">Guidance</option>
                        </select>

                        <label htmlFor="description">Description</label>
                        <textarea
                            id="description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Describe your project, what you're looking for, or what you need help with."
                            rows="4"
                            required
                        />
                        
                        <button type="submit">Create Post</button>
                    </form>
                </div>

                {/* Column 2: Live Post Feed */}
                <div className="card">
                    <h2>Live Feed</h2>
                    {isLoading ? (<p>Loading posts...</p>) :
                     error ? (<p className="message error">{error}</p>) :
                     posts.length === 0 ? (
                        <p>No active posts found. Be the first to create one!</p>
                    ) : (
                        <ul className="collab-post-list">
                            {posts.map(post => (
                                <li key={post.post_id} className="collab-post-item">
                                    <div className="post-header">
                                        <span className={`post-type post-type-${post.post_type.toLowerCase().replace(' ', '-')}`}>{post.post_type}</span>
                                        <span className="post-author">By: {post.author_name}</span>
                                    </div>
                                    <h3 className="post-title">{post.title}</h3>
                                    <p className="post-description">{post.description}</p>
                                    <div className="post-footer">
                                        
                                        {/* ⭐ MODIFICATION: Replaced Chat with new Apply button logic */}
                                        {renderApplyButton(post)}
                                        
                                        {/* Show 'Close' button only if the logged-in user is the author OR an admin */}
                                        {(currentUser.id === post.user_id || currentUser.type === 'Admin') && (
                                            <button 
                                                className="remove-btn" 
                                                onClick={() => handleClosePost(post.post_id)}
                                            >
                                                Close Post
                                            </button>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>

            {/* --- ⭐ NEW: The Apply Modal --- */}
            {selectedPost && (
                <div className="modal-backdrop" onClick={handleCloseModal}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <h2>Apply to: {selectedPost.title}</h2>
                        <p>Send a brief message to the author ({selectedPost.author_name}) with your application.</p>
                        
                        <form onSubmit={handleApplySubmit}>
                            <label htmlFor="application_message">Your Message</label>
                            <textarea
                                id="application_message"
                                rows="5"
                                value={applicationMessage}
                                onChange={(e) => setApplicationMessage(e.target.value)}
                                placeholder="e.g., 'Hi! I'm an expert in SQL and would love to join your project...'"
                                required
                            />
                            <div className="modal-actions">
                                <button type="button" className="btn-secondary" onClick={handleCloseModal}>
                                    Cancel
                                </button>
                                <button type="submit" className="apply-btn">
                                    Submit Application
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}

export default CollaboratePage;