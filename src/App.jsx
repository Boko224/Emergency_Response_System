import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import DispatcherDashboard from './pages/DispatcherDashboard'
import AmbulanceView from './pages/AmbulanceView'
import HospitalDashboard from './pages/HospitalDashboard'

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          <Route 
            path="/dispatch" 
            element={
              <ProtectedRoute requiredRole="dispatcher">
                <DispatcherDashboard />
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/ambulance" 
            element={
              <ProtectedRoute requiredRole="ambulance">
                <AmbulanceView />
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/hospital" 
            element={
              <ProtectedRoute requiredRole="hospital">
                <HospitalDashboard />
              </ProtectedRoute>
            } 
          />
          
          <Route path="/" element={<Navigate to="/login" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  )
}

export default App
