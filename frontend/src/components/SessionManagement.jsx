// import React, { useState, useEffect } from 'react';
// import axios from 'axios';
// import FeedbackForm from './FeedbackForm'; // <-- NEW IMPORT

// const API_BASE_URL = 'http://localhost:5000';

// function SessionManagement({ currentUserId, updateTrigger }) { 
//     const [sessions, setSessions] = useState([]);
//     const [isLoading, setIsLoading] = useState(true);
//     const [error, setError] = useState(null);
//     const [message, setMessage] = useState('');
    
//     // Tracks which session object the user wants to rate
//     const [sessionToRate, setSessionToRate] = useState(null); 

//     useEffect(() => {
//         if (currentUserId) {
//             fetchSessions(currentUserId);
//         } else {
//             setSessions([]);
//             setIsLoading(false);
//         }
//     }, [currentUserId, updateTrigger]); 

//     const fetchSessions = async (userId) => {
//         setIsLoading(true);
//         setError(null);
//         setMessage('');
//         try {
//             const response = await axios.get(`${API_BASE_URL}/api/sessions/${userId}`);
//             // Log to check data structure
//             console.log("Fetched Sessions:", response.data); 
//             setSessions(response.data);
//         } catch (err) {
//             console.error("Error fetching sessions:", err.response ? err.response.data : err.message);
//             setError("Could not load your session history. Ensure the database and backend are running.");
//         } finally {
//             setIsLoading(false);
//         }
//     };

//     // Handler runs after FeedbackForm successfully submits the rating.
//     const handleFeedbackSuccess = (sessionId) => {
//         setMessage('Feedback submitted and session marked as complete! Check the Leaderboard!');
//         // Update the session's status locally
//         setSessions(prevSessions => 
//             prevSessions.map(session => 
//                 session.session_id === sessionId ? { ...session, status: 'Completed' } : session
//             )
//         );
//         setSessionToRate(null); // Hide the form after success
//     };
    
//     // Cancel Session Logic (retained)
//     const handleCancelSession = async (sessionId) => {
//         if (!window.confirm("Are you sure you want to cancel this session?")) return;
        
//         try {
//             setMessage(`Cancelling session ${sessionId}...`);
//             await axios.put(`${API_BASE_URL}/api/sessions/${sessionId}`, { status: 'Canceled' });
//             setMessage(`Session ${sessionId} successfully cancelled.`);

//             setSessions(prevSessions => 
//                 prevSessions.map(session => 
//                     session.session_id === sessionId ? { ...session, status: 'Canceled' } : session
//                 )
//             );
//         } catch (err) {
//             console.error("Error cancelling session:", err);
//             setMessage(`Error: Failed to cancel session. ${err.response?.data?.error || ''}`);
//         }
//     };

//     // -----------------------------------------------------

//     const renderActionButtons = (session) => {
//         // Use precise millisecond comparison
//         const sessionTimeMillis = new Date(session.session_date).getTime();
//         const currentTimeMillis = new Date().getTime(); 
//         const hasPassed = sessionTimeMillis < currentTimeMillis; 
        
//         const userIsLearner = currentUserId === session.learner_id;
//         const userIsTutor = currentUserId === session.tutor_id;

//         // Log button logic checks to the console for debugging
//         console.log(`Session ${session.session_id}: Status=${session.status}, Passed=${hasPassed}, IsLearner=${userIsLearner}`);

//         if (session.status === 'Scheduled') {
//             // RATING Condition
//             if (hasPassed && userIsLearner) {
//                 return (
//                     <button 
//                         style={{ backgroundColor: 'var(--accent-green)'}}
//                         onClick={() => setSessionToRate(session)} 
//                     >
//                         Rate Tutor
//                     </button>
//                 );
//             }
            
//             // Default future/Scheduled buttons
//             if (userIsLearner || userIsTutor) {
//                 return (
//                     <>
//                         <button 
//                             style={{ marginRight: '5px' }} 
//                             onClick={() => alert(`Rescheduling session ${session.session_id}. (Not implemented)`)}
//                         >
//                             Reschedule
//                         </button>
//                         <button 
//                             style={{ backgroundColor: 'var(--accent-red)'}}
//                             onClick={() => handleCancelSession(session.session_id)}
//                         >
//                             Cancel
//                         </button>
//                     </>
//                 );
//             }
//         }
        
