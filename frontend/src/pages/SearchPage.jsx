import React, { useState } from 'react';
import PeerSearch from '../components/PeerSearch';
import SessionScheduler from '../components/SessionScheduler';

// This page receives the user ID and the update trigger from App.js
function SearchPage({ currentUserId, onSessionBooked }) {
    // This state is shared between PeerSearch (setter) and SessionScheduler (getter)
    const [selectedTutor, setSelectedTutor] = useState({});
    
    // ⭐ CRITICAL FIX: Add the missing state for the selected subject
    const [selectedSubject, setSelectedSubject] = useState({});

    return (
        <div className="page-container">
            <div className="page-header">
                <h1>Find a Tutor</h1>
                <p>Search for a subject you want to learn. Our expert peers are ready to help!</p>
            </div>

            {/* This grid layout is key to the dashboard feel.
              It places the search in one card and the scheduler in another.
            */}
            <div className="content-grid">
                
                {/* Column 1: Peer Search */}
                <div className="card">
                    <PeerSearch 
                        currentUserId={currentUserId} 
                        setSelectedTutor={setSelectedTutor} 
                        // ⭐ CRITICAL FIX: Pass the setter function down to PeerSearch
                        setSelectedSubject={setSelectedSubject} 
                    />
                </div>
                
                {/* Column 2: Session Scheduler */}
                <div className="card">
                    {/* This component will be empty until a tutor is selected.
                      We use a conditional render to show it.
                    */}
                    {selectedTutor.id ? (
                        <SessionScheduler 
                            currentUserId={currentUserId}
                            selectedTutorId={selectedTutor.id}
                            selectedTutorName={selectedTutor.name}
                            // ⭐ CRITICAL FIX: Pass the selected subject ID down
                            selectedSubjectId={selectedSubject.id} 
                            onSessionBooked={onSessionBooked}
                        />
                    ) : (
                        <div className="placeholder-card">
                            <h3>Book a Session</h3>
                            <p>Once you select a tutor from the list, their booking details will appear here.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default SearchPage;