import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

// This component protects routes that only admins should see
function AdminRoute({ user }) {
    if (!user) {
        // If no user, redirect to login
        return <Navigate to="/" replace />;
    }

    if (user.type !== 'Admin') {
        // If user is not an Admin, redirect to their dashboard
        return <Navigate to="/dashboard" replace />;
    }

    // If user is an Admin, render the child component (e.g., AdminPage)
    return <Outlet />;
}

export default AdminRoute;