import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/Quiz.css'; // Make sure this CSS is imported

const API_BASE_URL = 'http://localhost:5000';

// A template for a new, blank question
const createBlankQuestion = () => ({
    question_text: '',
    options: ['', '', '', ''],
    correct_answer: ''
});

function QuizManager() {
    // State for the quiz shell
    const [allSubjects, setAllSubjects] = useState([]);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [selectedSubjectId, setSelectedSubjectId] = useState('');
    const [message, setMessage] = useState('');

    // --- ⭐ NEW: State for a dynamic list of questions ---
    const [questions, setQuestions] = useState([createBlankQuestion()]);

    useEffect(() => {
        // Fetch subjects for the dropdown
        axios.get(`${API_BASE_URL}/api/profile/subjects`)
            .then(res => {
                setAllSubjects(res.data);
                if (res.data.length > 0) {
                    setSelectedSubjectId(res.data[0].subject_id);
                }
            })
            .catch(err => {
                setMessage('Error: Could not load subjects.');
            });
    }, []);

    // --- ⭐ NEW: Handlers for the dynamic questions list ---

    // Update a specific field in a specific question
    const handleQuestionChange = (qIndex, field, value) => {
        const newQuestions = [...questions];
        newQuestions[qIndex][field] = value;
        setQuestions(newQuestions);
    };

    // Update a specific option in a specific question
    const handleOptionChange = (qIndex, oIndex, value) => {
        const newQuestions = [...questions];
        newQuestions[qIndex].options[oIndex] = value;
        setQuestions(newQuestions);

        // If the admin updates an option, and that option was the correct answer,
        // update the correct answer value as well to prevent mismatches.
        if (newQuestions[qIndex].correct_answer === questions[qIndex].options[oIndex] && value.trim() === '') {
            newQuestions[qIndex].correct_answer = '';
        }

        setQuestions(newQuestions);
    };
    
    // Add a new blank question to the list
    const addQuestion = () => {
        setQuestions([...questions, createBlankQuestion()]);
    };

    // Remove a question from the list
    const removeQuestion = (qIndex) => {
        const newQuestions = questions.filter((_, index) => index !== qIndex);
        setQuestions(newQuestions);
    };

    // --- ⭐ NEW: Main Submit Handler ---
    const handleSubmitQuiz = async (e) => {
        e.preventDefault();
        setMessage('');

        // 1. Validate Quiz Details
        if (!title || !selectedSubjectId) {
            setMessage('Error: Quiz Title and Subject are required.');
            return;
        }
        
        // 2. Validate Questions
        for (const q of questions) {
            const validOptions = q.options.filter(opt => opt.trim() !== '');
            if (!q.question_text.trim()) {
                setMessage('Error: All questions must have text.');
                return;
            }
            if (validOptions.length < 2) {
                setMessage(`Error: Question "${q.question_text}" must have at least 2 options.`);
                return;
            }
            if (!q.correct_answer.trim()) {
                setMessage(`Error: Question "${q.question_text}" must have a correct answer selected.`);
                return;
            }
            if (!validOptions.includes(q.correct_answer)) {
                setMessage(`Error: The correct answer for "${q.question_text}" is not listed in its options.`);
                return;
            }
        }

        // 3. Build the payload
        const finalPayload = {
            title,
            description,
            subject_id: selectedSubjectId,
            // Clean up the questions array before sending
            questions: questions.map(q => ({
                question_text: q.question_text,
                options: q.options.filter(opt => opt.trim() !== ''), // Send only non-empty options
                correct_answer: q.correct_answer
            }))
        };

        // 4. Send to the new "full" backend endpoint
        try {
            const response = await axios.post(`${API_BASE_URL}/api/admin/quizzes/full`, finalPayload);
            
            setMessage(`Success! Quiz "${response.data.title}" created with ${response.data.questionsAdded} questions.`);
            
            // Clear the form
            setTitle('');
            setDescription('');
            setQuestions([createBlankQuestion()]);

        } catch (err) {
            console.error("Error creating quiz:", err.response?.data || err);
            setMessage(`Error: ${err.response?.data?.error || 'Failed to create quiz.'}`);
        }
    };

    return (
        <div className="card" style={{marginTop: '2rem'}}>
            <h2>Quiz Management</h2>
            
            <form onSubmit={handleSubmitQuiz} className="quiz-manager-form">
                <h3>Create New Quiz</h3>
                <p>Create a new quiz and add all its questions at once.</p>
                
                {message && (
                    <p className={`message ${message.startsWith('Error') ? 'error' : 'success'}`}>
                        {message}
                    </p>
                )}

                {/* --- Quiz Details --- */}
                <label htmlFor="quizTitle">Quiz Title</label>
                <input
                    type="text"
                    id="quizTitle"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., 'React Hooks Basics'"
                    required
                />
                
                <label htmlFor="quizSubject">Subject</label>
                <select
                    id="quizSubject"
                    value={selectedSubjectId}
                    onChange={(e) => setSelectedSubjectId(e.target.value)}
                >
                    {allSubjects.map(subject => (
                        <option key={subject.subject_id} value={subject.subject_id}>
                            {subject.subject_name}
                        </option>
                    ))}
                </select>

                <label htmlFor="quizDescription">Description (Optional)</label>
                <input
                    type="text"
                    id="quizDescription"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="A short description for the quiz."
                />
                
                <hr />

                {/* --- ⭐ NEW: Dynamic Question List --- */}
                <h3>Questions</h3>
                
                {questions.map((q, qIndex) => (
                    <div key={qIndex} className="question-editor-card">
                        <div className="question-header">
                            <h4>Question {qIndex + 1}</h4>
                            <button 
                                type="button" 
                                className="remove-btn" 
                                onClick={() => removeQuestion(qIndex)}
                            >
                                Remove
                            </button>
                        </div>
                        
                        <label>Question Text</label>
                        <textarea
                            value={q.question_text}
                            onChange={(e) => handleQuestionChange(qIndex, 'question_text', e.target.value)}
                            placeholder="What does SQL stand for?"
                            required
                        />

                        <label>Options (Provide at least 2)</label>
                        {q.options.map((opt, oIndex) => (
                            <input
                                key={oIndex}
                                type="text"
                                placeholder={`Option ${oIndex + 1}`}
                                value={opt}
                                onChange={(e) => handleOptionChange(qIndex, oIndex, e.target.value)}
                                className="option-input"
                            />
                        ))}
                        
                        <label>Correct Answer</label>
                        <select
                            value={q.correct_answer}
                            onChange={(e) => handleQuestionChange(qIndex, 'correct_answer', e.target.value)}
                            required
                        >
                            <option value="">Select the correct answer...</option>
                            {q.options.map((opt, oIndex) => (
                                // Only show non-empty options
                                opt.trim() !== '' && <option key={oIndex} value={opt}>{opt}</option>
                            ))}
                        </select>
                    </div>
                ))}
                
                <button 
                    type="button" 
                    className="add-question-btn" 
                    onClick={addQuestion}
                >
                    + Add Another Question
                </button>

                <button type="submit" className="submit-quiz-btn">
                    Save Entire Quiz
                </button>
            </form>
        </div>
    );
}

export default QuizManager;