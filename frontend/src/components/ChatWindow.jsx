import React, { useEffect, useState, useRef } from 'react';
import io from 'socket.io-client';
import '../styles/Chat.css'; 

// Connect to the backend server
const socket = io.connect("http://localhost:5000");

function ChatWindow({ session, currentUser, onClose }) {
    const [messages, setMessages] = useState([]);
    const [currentMessage, setCurrentMessage] = useState("");
    const [isAllowed, setIsAllowed] = useState(true);
    const [statusMessage, setStatusMessage] = useState("Connecting...");
    
    // ⭐ NEW: State for maximization
    const [isMaximized, setIsMaximized] = useState(false);
    
    const messagesEndRef = useRef(null);

    const receiverId = currentUser.id === session.tutor_id ? session.learner_id : session.tutor_id;
    const receiverName = currentUser.id === session.tutor_id ? session.learner_name : session.tutor_name;

    // Helper to mark messages as read
    const markAsRead = () => {
        socket.emit("mark_read", { 
            sessionId: session.session_id, 
            userId: currentUser.id 
        });
    };

    useEffect(() => {
        const checkPermission = async () => {
            try {
                const response = await fetch(`http://localhost:5000/api/sessions/chat/permission/${session.session_id}`);
                const data = await response.json();

                if (data.allowed) {
                    setIsAllowed(true);
                    setStatusMessage("Connected");
                    setMessages(data.history || []);
                    socket.emit("join_session", session.session_id);
                    
                    // ⭐ NEW: Mark messages as read immediately upon joining
                    markAsRead();
                } else {
                    setIsAllowed(false);
                    setStatusMessage(data.reason);
                }
            } catch (err) {
                console.error("Error fetching chat permission:", err);
                setStatusMessage("Error connecting to chat.");
            }
        };

        checkPermission();

        const handleReceiveMessage = (data) => {
            setMessages((prevMessages) => [...prevMessages, {
                sender_id: data.senderId,
                message_text: data.message,
                sent_at: new Date().toISOString(),
                is_read: false // New messages are unread initially
            }]);
            
            // ⭐ NEW: If I receive a message while the window is open, I read it immediately
            if (data.senderId !== currentUser.id) {
                markAsRead();
            }
        };

        // ⭐ NEW: Listen for when the other person reads MY messages
        const handleReadUpdate = () => {
            setMessages((prevMessages) => 
                prevMessages.map(msg => 
                    // If I sent it, mark it as read locally
                    msg.sender_id === currentUser.id ? { ...msg, is_read: true } : msg
                )
            );
        };

        socket.on("receive_message", handleReceiveMessage);
        socket.on("messages_read_update", handleReadUpdate);

        return () => {
            socket.off("receive_message", handleReceiveMessage);
            socket.off("messages_read_update", handleReadUpdate);
        };
    }, [session.session_id, currentUser.id]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isMaximized]); // Scroll when view changes too

    const sendMessage = async () => {
        if (currentMessage !== "" && isAllowed) {
            const messageData = {
                sessionId: session.session_id,
                senderId: currentUser.id,
                receiverId: receiverId,
                message: currentMessage,
                authorName: currentUser.username,
                time: new Date().toLocaleTimeString(),
            };

            await socket.emit("send_message", messageData);
            
            setMessages((list) => [...list, {
                sender_id: currentUser.id,
                message_text: currentMessage,
                sent_at: new Date().toISOString(),
                is_read: false // Initially unread
            }]);
            setCurrentMessage("");
        }
    };

    // ⭐ NEW: Function to toggle size
    const toggleMaximize = () => {
        setIsMaximized(!isMaximized);
    };

    // ⭐ NEW: Render the tick icon
    const renderTicks = (msg) => {
        // Only show ticks on MY messages
        if (msg.sender_id !== currentUser.id) return null;

        // If msg.is_read is 1 or true -> Blue, else Grey
        const isRead = msg.is_read === 1 || msg.is_read === true;
        return (
            <span className={`message-ticks ${isRead ? 'read' : 'delivered'}`}>
                {/* Double checkmark character */}
                ✓✓ 
            </span>
        );
    };

    return (
        <div className="chat-overlay">
            {/* ⭐ NEW: Add conditional class for styling */}
            <div className={`chat-container ${isMaximized ? 'maximized' : ''}`}>
                <div className="chat-header">
                    <div className="chat-title">
                        <h3>Chat with {receiverName}</h3>
                        <span className={`status-dot ${isAllowed ? 'online' : 'offline'}`}></span>
                    </div>
                    
                    {/* ⭐ NEW: Control Buttons Group */}
                    <div className="chat-controls">
                        <button 
                            className="control-btn maximize-btn" 
                            onClick={toggleMaximize}
                            title={isMaximized ? "Minimize" : "Maximize"}
                        >
                            {isMaximized ? '🗗' : '🗖'} 
                        </button>
                        <button className="control-btn close-btn" onClick={onClose}>&times;</button>
                    </div>
                </div>

                {!isAllowed ? (
                    <div className="chat-locked-message">
                        <p>🔒 {statusMessage}</p>
                        <button onClick={onClose}>Close</button>
                    </div>
                ) : (
                    <>
                        <div className="chat-body">
                            {messages.map((msg, index) => {
                                const isMe = msg.sender_id === currentUser.id;
                                return (
                                    <div key={index} className={`message-row ${isMe ? 'my-message' : 'their-message'}`}>
                                        <div className="message-bubble">
                                            <p>{msg.message_text}</p>
                                            {/* ⭐ NEW: Show ticks */}
                                            <div className="message-meta">
                                                {renderTicks(msg)}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                            <div ref={messagesEndRef} />
                        </div>
                        <div className="chat-footer">
                            <input
                                type="text"
                                value={currentMessage}
                                placeholder="Type a message..."
                                onChange={(event) => setCurrentMessage(event.target.value)}
                                onKeyPress={(event) => event.key === "Enter" && sendMessage()}
                                // ⭐ NEW: Auto-focus input prevents needing to click again
                                autoFocus
                            />
                            <button onClick={sendMessage} disabled={!currentMessage}>Send</button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export default ChatWindow;