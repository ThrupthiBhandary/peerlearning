import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000';

function LeaderboardView() {
    const [leaderboard, setLeaderboard] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchLeaderboard();
    }, []);

    const fetchLeaderboard = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await axios.get(`${API_BASE_URL}/api/leaderboard/tutors`);
            setLeaderboard(response.data);
        } catch (err) {
            console.error("Error fetching leaderboard:", err);
            setError("Could not load leaderboard data. Ensure the backend is running.");
        } finally {
            setIsLoading(false);
        }
    };

    const renderRating = (rating) => {
        // ⭐ CRITICAL FIX:
        // Check if rating exists (is not null/undefined)
        if (!rating) {
            return <span className="rating">N/A</span>;
        }
        // Convert the string to a number, then call .toFixed()
        const numericRating = parseFloat(rating);
        return <span className="rating">{numericRating.toFixed(2)}</span>;
    };

    if (isLoading) {
        return <p>Calculating Leaderboard...</p>;
    }

    if (error) {
        return <p className="message error">{error}</p>;
    }

    return (
        <div className="leaderboard-container">
            <h2>🥇 Top Tutors Leaderboard</h2>
            {leaderboard.length === 0 ? (
                <p>No rated sessions found yet. Book a session and leave feedback!</p>
            ) : (
                <table className="leaderboard-table">
                    <thead>
                        <tr>
                            <th>Rank</th>
                            <th>Tutor</th>
                            <th>Subject</th>
                            <th>Avg. Rating</th>
                            <th>Total Sessions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {leaderboard.map((tutor, index) => (
                            <tr key={index}>
                                <td>{index + 1}</td>
                                <td>{tutor.username}</td>
                                <td>{tutor.subject_name}</td>
                                <td>{renderRating(tutor.average_rating)}</td>
                                <td>{tutor.total_sessions}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}

export default LeaderboardView;