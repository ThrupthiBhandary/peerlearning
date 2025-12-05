import React from 'react';
// Correctly imports the LeaderboardView component
import LeaderboardView from '../components/LeaderboardView'; 

function LeaderboardPage({ currentUserId }) {
    return (
        <div className="page-container">
            {/* This page acts as a wrapper.
              The 'card' class provides the styled background.
              The actual content (table, title) is inside LeaderboardView.
            */}
            <div className="card">
                <LeaderboardView />
            </div>
        </div>
    );
}

export default LeaderboardPage;