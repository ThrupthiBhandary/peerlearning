import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import './App.css'; 

// Layout & Auth
import DashboardLayout from './components/DashboardLayout';
import LoginRegister from './components/LoginRegister';
import AdminRoute from './components/AdminRoute'; // <-- Correct import

// Page Components
import DashboardHome from './pages/DashboardHome';
import SearchPage from './pages/SearchPage';
import SessionsPage from './pages/SessionsPage';
import LeaderboardPage from './pages/LeaderboardPage';
import ProfilePage from './pages/ProfilePage';
import ResourcesPage from './pages/ResourcesPage';
import CollaboratePage from './pages/CollaboratePage';
import MyPostsPage from './pages/MyPostsPage';
import ManagePostPage from './pages/ManagePostPage';
import QuizListPage from './pages/QuizListPage';
import QuizTakerPage from './pages/QuizTakerPage';
// --- Admin Page Imports ---
import AdminPage from './pages/AdminPage';
import AdminQuizPage from './pages/AdminQuizPage';
import AdminPostsPage from './pages/AdminPostsPage';
// --- ⭐ NEW: Import Public Profile Page ---
import PublicProfilePage from './pages/PublicProfilePage';


function App() {
    const [currentUser, setCurrentUser] = useState(null);
    // This trigger syncs session booking with the session list
    const [sessionUpdateTrigger, setSessionUpdateTrigger] = useState(0); 
    const [isLoading, setIsLoading] = useState(true); // Loading state

    // Check for logged-in user on initial load
    useEffect(() => {
        const token = localStorage.getItem('token');
        const storedUser = localStorage.getItem('user');
        
        if (token && storedUser) {
            setCurrentUser(JSON.parse(storedUser));
        }
        setIsLoading(false); // Finished loading
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setCurrentUser(null);
    };

    // Show a loading screen while checking auth
    if (isLoading) {
        // Simple loading indicator
        return <div style={{ background: '#1A1A2E', color: 'white', height: '100vh', display: 'grid', placeItems: 'center' }}>Loading...</div>;
    }

    // This function will be passed down to SearchPage -> SessionScheduler
    const triggerSessionUpdate = () => {
        setSessionUpdateTrigger(prev => prev + 1);
    };

    return (
        <div className="App">
            <Routes>
                {/* Route 1: Logged-In User Routes */}
                {currentUser ? (
                    <Route 
                        path="/*" 
                        element={
                            <DashboardLayout 
                                currentUser={currentUser} 
                                handleLogout={handleLogout} 
                            />
                        }
                    >
                        {/* Child routes that render inside DashboardLayout's <Outlet> */}
                        <Route index path="dashboard" element={<DashboardHome />} />
                        <Route 
                            path="search" 
                            element={
                                <SearchPage 
                                    currentUserId={currentUser.id} 
                                    onSessionBooked={triggerSessionUpdate} 
                                />
                            } 
                        />
                        <Route 
                            path="sessions" 
                            element={
                                <SessionsPage 
                                    currentUserId={currentUser.id} 
                                    updateTrigger={sessionUpdateTrigger} 
                                />
                            } 
                        />
                        <Route path="leaderboard" element={<LeaderboardPage />} />
                        <Route 
                            path="profile" 
                            element={<ProfilePage currentUserId={currentUser.id} />} 
                        />
                        <Route 
                            path="resources" 
                            element={<ResourcesPage currentUserId={currentUser.id} />} 
                        />
                        <Route
                            path="collaborate"
                            element={<CollaboratePage currentUser={currentUser} />}
                        />
                        <Route
                            path="my-posts"
                            element={<MyPostsPage currentUserId={currentUser.id} />}
                        />
                        <Route
                            path="my-posts/:postId/manage"
                            element={<ManagePostPage currentUser={currentUser} />}
                        />
                        
                        {/* --- ⭐ NEW: Public Profile Route --- */}
                        <Route
                            path="user/:userId"
                            element={<PublicProfilePage />}
                        />
                        
                        <Route path="quizzes" element={<QuizListPage />} />
                        <Route path="quiz/:quizId" element={<QuizTakerPage />} />
                        
                        {/* Protected Admin Route Group */}
                        <Route element={<AdminRoute user={currentUser} />}>
                            <Route 
                                path="admin" 
                                element={<AdminPage currentUser={currentUser} />} 
                            />
                            <Route 
                                path="admin/quizzes" 
                                element={<AdminQuizPage />} 
                            />
                            <Route
                                path="admin/posts"
                                element={<AdminPostsPage currentUser={currentUser} />}
                            />
                        </Route>
                        
                        {/* Default route for logged-in user (must be last) */}
                        <Route path="*" element={<Navigate to="/dashboard" replace />} />
                    </Route>
                ) : (
                    /* Route 2: Logged-Out User Routes */
                    <Route path="/*" element={
                        <div className="auth-page-container">
                            <LoginRegister setCurrentUser={setCurrentUser} />
                        </div>
                    }>
                        {/* Default route for logged-out user */}
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Route>
                )}
            </Routes>
        </div>
    );
}

export default App;