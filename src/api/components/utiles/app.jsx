import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';

// Layouts
import StudentLayout from '@/components/layout/StudentLayout';
import AdminLayout from '@/components/layout/AdminLayout';
import AdminGuard from '@/components/admin/AdminGuard';

// Student Pages
import StudentDashboard from '@/pages/StudentDashboard';
import MembershipPlans from '@/pages/MembershipPlans';
import StudentProfile from '@/pages/StudentProfile';
import StudentNotifications from '@/pages/StudentNotifications';

// Landing
import Landing from '@/pages/Landing';

// Admin Pages
import AdminLogin from '@/pages/AdminLogin';
import AdminDashboard from '@/pages/AdminDashboard';
import AdminStudents from '@/pages/AdminStudents';
import AdminPlans from '@/pages/AdminPlans';
import AdminAttendance from '@/pages/AdminAttendance';
import AdminNotifications from '@/pages/AdminNotifications';
import AdminAnalytics from '@/pages/AdminAnalytics';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background bg-mesh">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center animate-pulse">
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
          </div>
          <div className="w-8 h-8 border-3 border-primary/20 border-t-primary rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Allow admin routes if admin is authenticated via secret key
      const isAdminAuth = localStorage.getItem("admin_authenticated") === "true";
      const isAdminRoute = window.location.pathname.startsWith("/admin");
      
      if (isAdminAuth && isAdminRoute) {
        return (
          <Routes>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/students" element={<AdminStudents />} />
              <Route path="/admin/plans" element={<AdminPlans />} />
              <Route path="/admin/analytics" element={<AdminAnalytics />} />
              <Route path="/admin/attendance" element={<AdminAttendance />} />
              <Route path="/admin/notifications" element={<AdminNotifications />} />
            </Route>
            <Route path="*" element={<Landing />} />
          </Routes>
        );
      }

      return (
        <Routes>
          <Route path="*" element={<Landing />} />
        </Routes>
      );
    }
  }

  return (
    <Routes>
      {/* Student Routes */}
      <Route element={<StudentLayout />}>
        <Route path="/" element={<StudentDashboard />} />
        <Route path="/plans" element={<MembershipPlans />} />
        <Route path="/profile" element={<StudentProfile />} />
        <Route path="/notifications" element={<StudentNotifications />} />
      </Route>

      {/* Secret Admin Login */}
      <Route path="/admin-login-secret" element={<AdminLogin />} />

      {/* Admin Routes */}
      <Route element={<AdminGuard><AdminLayout /></AdminGuard>}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/students" element={<AdminStudents />} />
        <Route path="/admin/plans" element={<AdminPlans />} />
        <Route path="/admin/analytics" element={<AdminAnalytics />} />
        <Route path="/admin/attendance" element={<AdminAttendance />} />
        <Route path="/admin/notifications" element={<AdminNotifications />} />
      </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App