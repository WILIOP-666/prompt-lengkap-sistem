import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { authService, type UserProfile, type UserRole, type LoginCredentials, type RegisterData } from '@/services/auth.service'

interface AuthContextType {
  user: UserProfile | null
  isLoading: boolean
  isAuthenticated: boolean
  userRole: UserRole | null
  isAdmin: boolean
  isOwner: boolean
  login: (credentials: LoginCredentials) => Promise<{ success: boolean; message: string }>
  register: (userData: RegisterData) => Promise<{ success: boolean; message: string }>
  logout: () => Promise<{ success: boolean; message: string }>
  updateProfile: (updates: Partial<UserProfile>) => Promise<{ success: boolean; message: string }>
  resetPassword: (email: string) => Promise<{ success: boolean; message: string }>
  updatePassword: (newPassword: string) => Promise<{ success: boolean; message: string }>
  refreshUser: () => Promise<void>
  uploadAvatar: (file: File) => Promise<{ success: boolean; url?: string; error?: string }>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Computed values
  const isAuthenticated = !!user
  const userRole = user?.role || null
  const isAdmin = userRole === 'admin' || userRole === 'owner'
  const isOwner = userRole === 'owner'

  // Initialize auth state
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        setIsLoading(true)
        const currentUser = await authService.getCurrentUser()
        setUser(currentUser)
      } catch (error) {
        console.error('Auth initialization error:', error)
        setUser(null)
      } finally {
        setIsLoading(false)
      }
    }

    initializeAuth()

    // Listen to auth state changes
    const { data: { subscription } } = authService.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session)

        if (event === 'SIGNED_IN') {
          const currentUser = await authService.getCurrentUser()
          setUser(currentUser)
        } else if (event === 'SIGNED_OUT') {
          setUser(null)
        } else if (event === 'TOKEN_REFRESHED') {
          // Optionally refresh user data on token refresh
          const currentUser = await authService.getCurrentUser()
          setUser(currentUser)
        }
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const login = async (credentials: LoginCredentials) => {
    try {
      setIsLoading(true)
      const result = await authService.login(credentials)

      if (result.success && result.user) {
        setUser(result.user)
      }

      return {
        success: result.success,
        message: result.message
      }
    } catch (error) {
      console.error('Login error:', error)
      return {
        success: false,
        message: 'An unexpected error occurred during login'
      }
    } finally {
      setIsLoading(false)
    }
  }

  const register = async (userData: RegisterData) => {
    try {
      setIsLoading(true)
      const result = await authService.register(userData)

      return {
        success: result.success,
        message: result.message
      }
    } catch (error) {
      console.error('Register error:', error)
      return {
        success: false,
        message: 'An unexpected error occurred during registration'
      }
    } finally {
      setIsLoading(false)
    }
  }

  const logout = async () => {
    try {
      setIsLoading(true)
      const result = await authService.logout()

      if (result.success) {
        setUser(null)
      }

      return result
    } catch (error) {
      console.error('Logout error:', error)
      return {
        success: false,
        message: 'An unexpected error occurred during logout'
      }
    } finally {
      setIsLoading(false)
    }
  }

  const updateProfile = async (updates: Partial<UserProfile>) => {
    try {
      if (!user) {
        return {
          success: false,
          message: 'No user logged in'
        }
      }

      setIsLoading(true)
      const result = await authService.updateProfile(user.id, updates)

      if (result.success && result.user) {
        setUser(result.user)
      }

      return {
        success: result.success,
        message: result.message
      }
    } catch (error) {
      console.error('Update profile error:', error)
      return {
        success: false,
        message: 'An unexpected error occurred while updating profile'
      }
    } finally {
      setIsLoading(false)
    }
  }

  const resetPassword = async (email: string) => {
    try {
      const result = await authService.resetPassword(email)
      return result
    } catch (error) {
      console.error('Reset password error:', error)
      return {
        success: false,
        message: 'An unexpected error occurred while sending reset email'
      }
    }
  }

  const updatePassword = async (newPassword: string) => {
    try {
      setIsLoading(true)
      const result = await authService.updatePassword(newPassword)
      return result
    } catch (error) {
      console.error('Update password error:', error)
      return {
        success: false,
        message: 'An unexpected error occurred while updating password'
      }
    } finally {
      setIsLoading(false)
    }
  }

  const refreshUser = async () => {
    try {
      if (!user) return

      setIsLoading(true)
      const updatedUser = await authService.getUserProfile(user.id)
      setUser(updatedUser)
    } catch (error) {
      console.error('Refresh user error:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const uploadAvatar = async (file: File) => {
    try {
      if (!user) {
        return {
          success: false,
          error: 'No user logged in'
        }
      }

      setIsLoading(true)
      const result = await authService.uploadAvatar(user.id, file)

      if (result.success && result.url) {
        // Update user state with new avatar URL
        setUser(prev => prev ? { ...prev, avatar_url: result.url } : null)
      }

      return result
    } catch (error) {
      console.error('Upload avatar error:', error)
      return {
        success: false,
        error: 'An unexpected error occurred while uploading avatar'
      }
    } finally {
      setIsLoading(false)
    }
  }

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated,
    userRole,
    isAdmin,
    isOwner,
    login,
    register,
    logout,
    updateProfile,
    resetPassword,
    updatePassword,
    refreshUser,
    uploadAvatar
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

// Higher-order component for protected routes
export function withAuth<P extends object>(
  Component: React.ComponentType<P>,
  requiredRole?: UserRole
) {
  return function AuthenticatedComponent(props: P) {
    const { isAuthenticated, userRole, isLoading } = useAuth()

    if (isLoading) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
        </div>
      )
    }

    if (!isAuthenticated) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-4">Authentication Required</h2>
            <p className="text-muted-foreground mb-4">
              Please log in to access this page.
            </p>
          </div>
        </div>
      )
    }

    if (requiredRole && userRole !== requiredRole && userRole !== 'owner') {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-4">Access Denied</h2>
            <p className="text-muted-foreground mb-4">
              You don't have permission to access this page.
            </p>
          </div>
        </div>
      )
    }

    return <Component {...props} />
  }
}

// Hook for role-based access
export function useRequireRole(role: UserRole) {
  const { userRole, isAuthenticated } = useAuth()

  if (!isAuthenticated) {
    throw new Error('User not authenticated')
  }

  if (userRole !== role && userRole !== 'owner') {
    throw new Error(`User does not have required role: ${role}`)
  }

  return true
}

// Hook for admin access
export function useRequireAdmin() {
  const { isAdmin, isAuthenticated } = useAuth()

  if (!isAuthenticated) {
    throw new Error('User not authenticated')
  }

  if (!isAdmin) {
    throw new Error('Admin access required')
  }

  return true
}

// Hook for owner access
export function useRequireOwner() {
  const { isOwner, isAuthenticated } = useAuth()

  if (!isAuthenticated) {
    throw new Error('User not authenticated')
  }

  if (!isOwner) {
    throw new Error('Owner access required')
  }

  return true
}