//         // Final Statuses
//         let statusClass = '';
//         if (session.status === 'Completed') statusClass = 'status-completed';
//         if (session.status === 'Canceled') statusClass = 'status-canceled';
        
//         return <span className={`status ${statusClass}`}>{session.status}</span>;
//     };


//     return (
//         <div className="session-management-container">
//             <h2>🗓️ My Sessions & History</h2>
            
//             {message && (
//                 <p className={`message ${message.includes('Error') ? 'error' : 'success'}`}>
//                     {message}
//                 </p>
//             )}
            
//             {/* Display the FeedbackForm when a session is selected */}
//             {sessionToRate && (
//                 <FeedbackForm 
//                     session={sessionToRate} 
//                     onFeedbackSuccess={handleFeedbackSuccess} 
//                 />
//             )}

//             {isLoading ? (<p>Loading sessions...</p>) :
//              error ? (<p className="message error">{error}</p>) :
//              sessions.length === 0 ? (
//                 <p>You have no scheduled sessions or history yet! Book one via the search bar above.</p>
//             ) : (
//                 // Use the new CSS class for the list
//                 <ul className="session-list"> 
//                     {sessions.map((session) => {
//                         const isUserTutor = currentUserId === session.tutor_id;
//                         const peerName = isUserTutor ? session.learner_name : session.tutor_name;
//                         const userRole = isUserTutor ? 'Tutor' : 'Learner';
                        
//                         return (
//                         // Use the new CSS class for list items
//                         <li key={session.session_id} className="session-item"> 
//                             <p className="topic">{session.subject_name}: {session.topic_covered}</p>
//                             <p>
//                                 <strong>Date/Time:</strong> {new Date(session.session_date).toLocaleString()}
//                             </p>
//                             <p>
//                                 <strong>Your Role:</strong> {userRole}
//                             </p>
//                             <p>
//                                 <strong>Peer:</strong> {peerName}
//                             </p>
//                             {/* Use the new CSS class for actions */}
//                             <div className="item-actions"> 
//                                 {renderActionButtons(session)}
//                             </div>
//                         </li>
//                     )})}
//                 </ul>
//             )}
//         </div>
//     );
// }

// export default SessionManagement;


import React, { useState, useEffect } from 'react';
import axios from 'axios';
import FeedbackForm from './FeedbackForm';

const API_BASE_URL = 'http://localhost:5000';

