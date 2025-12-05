import React, { useState, useEffect } from 'react';
import axios from 'axios';
import SessionManagement from '../components/SessionManagement';
import ChatWindow from '../components/ChatWindow';

function SessionsPage({ currentUserId, updateTrigger }) {
    const [selectedSession, setSelectedSession] = useState(null);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [currentUserData, setCurrentUserData] = useState(null);

    // Fetch full user details to get the username for the chat context
    useEffect(() => {
        const fetchUser = async () => {
            if (!currentUserId) return;
            
            try {
                const res = await axios.get(`http://localhost:5000/api/users/${currentUserId}`);
                setCurrentUserData(res.data);
            } catch (e) {
                console.error("Could not fetch user details for chat", e);
                // Fallback: create a minimal user object so chat doesn't crash
                setCurrentUserData({ id: currentUserId, username: "Me" });
            }
        };
        fetchUser();
    }, [currentUserId]);

    // This function is passed down to SessionManagement
    const handleOpenChat = (session) => {
        setSelectedSession(session);
        setIsChatOpen(true);
    };

    const handleCloseChat = () => {
        setIsChatOpen(false);
        setSelectedSession(null);
    };

    return (
        <div className="page-container">
            <SessionManagement 
                currentUserId={currentUserId} 
                updateTrigger={updateTrigger}
                onOpenChat={handleOpenChat} 
            />

            {/* Render Chat Window if open and we have user data */}
            {isChatOpen && selectedSession && currentUserData && (
                <ChatWindow 
                    session={selectedSession}
                    currentUser={currentUserData}
                    onClose={handleCloseChat}
                />
            )}
        </div>
    );
}

export default SessionsPage;