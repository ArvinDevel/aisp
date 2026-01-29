import React from 'react';
import { BrowserRouter as Router, Routes, Route, Outlet, Navigate } from 'react-router-dom';
import { LoginPage } from './pages/LoginPage';
import { StudentDashboard } from './components/StudentDashboard';
import { CasesLibrary } from './components/CasesLibrary';
import { CaseDetails } from './components/CaseDetails';
import { TrainingPage } from './pages/TrainingPage';
import { ReportsPage } from './pages/ReportsPage';
import { StudentDashboard as Dashboard } from './components/StudentDashboard';

function App() {
  const isAuthenticated = () => {
    return localStorage.getItem('token') !== null;
  };

  return (
    <Router>
      {isAuthenticated() ? (
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/cases" element={<CasesLibrary />} />
          <Route path="/cases/:caseId" element={<CaseDetails />} />
          <Route path="/training/:sessionId" element={<TrainingPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/login" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      ) : (
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      )}
    </Router>
  );
}

export default App;