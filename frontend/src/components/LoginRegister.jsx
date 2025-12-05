import React, { useState } from 'react';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000';

function LoginRegister({ setCurrentUser }) {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        user_type: 'Student'
    });
    const [message, setMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setMessage('');

        const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
        const payload = isLogin 
            ? { email: formData.email, password: formData.password }
            : formData; 
        
        try {
            const response = await axios.post(`${API_BASE_URL}${endpoint}`, payload);
            
            setMessage(response.data.message);
            
            if (response.data.token) {
                // Store token and user data
                localStorage.setItem('token', response.data.token);
                // Store the user object as a string
                localStorage.setItem('user', JSON.stringify(response.data.user)); 
                // Update the state in App.js
                setCurrentUser(response.data.user); 
            } else {
                // Handle successful registration (no token)
                setIsLogin(true); // Switch to login form
                setMessage('Registration successful! Please log in.');
            }

        } catch (error) {
            console.error(error.response || error);
            setMessage(`Error: ${error.response?.data?.error || 'Server error.'}`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <h3>{isLogin ? '🔑 Login' : '✍️ Register'}</h3>
            
            {/* Apply dynamic classes for success/error messages */}
            <p className={`message ${message.startsWith('Error') ? 'error' : 'success'}`}>
                {message}
            </p>
            
            <form onSubmit={handleSubmit}>
                {/* Username only required for registration */}
                {!isLogin && (
                    <input type="text" name="username" placeholder="Username" onChange={handleChange} required />
                )}
                
                <input type="email" name="email" placeholder="Email" onChange={handleChange} required />
                <input type="password" name="password" placeholder="Password" onChange={handleChange} required />

                {/* User Type selection for registration */}
                {!isLogin && (
                    <select name="user_type" onChange={handleChange} value={formData.user_type}>
                        <option value="Student">Student (Learner)</option>
                        <option value="Admin">Admin</option>
                    </select>
                )}

                <button type="submit" disabled={isLoading}>
                    {isLoading ? 'Processing...' : isLogin ? 'Login' : 'Register'}
                </button>
            </form>

            {/* Apply a class to the toggle button */}
            <button 
                onClick={() => setIsLogin(!isLogin)} 
                className="toggle-auth-btn"
            >
                {isLogin ? 'Need an account? Register' : 'Already have an account? Login'}
            </button>
        </div>
    );
}

export default LoginRegister;