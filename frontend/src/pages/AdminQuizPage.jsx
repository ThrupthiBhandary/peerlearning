import React from 'react';
import QuizManager from '../components/QuizManager';

function AdminQuizPage() {
    return (
        <div className="page-container">
            <div className="page-header">
                <h1>Admin: Quiz Management</h1>
            </div>

            {/* The QuizManager component now lives on its own page */}
            <QuizManager />
        </div>
    );
}

export default AdminQuizPage;