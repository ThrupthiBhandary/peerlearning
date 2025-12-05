import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, Link } from 'react-router-dom';

const API_BASE_URL = 'http://localhost:5000';

// This gets the current user's ID from the 'user' object in localStorage
const currentUserId = JSON.parse(localStorage.getItem('user'))?.id;

function QuizTakerPage() {
    const { quizId } = useParams(); // Get the quiz ID from the URL
    const [quiz, setQuiz] = useState(null);
    const [answers, setAnswers] = useState({}); // Stores answers e.g., { questionId: 'answer' }
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // State for the results page
    const [results, setResults] = useState(null); // e.g., { score: 8, total: 10 }
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        fetchQuiz();
    }, [quizId]);

    const fetchQuiz = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await axios.get(`${API_BASE_URL}/api/quizzes/${quizId}`);
            setQuiz(response.data); // e.g., { title: 'DBMS Basics', questions: [...] }
        } catch (err) {
            console.error("Error fetching quiz:", err);
            setError("Could not load this quiz.");
        } finally {
            setIsLoading(false);
        }
    };

    // Store the user's answer for a question
    const handleAnswerChange = (questionId, option) => {
        setAnswers(prevAnswers => ({
            ...prevAnswers,
            [questionId]: option
        }));
    };

    // Submit the quiz to the backend for grading
    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError(null);
        
        try {
            const payload = {
                userId: currentUserId,
                quizId: quizId,
                answers: answers
            };

            const response = await axios.post(`${API_BASE_URL}/api/quizzes/submit`, payload);
            setResults(response.data); // Save the score, e.g., { score: 2, total: 2 }

        } catch (err) {
            console.error("Error submitting quiz:", err);
            setError("Failed to submit quiz. Please try again.");
            setIsSubmitting(false);
        }
    };

    // --- Render Functions ---

    if (isLoading) {
        return <div className="page-container"><p>Loading Quiz...</p></div>;
    }
    
    if (error) {
        return <div className="page-container"><p className="message error">{error}</p></div>;
    }

    // STATE 1: Show the Results Screen
    if (results) {
        return (
            <div className="page-container">
                <div className="card quiz-results">
                    <h2>Quiz Complete!</h2>
                    <h3>Your Score: {results.score} / {results.total}</h3>
                    <p>Your attempt has been saved to your profile.</p>
                    <Link to="/quizzes">
                        <button>Back to Quizzes</button>
                    </Link>
                </div>
            </div>
        );
    }

    // STATE 2: Show the Quiz Taker
    return (
        <div className="page-container">
            <div className="page-header">
                <h1>{quiz?.title}</h1>
                <p>Select the best answer for each question.</p>
            </div>

            <form onSubmit={handleSubmit}>
                {quiz?.questions.map((q, index) => (
                    <div key={q.question_id} className="card question-card">
                        <h3>Question {index + 1}</h3>
                        <p className="question-text">{q.question_text}</p>
                        
                        <div className="options-list">
                            {q.options.map((option, i) => (
                                <label key={i} className="option-label">
                                    <input 
                                        type="radio"
                                        name={`question-${q.question_id}`}
                                        value={option}
                                        checked={answers[q.question_id] === option}
                                        onChange={() => handleAnswerChange(q.question_id, option)}
                                    />
                                    {option}
                                </label>
                            ))}
                        </div>
                    </div>
                ))}
                
                <button type="submit" disabled={isSubmitting} style={{marginTop: '1rem', fontSize: '1.25rem'}}>
                    {isSubmitting ? 'Grading...' : 'Submit Quiz'}
                </button>
            </form>
        </div>
    );
}

export default QuizTakerPage;