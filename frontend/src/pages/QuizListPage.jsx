import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
// --- ⭐ NEW: Import Charting components ---
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import '../styles/Quiz.css'; // Your existing CSS

const API_BASE_URL = 'http://localhost:5000';
// This gets the current user's ID from the 'user' object in localStorage
const currentUserId = JSON.parse(localStorage.getItem('user'))?.id;

// --- ⭐ NEW: A small component for the "Round Graph" ---
const QuizScoreChart = ({ score, total }) => {
    const data = [
        { name: 'Correct', value: score },
        { name: 'Incorrect', value: total - score }
    ];
    // Use our app's theme colors
    const COLORS = [getComputedStyle(document.documentElement).getPropertyValue('--accent-green'), '#444']; // Green for correct, dark grey for incorrect

    return (
        <div className="quiz-score-chart-container">
            <ResponsiveContainer width="100%" height={100}>
                <PieChart>
                    <Pie
                        data={data}
                        cx="50%"
                        cy="50%"
                        innerRadius={30}
                        outerRadius={40}
                        fill="#8884d8"
                        paddingAngle={5}
                        dataKey="value"
                    >
                        {data.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                    </Pie>
                </PieChart>
            </ResponsiveContainer>
            <div className="score-text">{score} / {total}</div>
        </div>
    );
};
// --------------------------------------------------

function QuizListPage() {
    const [quizzes, setQuizzes] = useState([]);
    const [myAttempts, setMyAttempts] = useState({}); // <-- ⭐ NEW
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (currentUserId) {
            fetchData();
        } else {
            setError("Please log in to see quizzes.");
            setIsLoading(false);
        }
    }, [currentUserId]);

    const fetchData = async () => {
        setIsLoading(true);
        setError(null);
        try {
            // --- ⭐ NEW: Fetch both quizzes and my attempts ---
            const [quizzesRes, attemptsRes] = await Promise.all([
                axios.get(`${API_BASE_URL}/api/quizzes`),
                axios.get(`${API_BASE_URL}/api/quizzes/my-attempts/${currentUserId}`)
            ]);
            
            // Group quizzes by subject
            const grouped = quizzesRes.data.reduce((acc, quiz) => {
                const subject = quiz.subject_name;
                if (!acc[subject]) {
                    acc[subject] = [];
                }
                acc[subject].push(quiz);
                return acc;
            }, {});
            
            setQuizzes(grouped);
            setMyAttempts(attemptsRes.data); // e.g., { "1": { "best_score": 2, "total": 2 } }

        } catch (err) {
            console.error("Error fetching data:", err);
            setError("Could not load quizzes.");
        } finally {
            setIsLoading(false);
        }
    };

    if (isLoading) {
        return <div className="page-container"><p>Loading quizzes...</p></div>;
    }
    
    if (error) {
        return <div className="page-container"><p className="message error">{error}</p></div>;
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <h1>Self-Assessment Quizzes</h1>
                <p>Test your knowledge and track your progress.</p>
            </div>

            {Object.keys(quizzes).length === 0 ? (
                <div className="card">
                    <p>No quizzes are available yet. Please check back later.</p>
                </div>
            ) : (
                Object.keys(quizzes).map(subjectName => (
                    <div key={subjectName} className="card quiz-subject-group">
                        <h2>{subjectName}</h2>
                        <ul className="quiz-list">
                            {quizzes[subjectName].map(quiz => {
                                // --- ⭐ NEW: Check if this quiz has been attempted ---
                                const attempt = myAttempts[quiz.quiz_id];
                                
                                return (
                                    <li key={quiz.quiz_id} className="quiz-list-item">
                                        <div className="quiz-info">
                                            <h3>{quiz.title}</h3>
                                            <p>{quiz.description}</p>
                                        </div>
                                        
                                        {/* --- ⭐ NEW: Show the graph OR the start button --- */}
                                        <div className="item-actions">
                                            {attempt ? (
                                                <QuizScoreChart score={attempt.best_score} total={attempt.total} />
                                            ) : (
                                                <span>No attempts yet.</span>
                                            )}
                                            <Link to={`/quiz/${quiz.quiz_id}`}>
                                                {/* Change button text based on attempt */}
                                                <button style={attempt ? {backgroundColor: 'var(--accent-blue)'} : {}}>
                                                    {attempt ? 'Retake Quiz' : 'Start Quiz'}
                                                </button>
                                            </Link>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))
            )}
        </div>
    );
}

export default QuizListPage;