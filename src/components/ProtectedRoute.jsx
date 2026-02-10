import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requiredRole }) {
  const { currentUser, userProfile } = useAuth();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && userProfile?.role !== requiredRole) {
    // Redirect to appropriate dashboard based on user role
    const roleRoutes = {
      dispatcher: '/dispatch',
      ambulance: '/ambulance',
      hospital: '/hospital'
    };
    return <Navigate to={roleRoutes[userProfile?.role] || '/login'} replace />;
  }

  return children;
}
