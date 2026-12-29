import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

import StudentDashboard from './pages/StudentDashboard';
import StudentProfilePage from './pages/StudentProfilePage';
import ChallengesPage from './pages/ChallengesPage';
import ChallengeDetailPage from './pages/ChallengeDetailPage';
import SubmissionsPage from './pages/SubmissionsPage';
import SubmissionDetailPage from './pages/SubmissionDetailPage';
import SkillProfilePage from './pages/SkillProfilePage';
import SkillGapPage from './pages/SkillGapPage';
import OpportunitiesPage from './pages/OpportunitiesPage';

import MentorDashboard from './pages/MentorDashboard';
import MentorReviewPage from './pages/MentorReviewPage';
import MentorStudentsPage from './pages/MentorStudentsPage';

import AdminDashboard from './pages/AdminDashboard';
import AdminUsersPage from './pages/AdminUsersPage';
import AdminChallengesPage from './pages/AdminChallengesPage';
import AdminOpportunitiesPage from './pages/AdminOpportunitiesPage';
import AdminCategoriesPage from './pages/AdminCategoriesPage';

function WithLayout({ roles, children }) {
  return (
    <ProtectedRoute roles={roles}>
      <DashboardLayout>{children}</DashboardLayout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Student */}
            <Route path="/dashboard" element={<WithLayout roles={['student']}><StudentDashboard /></WithLayout>} />
            <Route path="/profile" element={<WithLayout roles={['student']}><StudentProfilePage /></WithLayout>} />
            <Route path="/submissions" element={<WithLayout roles={['student']}><SubmissionsPage /></WithLayout>} />
            <Route path="/skills" element={<WithLayout roles={['student']}><SkillProfilePage /></WithLayout>} />
            <Route path="/skill-gaps" element={<WithLayout roles={['student']}><SkillGapPage /></WithLayout>} />
            <Route path="/opportunities" element={<WithLayout roles={['student']}><OpportunitiesPage /></WithLayout>} />

            {/* Shared authenticated views */}
            <Route path="/challenges" element={<WithLayout roles={['student', 'mentor', 'admin']}><ChallengesPage /></WithLayout>} />
            <Route path="/challenges/:id" element={<WithLayout roles={['student', 'mentor', 'admin']}><ChallengeDetailPage /></WithLayout>} />
            <Route path="/submissions/:id" element={<WithLayout roles={['student', 'mentor', 'admin']}><SubmissionDetailPage /></WithLayout>} />

            {/* Mentor */}
            <Route path="/mentor" element={<WithLayout roles={['mentor', 'admin']}><MentorDashboard /></WithLayout>} />
            <Route path="/mentor/reviews" element={<WithLayout roles={['mentor', 'admin']}><MentorReviewPage /></WithLayout>} />
            <Route path="/mentor/students" element={<WithLayout roles={['mentor', 'admin']}><MentorStudentsPage /></WithLayout>} />

            {/* Admin */}
            <Route path="/admin" element={<WithLayout roles={['admin']}><AdminDashboard /></WithLayout>} />
            <Route path="/admin/users" element={<WithLayout roles={['admin']}><AdminUsersPage /></WithLayout>} />
            <Route path="/admin/challenges" element={<WithLayout roles={['admin']}><AdminChallengesPage /></WithLayout>} />
            <Route path="/admin/opportunities" element={<WithLayout roles={['admin']}><AdminOpportunitiesPage /></WithLayout>} />
            <Route path="/admin/categories" element={<WithLayout roles={['admin']}><AdminCategoriesPage /></WithLayout>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
