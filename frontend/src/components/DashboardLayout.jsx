import React from 'react';
// Import 'NavLink' for active styling, 'Outlet' for child pages, and 'useNavigate'
import { NavLink, Outlet, useNavigate } from 'react-router-dom';

// We'll pass in the user's data and the logout function from App.js
function DashboardLayout({ currentUser, handleLogout }) {
    const navigate = useNavigate();

    const onLogout = () => {
        handleLogout();
        navigate('/'); // Redirect to login page after logout
    };

    return (
        <div className="dashboard-layout">
            {/* Sidebar Navigation */}
            <nav className="dashboard-nav">
                {/* This div groups the header and links, allowing the footer to be pushed down */}
                <div>
                    <div className="nav-header">
                        <h2>Peer-Learning 🎓</h2>
                        <span>Welcome, {currentUser.username}!</span>
                    </div>
                    <ul>
                        <li>
                            {/* Use NavLink to get 'active' class from App.css.
                              'end' prop ensures this link is only active on the exact path.
                            */}
                            <NavLink to="/dashboard" end className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
                                🏠 Dashboard Home
                            </NavLink>
                        </li>
                        <li>
                            <NavLink to="/search" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
                                🔍 Find a Tutor
                            </NavLink>
                        </li>
                        <li>
                            <NavLink to="/sessions" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
                                🗓️ My Sessions
                            </NavLink>
                        </li>
                        <li>
                            <NavLink to="/leaderboard" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
                                🥇 Leaderboard
                            </NavLink>
                        </li>
                        <li>
                            <NavLink to="/profile" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
                                👤 My Profile
                            </NavLink>
                        </li>
                        <li>
                            <NavLink to="/resources" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
                                📚 Resources
                            </NavLink>
                        </li>
                        
                        {/* ⭐ MODIFICATION: Hide Collaborate, My Posts, and Quizzes from Admins */}
                        {currentUser.type !== 'Admin' && (
                            <>
                                <li>
                                    <NavLink to="/collaborate" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
                                        🤝 Collaborate
                                    </NavLink>
                                </li>
                                <li>
                                    <NavLink to="/my-posts" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
                                        📬 My Posts
                                    </NavLink>
                                </li>
                                <li>
                                    <NavLink to="/quizzes" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
                                        🎓 Quizzes
                                    </NavLink>
                                </li>
                            </>
                        )}
                        
                        {/* Conditionally render the Admin link */}
                        {currentUser.type === 'Admin' && (
                            <li>
                                <NavLink to="/admin" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
                                    🛡️ Admin Panel
                                </NavLink>
                            </li>
                        )}
                    </ul>
                </div>

                <div className="nav-footer">
                    <button onClick={onLogout}>Logout</button>
                </div>
            </nav>

            {/* Main Content Area */}
            <main className="dashboard-content">
                {/* 'Outlet' renders the current page (e.g., DashboardHome, SearchPage) */}
                <Outlet />
            </main>
        </div>
    );
}

export default DashboardLayout;