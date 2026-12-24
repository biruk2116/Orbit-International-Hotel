import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { HotelConfigProvider } from './context/HotelConfigContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ROLES, STAFF_ROLES, getDefaultRouteForRole } from './config/roles';
import ToastContainer from './components/common/ToastContainer';
import LoadingSpinner from './components/common/LoadingSpinner';

import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';

// Public Pages
import HomePage from './pages/public/HomePage';
import RoomsPage from './pages/public/RoomsPage';
import RoomDetailPage from './pages/public/RoomDetailPage';
import DiningPage from './pages/public/DiningPage';
import AmenitiesPage from './pages/public/AmenitiesPage';
import ReviewsPage from './pages/public/ReviewsPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';

// Guest Dashboard Pages
import GuestDashboardPage from './pages/guest/GuestDashboardPage';
import MyBookingsPage from './pages/guest/MyBookingsPage';
import GuestDiningOrderPage from './pages/guest/GuestDiningOrderPage';
import GuestServiceRequestsPage from './pages/guest/GuestServiceRequestsPage';
import GuestProfilePage from './pages/guest/GuestProfilePage';

// Staff / Admin Portal Pages
import OverviewDashboardPage from './pages/portal/OverviewDashboardPage';
import ReceptionDeskPage from './pages/portal/ReceptionDeskPage';
import ReservationsPage from './pages/portal/ReservationsPage';
import RoomsManagementPage from './pages/portal/RoomsManagementPage';
import HousekeepingPage from './pages/portal/HousekeepingPage';
import MaintenancePage from './pages/portal/MaintenancePage';
import RestaurantOpsPage from './pages/portal/RestaurantOpsPage';
import BillingPaymentsPage from './pages/portal/BillingPaymentsPage';
import StaffManagementPage from './pages/portal/StaffManagementPage';
import GuestsDirectoryPage from './pages/portal/GuestsDirectoryPage';
import ServiceRequestsPage from './pages/portal/ServiceRequestsPage';
import ReportsAnalyticsPage from './pages/portal/ReportsAnalyticsPage';
import ReviewsModerationPage from './pages/portal/ReviewsModerationPage';
import RolesPermissionsPage from './pages/portal/RolesPermissionsPage';
import HotelPolicySettingsPage from './pages/portal/HotelPolicySettingsPage';
import ShiftOperationsPage from './pages/portal/ShiftOperationsPage';

// Dedicated Super Admin Governance Console Pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminNotificationsPage from './pages/admin/AdminNotificationsPage';
import AdminStaffPage from './pages/admin/AdminStaffPage';
import AdminRolesPage from './pages/admin/AdminRolesPage';
import AdminAccountActivityPage from './pages/admin/AdminAccountActivityPage';
import AdminHotelInfoPage from './pages/admin/AdminHotelInfoPage';
import AdminDepartmentsPage from './pages/admin/AdminDepartmentsPage';
import AdminServicesPage from './pages/admin/AdminServicesPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';
import AdminAuditLogsPage from './pages/admin/AdminAuditLogsPage';
import AdminSystemHealthPage from './pages/admin/AdminSystemHealthPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminProfilePage from './pages/admin/AdminProfilePage';

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <LoadingSpinner fullScreen label="Verifying credentials..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }
  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <HotelConfigProvider>
        <AuthProvider>
          <SocketProvider>
            <BrowserRouter>
            <Routes>
              {/* Public Guest-Facing Website */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/rooms" element={<RoomsPage />} />
                <Route path="/rooms/:id" element={<RoomDetailPage />} />
                <Route path="/dining" element={<DiningPage />} />
                <Route path="/amenities" element={<AmenitiesPage />} />
                <Route path="/reviews" element={<ReviewsPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>

              {/* Guest Authenticated Account */}
              <Route
                path="/guest"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.GUEST, ...STAFF_ROLES]}>
                    <DashboardLayout mode="guest" />
                  </ProtectedRoute>
                }
              >
                <Route index element={<GuestDashboardPage />} />
                <Route path="bookings" element={<MyBookingsPage />} />
                <Route path="dining" element={<GuestDiningOrderPage />} />
                <Route path="requests" element={<GuestServiceRequestsPage />} />
                <Route path="profile" element={<GuestProfilePage />} />
              </Route>

              {/* Dedicated Super Admin Console */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]}>
                    <DashboardLayout mode="admin" />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminDashboardPage />} />
                <Route path="notifications" element={<AdminNotificationsPage />} />
                <Route path="staff" element={<AdminStaffPage />} />
                <Route path="roles" element={<AdminRolesPage />} />
                <Route path="account-activity" element={<AdminAccountActivityPage />} />
                <Route path="hotel-info" element={<AdminHotelInfoPage />} />
                <Route path="rooms" element={<RoomsManagementPage />} />
                <Route path="departments" element={<AdminDepartmentsPage />} />
                <Route path="services" element={<AdminServicesPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
                <Route path="audit-logs" element={<AdminAuditLogsPage />} />
                <Route path="health" element={<AdminSystemHealthPage />} />
                <Route path="reports" element={<AdminReportsPage />} />
                <Route path="profile" element={<AdminProfilePage />} />
              </Route>

              {/* Role-Based Staff & Management Operations Portal */}
              <Route
                path="/portal"
                element={
                  <ProtectedRoute allowedRoles={STAFF_ROLES}>
                    <DashboardLayout mode="portal" />
                  </ProtectedRoute>
                }
              >
                <Route index element={<OverviewDashboardPage />} />
                <Route
                  path="reception"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST]}>
                      <ReceptionDeskPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="reservations"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST]}>
                      <ReservationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="rooms"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST, ROLES.HOUSEKEEPING]}>
                      <RoomsManagementPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="housekeeping"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST, ROLES.HOUSEKEEPING]}>
                      <HousekeepingPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="maintenance"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST, ROLES.HOUSEKEEPING]}>
                      <MaintenancePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="restaurant"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RESTAURANT_STAFF]}>
                      <RestaurantOpsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="billing"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST, ROLES.RESTAURANT_STAFF]}>
                      <BillingPaymentsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="service-requests"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST]}>
                      <ServiceRequestsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="guests"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST]}>
                      <GuestsDirectoryPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="staff"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER]}>
                      <StaffManagementPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="reports"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER]}>
                      <ReportsAnalyticsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="reviews"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER]}>
                      <ReviewsModerationPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="roles"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]}>
                      <RolesPermissionsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="policies"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER]}>
                      <HotelPolicySettingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="shifts"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST]}>
                      <ShiftOperationsPage />
                    </ProtectedRoute>
                  }
                />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <ToastContainer />
          </BrowserRouter>
        </SocketProvider>
      </AuthProvider>
    </HotelConfigProvider>
  </ThemeProvider>
  );
}
