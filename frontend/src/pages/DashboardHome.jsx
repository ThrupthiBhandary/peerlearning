import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import '../styles/DashboardHome.css';

const API_BASE_URL = 'http://localhost:5000';

function DashboardHome() {
    const [user, setUser] = useState({ username: 'Learner', reputation_score: 0, id: null });
    const [greeting, setGreeting] = useState('Hello');
    
    // Session State
    const [nextSession, setNextSession] = useState(null);
    const [isLoadingSession, setIsLoadingSession] = useState(true);
    
    // Community Feed State
    const [communityPosts, setCommunityPosts] = useState([]);
    const [isLoadingPosts, setIsLoadingPosts] = useState(true);

    // ⭐ NEW: Stats State
    const [stats, setStats] = useState({
        sessionsCompleted: 0,
        quizzesTaken: 0,
    });

    // Random Quote State
    const [quote, setQuote] = useState({ text: '', author: '' });

    const quotes = [
        { text: "The beautiful thing about learning is that no one can take it away from you.", author: "B.B. King" },
        { text: "Live as if you were to die tomorrow. Learn as if you were to live forever.", author: "Mahatma Gandhi" },
        { text: "The expert in anything was once a beginner.", author: "Helen Hayes" },
        { text: "Talk is cheap. Show me the code.", author: "Linus Torvalds" },
        { text: "First, solve the problem. Then, write the code.", author: "John Johnson" },
        { text: "It always seems impossible until it's done.", author: "Nelson Mandela" },
        { text: "Energy and persistence conquer all things.", author: "Benjamin Franklin" },
        { text: "Alone we can do so little; together we can do so much.", author: "Helen Keller" }
    ];

    useEffect(() => {
        // 1. Get User Info
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            const parsedUser = JSON.parse(storedUser);
            setUser(parsedUser);
            if (parsedUser.id) {
                // existing
                fetchNextSession(parsedUser.id);
                // ⭐ NEW: fetch extra info + stats from backend
                fetchUserInfo(parsedUser.id);
                fetchUserStats(parsedUser.id);
            }
        }

        // 2. Set Greeting
        const hour = new Date().getHours();
        if (hour < 12) setGreeting('Good Morning');
        else if (hour < 18) setGreeting('Good Afternoon');
        else setGreeting('Good Evening');

        // 3. Pick a Random Quote
        setQuote(quotes[Math.floor(Math.random() * quotes.length)]);
        
        // 4. Fetch Community Posts
        fetchCommunityPosts();
    }, []);

    // ⭐ NEW: Fetch detailed user info (includes reputation_score, is_tutor, etc.)
    const fetchUserInfo = async (userId) => {
        try {
            // NOTE: if your server uses /api/user (singular), change 'users' -> 'user'
            const res = await axios.get(`${API_BASE_URL}/api/users/${userId}/info`);
            const data = res.data; 
            // { user_id, username, user_type, reputation_score, is_tutor, created_at }

            setUser(prev => ({
                ...prev,
                ...data,
                id: data.user_id || prev.id,
                username: data.username || prev.username,
            }));
        } catch (error) {
            console.error("Error fetching user info:", error);
        }
    };

    // ⭐ NEW: Fetch user stats (sessions_completed, quizzes_taken)
    const fetchUserStats = async (userId) => {
        try {
            // NOTE: if your server uses /api/user (singular), change 'users' -> 'user'
            const res = await axios.get(`${API_BASE_URL}/api/users/${userId}/stats`);
            setStats({
                sessionsCompleted: res.data.sessions_completed || 0,
                quizzesTaken: res.data.quizzes_taken || 0,
            });
        } catch (error) {
            console.error("Error fetching user stats:", error);
        }
    };

    const fetchNextSession = async (userId) => {
        setIsLoadingSession(true);
        try {
            const response = await axios.get(`${API_BASE_URL}/api/sessions/${userId}`);
            const sessions = response.data;
            
            const now = new Date();
            const upcomingSessions = sessions.filter(session => {
                const sessionDate = new Date(session.session_date);
                return session.status === 'Scheduled' && sessionDate > now;
            });

            upcomingSessions.sort((a, b) => new Date(a.session_date) - new Date(b.session_date));

            if (upcomingSessions.length > 0) {
                setNextSession(upcomingSessions[0]);
            } else {
                setNextSession(null);
            }
        } catch (err) {
            console.error("Error fetching next session:", err);
        } finally {
            setIsLoadingSession(false);
        }
    };

    // Fetch real collaboration posts
    const fetchCommunityPosts = async () => {
        setIsLoadingPosts(true);
        try {
            const response = await axios.get(`${API_BASE_URL}/api/collaborate/posts`);
            // Keep only 2 posts to match old card height/size
            setCommunityPosts(response.data.slice(0, 2));
        } catch (err) {
            console.error("Error fetching community posts:", err);
        } finally {
            setIsLoadingPosts(false);
        }
    };

    const formatDate = (dateString) => {
        const options = { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
        return new Date(dateString).toLocaleDateString('en-US', options);
    };

    // Helper to get tag class based on post type
    const getTagClass = (type) => {
        const typeLower = type.toLowerCase();
        if (typeLower.includes('hackathon')) return 'tag hackathon';
        if (typeLower.includes('help')) return 'tag help';
        return 'tag project'; // Default style
    };

    return (
        <div className="dashboard-container page-container">
            
            {/* --- 1. HEADER & GREETING --- */}
            <div className="dashboard-header">
                <h1>{greeting}, {user.username}! 👋</h1>
                <p>Ready to level up your skills today?</p>
            </div>

            {/* --- 2. VIDEO BANNER (UPDATED) --- */}
            <div className="banner-section">
                {/* Replaced img with video. Uses the same 'hero-image' class for styling. */}
                <video 
                    className="hero-image" 
                    autoPlay 
                    loop 
                    muted 
                    playsInline
                >
                    {/* Make sure 'banner1.mp4' is in your public folder */}
                    <source src="/banner1.mp4" type="video/mp4" />
                    Your browser does not support the video tag.
                </video>
                
                <div className="banner-quote-overlay">
                    <p className="quote-text">"{quote.text}"</p>
                    <span className="quote-author">— {quote.author}</span>
                </div>
            </div>

            {/* --- 3. QUICK ACTIONS --- */}
            <div className="quick-actions-row">
                <Link to="/search" className="quick-action-card blue">
                    <span className="icon">🔍</span>
                    <div className="action-text">
                        <h3>Find a Tutor</h3>
                        <p>Book a session now</p>
                    </div>
                </Link>

                <Link to="/quizzes" className="quick-action-card pink">
                    <span className="icon">📝</span>
                    <div className="action-text">
                        <h3>Take a Quiz</h3>
                        <p>Test your knowledge</p>
                    </div>
                </Link>

                <Link to="/collaborate" className="quick-action-card purple">
                    <span className="icon">🤝</span>
                    <div className="action-text">
                        <h3>Post Request</h3>
                        <p>Find a study partner</p>
                    </div>
                </Link>
            </div>

            {/* --- 4. MAIN CONTENT GRID --- */}
            <div className="dashboard-grid-layout">
                
                {/* Left Column: Upcoming Session */}
                <div className="grid-column-left">
                    <div className="dashboard-card upcoming-card">
                        <div className="card-header">
                            <h3>📅 Next Up</h3>
                            <Link to="/sessions" className="see-all-link">See All</Link>
                        </div>
                        
                        {isLoadingSession ? (
                            <div className="next-session-placeholder">
                                <p>Loading schedule...</p>
                            </div>
                        ) : nextSession ? (
                            <div className="next-session-placeholder">
                                <div className="time-badge">{formatDate(nextSession.session_date)}</div>
                                <h4>{nextSession.topic_covered}</h4>
                                <p>with {user.id === nextSession.learner_id ? 'Tutor' : 'Learner'} <strong>
                                    {user.id === nextSession.learner_id ? nextSession.tutor_name : nextSession.learner_name}
                                </strong></p>
                                <p style={{fontSize: '0.9rem', color: '#aaa', marginTop: '0.2rem'}}>Subject: {nextSession.subject_name}</p>
                                
                                <Link to="/sessions">
                                    <button className="dashboard-chat-btn">Go to Session & Chat</button>
                                </Link>
                            </div>
                        ) : (
                            <div className="next-session-placeholder">
                                <p>No upcoming sessions scheduled.</p>
                                <Link to="/search" style={{color: 'var(--accent-blue)', textDecoration: 'underline'}}>Book a session now</Link>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Column: Stats & Community */}
                <div className="grid-column-right">
                    
                    {/* Stats Overview */}
                    <div className="dashboard-card stats-overview">
                        <h3>📊 My Stats</h3>
                        <div className="stats-mini-grid">
                            <div className="mini-stat">
                                <span className="num">{user.reputation_score ?? 0}</span>
                                <span className="label">Reputation</span>
                            </div>
                            <div className="mini-stat">
                                <span className="num">{stats.sessionsCompleted}</span>
                                <span className="label">Sessions</span>
                            </div>
                            {/* If you later want a third stat:
                            <div className="mini-stat">
                                <span className="num">{stats.quizzesTaken}</span>
                                <span className="label">Quizzes Taken</span>
                            </div>
                            */}
                        </div>
                    </div>

                    {/* Community Feed */}
                    <div className="dashboard-card collab-feed">
                        <h3>🔥 Community Activity</h3>
                        {isLoadingPosts ? (
                            <p>Loading feed...</p>
                        ) : communityPosts.length === 0 ? (
                            <p style={{color: '#888', fontStyle: 'italic'}}>No active posts yet.</p>
                        ) : (
                            <ul className="activity-list">
                                {communityPosts.map(post => (
                                    <li key={post.post_id}>
                                        <div style={{display: 'flex', alignItems: 'center', marginBottom: '4px'}}>
                                            <span className={getTagClass(post.post_type)}>{post.post_type}</span>
                                            <span style={{fontSize: '0.8rem', color: '#888', marginLeft: 'auto'}}>
                                                {new Date(post.created_at).toLocaleDateString()}
                                            </span>
                                        </div>
                                        <p style={{margin: 0, fontWeight: '500'}}>{post.title}</p>
                                        <p style={{fontSize: '0.85rem', color: '#aaa', margin: '2px 0 0 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>
                                            {post.description}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <Link to="/collaborate" className="view-more-btn">View Board</Link>
                    </div>

                </div>
            </div>

        </div>
    );
}

export default DashboardHome;
