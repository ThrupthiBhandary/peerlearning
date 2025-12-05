import React, { useState } from 'react';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000';

// This component receives the session object and a function to call on success
function FeedbackForm({ session, onFeedbackSuccess }) {
    const [rating, setRating] = useState(5);
    const [comments, setComments] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [message, setMessage] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setMessage('');

        try {
            const payload = {
                sessionId: session.session_id,
                rating: parseInt(rating),
                comments: comments,
                tutorId: session.tutor_id // Pass tutor_id for the backend logic
            };

            // This POST request also marks the session as 'Completed' on the backend
            const response = await axios.post(`${API_BASE_URL}/api/sessions/feedback`, payload);

            setMessage(response.data.message);

            // After 1.5 seconds, call the success function to update the parent
            setTimeout(() => {
                onFeedbackSuccess(session.session_id); 
            }, 1500);

        } catch (error) {
            console.error("Feedback error:", error.response?.data || error);
            const errorMsg = error.response?.data?.error || 'Failed to submit feedback.';
            setMessage(errorMsg);
            setIsSubmitting(false);
        }
    };

    return (
        // Use the CSS class from App.css
        <div className="feedback-form">
            <h4>Rate Your Tutor: {session.tutor_name}</h4>
            
            <form onSubmit={handleSubmit} className="feedback-form-inputs">
                <label>
                    Rating (1-5):
                    <input 
                        type="number" 
                        min="1" 
                        max="5" 
                        value={rating} 
                        onChange={(e) => setRating(e.target.value)} 
                        required 
                    />
                </label>
                
                <label>
                    Comments:
                    <textarea 
                        value={comments} 
                        onChange={(e) => setComments(e.target.value)}
                        placeholder="Optional feedback..."
                    />
                </label>
                
                <button type="submit" disabled={isSubmitting} style={{backgroundColor: 'var(--accent-green)'}}>
                    {isSubmitting ? 'Submitting...' : 'Submit Feedback'}
                </button>
                
                {message && (
                    <p className={`message ${message.startsWith('Error') ? 'error' : 'success'}`}>
                        {message}
                    </p>
                )}
            </form>
        </div>
    );
}

export default FeedbackForm;