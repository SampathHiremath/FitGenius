import { Route, Routes } from 'react-router-dom'
import PublicLayout from './layouts/PublicLayout'
import DashboardLayout from './layouts/DashboardLayout'
import ProtectedRoute from './components/ProtectedRoute'
import LandingPage from './pages/LandingPage'
import AboutPage from './pages/AboutPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import ProfilePage from './pages/ProfilePage'
import AdminDashboardPage from './pages/AdminDashboardPage'
import ManageMembersPage from './pages/admin/ManageMembersPage'
import ManageTrainersPage from './pages/admin/ManageTrainersPage'
import ManageMembershipsPage from './pages/admin/ManageMembershipsPage'
import ManagePaymentsPage from './pages/admin/ManagePaymentsPage'
import AttendanceManagementPage from './pages/admin/AttendanceManagementPage'
import AnalyticsPage from './pages/admin/AnalyticsPage'
import TrainerDashboardPage from './pages/TrainerDashboardPage'
import AssignedMembersPage from './pages/trainer/AssignedMembersPage'
import TrainerAttendancePage from './pages/trainer/TrainerAttendancePage'
import WorkoutManagementPage from './pages/trainer/WorkoutManagementPage'
import MemberDashboardPage from './pages/MemberDashboardPage'
import FitnessProfilePage from './pages/member/FitnessProfilePage'
import MyMembershipPage from './pages/member/MyMembershipPage'
import MyAttendancePage from './pages/member/MyAttendancePage'
import MyPaymentsPage from './pages/member/MyPaymentsPage'
import MemberWorkoutsPage from './pages/member/MemberWorkoutsPage'
import ProgressTrackerPage from './pages/member/ProgressTrackerPage'
import AIStudioPage from './pages/ai/AIStudioPage'
import UnauthorizedPage from './pages/UnauthorizedPage'

export default function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password/:uid/:token" element={<ResetPasswordPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
      </Route>

      {/* Shared authenticated pages */}
      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/ai-studio" element={<AIStudioPage />} />
      </Route>

      {/* Role-protected Admin routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/members" element={<ManageMembersPage />} />
        <Route path="/admin/trainers" element={<ManageTrainersPage />} />
        <Route path="/admin/memberships" element={<ManageMembershipsPage />} />
        <Route path="/admin/payments" element={<ManagePaymentsPage />} />
        <Route path="/admin/attendance" element={<AttendanceManagementPage />} />
        <Route path="/admin/workouts" element={<WorkoutManagementPage />} />
        <Route path="/admin/analytics" element={<AnalyticsPage />} />
      </Route>

      {/* Role-protected Trainer routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['trainer']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/trainer" element={<TrainerDashboardPage />} />
        <Route path="/trainer/members" element={<AssignedMembersPage />} />
        <Route path="/trainer/attendance" element={<TrainerAttendancePage />} />
        <Route path="/trainer/workouts" element={<WorkoutManagementPage />} />
      </Route>

      {/* Role-protected Member routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['member']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/member" element={<MemberDashboardPage />} />
        <Route path="/member/fitness-profile" element={<FitnessProfilePage />} />
        <Route path="/member/membership" element={<MyMembershipPage />} />
        <Route path="/member/attendance" element={<MyAttendancePage />} />
        <Route path="/member/workouts" element={<MemberWorkoutsPage />} />
        <Route path="/member/progress" element={<ProgressTrackerPage />} />
        <Route path="/member/payments" element={<MyPaymentsPage />} />
      </Route>

      {/* Fallback */}
      <Route element={<PublicLayout />}>
        <Route path="*" element={<LandingPage />} />
      </Route>
    </Routes>
  )
}
