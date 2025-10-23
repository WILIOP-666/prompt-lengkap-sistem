import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { useAuth } from '@/contexts/auth.context'

// Layout components
import AuthLayout from '@/components/layout/auth-layout'
import DashboardLayout from '@/components/layout/dashboard-layout'

// Auth pages
import LoginPage from '@/pages/auth/login-page'
import RegisterPage from '@/pages/auth/register-page'

// Dashboard pages (placeholders for now)
import UserDashboard from '@/pages/dashboard/user-dashboard'
import AdminDashboard from '@/pages/dashboard/admin-dashboard'
import OwnerDashboard from '@/pages/dashboard/owner-dashboard'

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
})

// Protected Route component
function ProtectedRoute({ children, requiredRole }: {
  children: React.ReactNode
  requiredRole?: 'user' | 'admin' | 'owner'
}) {
  const { isAuthenticated, userRole, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (requiredRole && userRole !== requiredRole && userRole !== 'owner') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Access Denied</h2>
          <p className="text-muted-foreground">
            You don't have permission to access this page.
          </p>
        </div>
      </div>
    )
  }

  return <>{children}</>
}

// Dashboard router based on user role
function DashboardRouter() {
  const { userRole } = useAuth()

  switch (userRole) {
    case 'owner':
      return <OwnerDashboard />
    case 'admin':
      return <AdminDashboard />
    default:
      return <UserDashboard />
  }
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Protected routes */}
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <DashboardLayout>
            <DashboardRouter />
          </DashboardLayout>
        </ProtectedRoute>
      } />

      {/* Fallback route */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      {/* Catch all route */}
      <Route path="*" element={
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-4">404</h1>
            <p className="text-muted-foreground">Page not found</p>
          </div>
        </div>
      } />
    </Routes>
  )
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <AuthLayout>
          <AppRoutes />
          <Toaster
            position="top-right"
            expand={false}
            richColors
            closeButton
          />
        </AuthLayout>
      </Router>
    </QueryClientProvider>
  )
}

export default App