// ⭐ UPDATE: Accept onOpenChat prop
function SessionManagement({ currentUserId, updateTrigger, onOpenChat }) { 
    const [sessions, setSessions] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState('');
    
    // Tracks which session object the user wants to rate
    const [sessionToRate, setSessionToRate] = useState(null); 

    useEffect(() => {
        if (currentUserId) {
            fetchSessions(currentUserId);
        } else {
            setSessions([]);
            setIsLoading(false);
        }
    }, [currentUserId, updateTrigger]); 

    const fetchSessions = async (userId) => {
        setIsLoading(true);
        setError(null);
        setMessage('');
        try {
            const response = await axios.get(`${API_BASE_URL}/api/sessions/${userId}`);
            // Log to check data structure
            console.log("Fetched Sessions:", response.data); 
            setSessions(response.data);
        } catch (err) {
            console.error("Error fetching sessions:", err.response ? err.response.data : err.message);
            setError("Could not load your session history. Ensure the database and backend are running.");
        } finally {
            setIsLoading(false);
        }
    };

    // Handler runs after FeedbackForm successfully submits the rating.
    const handleFeedbackSuccess = (sessionId) => {
        setMessage('Feedback submitted and session marked as complete! Check the Leaderboard!');
        // Update the session's status locally
        setSessions(prevSessions => 
            prevSessions.map(session => 
                session.session_id === sessionId ? { ...session, status: 'Completed' } : session
            )
        );
        setSessionToRate(null); // Hide the form after success
    };
    
    // Cancel Session Logic (retained)
    const handleCancelSession = async (sessionId) => {
        if (!window.confirm("Are you sure you want to cancel this session?")) return;
        
        try {
            setMessage(`Cancelling session ${sessionId}...`);
            await axios.put(`${API_BASE_URL}/api/sessions/${sessionId}`, { status: 'Canceled' });
            setMessage(`Session ${sessionId} successfully cancelled.`);

            setSessions(prevSessions => 
                prevSessions.map(session => 
                    session.session_id === sessionId ? { ...session, status: 'Canceled' } : session
                )
            );
        } catch (err) {
            console.error("Error cancelling session:", err);
            setMessage(`Error: Failed to cancel session. ${err.response?.data?.error || ''}`);
        }
    };

    // -----------------------------------------------------

    const renderActionButtons = (session) => {
        // Use precise millisecond comparison
        const sessionTimeMillis = new Date(session.session_date).getTime();
        const currentTimeMillis = new Date().getTime(); 
        const hasPassed = sessionTimeMillis < currentTimeMillis; 
        
        const userIsLearner = currentUserId === session.learner_id;
        const userIsTutor = currentUserId === session.tutor_id;

        // Helper for Chat Button
        // Used for both Scheduled and Completed sessions
        const ChatButton = () => (
            <button 
                className="chat-btn" 
                style={{ backgroundColor: '#3498db', marginRight: '5px' }} // Blue for chat
                onClick={() => onOpenChat(session)}
            >
                Chat
            </button>
        );

        if (session.status === 'Scheduled') {
            // RATING Condition
            if (hasPassed && userIsLearner) {
                return (
                    <>
                        <ChatButton />
                        <button 
                            style={{ backgroundColor: 'var(--accent-green)'}}
                            onClick={() => setSessionToRate(session)} 
                        >
                            Rate Tutor
                        </button>
                    </>
                );
            }
            
            // Default future/Scheduled buttons
            if (userIsLearner || userIsTutor) {
                return (
                    <>
                        <ChatButton />
                        <button 
                            style={{ marginRight: '5px' }} 
                            onClick={() => alert(`Rescheduling session ${session.session_id}. (Not implemented)`)}
                        >
                            Reschedule
                        </button>
                        <button 
                            style={{ backgroundColor: 'var(--accent-red)'}}
                            onClick={() => handleCancelSession(session.session_id)}
                        >
                            Cancel
                        </button>
                    </>
                );
            }
        }
        
        let statusClass = '';
        if (session.status === 'Completed') statusClass = 'status-completed';
        if (session.status === 'Canceled') statusClass = 'status-canceled';
        
        // Allow chat for Completed sessions (Backend checks 24h expiry)
        if (session.status === 'Completed') {
            return (
                <>
                    <ChatButton />
                    <span className={`status ${statusClass}`}>{session.status}</span>
                </>
            );
        }

        return <span className={`status ${statusClass}`}>{session.status}</span>;
    };


    return (
        <div className="session-management-container">
            <h2>🗓️ My Sessions & History</h2>
            
            {message && (
                <p className={`message ${message.includes('Error') ? 'error' : 'success'}`}>
                    {message}
                </p>
            )}
            
            {/* Display the FeedbackForm when a session is selected */}
            {sessionToRate && (
                <FeedbackForm 
                    session={sessionToRate} 
                    onFeedbackSuccess={handleFeedbackSuccess} 
                />
            )}

            {isLoading ? (<p>Loading sessions...</p>) :
             error ? (<p className="message error">{error}</p>) :
             sessions.length === 0 ? (
                <p>You have no scheduled sessions or history yet! Book one via the search bar above.</p>
            ) : (
                // Use the new CSS class for the list
                <ul className="session-list"> 
                    {sessions.map((session) => {
                        const isUserTutor = currentUserId === session.tutor_id;
                        const peerName = isUserTutor ? session.learner_name : session.tutor_name;
                        const userRole = isUserTutor ? 'Tutor' : 'Learner';
                        
                        return (
                        // Use the new CSS class for list items
                        <li key={session.session_id} className="session-item"> 
                            <p className="topic">{session.subject_name}: {session.topic_covered}</p>
                            <p>
                                <strong>Date/Time:</strong> {new Date(session.session_date).toLocaleString()}
                            </p>
                            <p>
                                <strong>Your Role:</strong> {userRole}
                            </p>
                            <p>
                                <strong>Peer:</strong> {peerName}
                            </p>
                            {/* Use the new CSS class for actions */}
                            <div className="item-actions"> 
                                {renderActionButtons(session)}
                            </div>
                        </li>
                    )})}
                </ul>
            )}
        </div>
    );
}

export default SessionManagement;