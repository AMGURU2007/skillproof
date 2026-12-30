import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import LoadingSpinner from './components/LoadingSpinner';

// Route-level code splitting for fast initial load
const LandingPage = lazy(() => import('./pages/LandingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));

const StudentDashboard = lazy(() => import('./pages/StudentDashboard'));
const StudentProfilePage = lazy(() => import('./pages/StudentProfilePage'));
const ChallengesPage = lazy(() => import('./pages/ChallengesPage'));
const ChallengeDetailPage = lazy(() => import('./pages/ChallengeDetailPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const SubmissionsPage = lazy(() => import('./pages/SubmissionsPage'));
const SubmissionDetailPage = lazy(() => import('./pages/SubmissionDetailPage'));
const SkillProfilePage = lazy(() => import('./pages/SkillProfilePage'));
const SkillGapPage = lazy(() => import('./pages/SkillGapPage'));
const OpportunitiesPage = lazy(() => import('./pages/OpportunitiesPage'));

const MentorDashboard = lazy(() => import('./pages/MentorDashboard'));
const MentorReviewPage = lazy(() => import('./pages/MentorReviewPage'));
const MentorStudentsPage = lazy(() => import('./pages/MentorStudentsPage'));

const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminUsersPage = lazy(() => import('./pages/AdminUsersPage'));
const AdminChallengesPage = lazy(() => import('./pages/AdminChallengesPage'));
const AdminOpportunitiesPage = lazy(() => import('./pages/AdminOpportunitiesPage'));
const AdminCategoriesPage = lazy(() => import('./pages/AdminCategoriesPage'));

function PageFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-theme-main">
      <LoadingSpinner label="Loading workspace..." />
    </div>
  );
}

function WithLayout({ roles, children }) {
  return (
    <ProtectedRoute roles={roles}>
      <DashboardLayout>
        <Suspense fallback={<PageFallback />}>{children}</Suspense>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              {/* Public Lobby & Auth */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Student */}
              <Route path="/student/dashboard" element={<WithLayout roles={['student']}><StudentDashboard /></WithLayout>} />
              <Route path="/dashboard" element={<WithLayout roles={['student']}><StudentDashboard /></WithLayout>} />
              <Route path="/profile" element={<WithLayout roles={['student']}><StudentProfilePage /></WithLayout>} />
              <Route path="/submissions" element={<WithLayout roles={['student']}><SubmissionsPage /></WithLayout>} />
              <Route path="/skills" element={<WithLayout roles={['student']}><SkillProfilePage /></WithLayout>} />
              <Route path="/skill-gaps" element={<WithLayout roles={['student']}><SkillGapPage /></WithLayout>} />
              <Route path="/opportunities" element={<WithLayout roles={['student']}><OpportunitiesPage /></WithLayout>} />

              {/* Shared authenticated views */}
              <Route path="/challenges" element={<WithLayout roles={['student', 'mentor', 'admin']}><ChallengesPage /></WithLayout>} />
              <Route path="/challenges/:id" element={<WithLayout roles={['student', 'mentor', 'admin']}><ChallengeDetailPage /></WithLayout>} />
              <Route path="/projects" element={<WithLayout roles={['student', 'mentor', 'admin']}><ProjectsPage /></WithLayout>} />
              <Route path="/submissions/:id" element={<WithLayout roles={['student', 'mentor', 'admin']}><SubmissionDetailPage /></WithLayout>} />

              {/* Mentor */}
              <Route path="/mentor/dashboard" element={<WithLayout roles={['mentor', 'admin']}><MentorDashboard /></WithLayout>} />
              <Route path="/mentor" element={<WithLayout roles={['mentor', 'admin']}><MentorDashboard /></WithLayout>} />
              <Route path="/mentor/reviews" element={<WithLayout roles={['mentor', 'admin']}><MentorReviewPage /></WithLayout>} />
              <Route path="/mentor/students" element={<WithLayout roles={['mentor', 'admin']}><MentorStudentsPage /></WithLayout>} />

              {/* Admin */}
              <Route path="/admin/dashboard" element={<WithLayout roles={['admin']}><AdminDashboard /></WithLayout>} />
              <Route path="/admin" element={<WithLayout roles={['admin']}><AdminDashboard /></WithLayout>} />
              <Route path="/admin/users" element={<WithLayout roles={['admin']}><AdminUsersPage /></WithLayout>} />
              <Route path="/admin/challenges" element={<WithLayout roles={['admin']}><AdminChallengesPage /></WithLayout>} />
              <Route path="/admin/opportunities" element={<WithLayout roles={['admin']}><AdminOpportunitiesPage /></WithLayout>} />
              <Route path="/admin/categories" element={<WithLayout roles={['admin']}><AdminCategoriesPage /></WithLayout>} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
