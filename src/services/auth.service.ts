import { supabase, type Database, type UserRole, type UserProfile } from '@/lib/supabase'

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterData {
  email: string
  password: string
  full_name: string
  nim?: string
  phone?: string
  program_studi?: string
  angkatan?: number
}

export interface AuthResponse {
  success: boolean
  message: string
  user?: UserProfile | null
  error?: string
}

class AuthService {
  /**
   * Login user with email and password
   */
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: credentials.email,
        password: credentials.password,
      })

      if (error) {
        console.error('Login error:', error)
        return {
          success: false,
          message: 'Login failed',
          error: error.message
        }
      }

      if (data.user) {
        // Get user profile with role
        const profile = await this.getUserProfile(data.user.id)

        return {
          success: true,
          message: 'Login successful',
          user: profile
        }
      }

      return {
        success: false,
        message: 'No user data returned'
      }

    } catch (error) {
      console.error('Unexpected login error:', error)
      return {
        success: false,
        message: 'An unexpected error occurred',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Register new user
   */
  async register(userData: RegisterData): Promise<AuthResponse> {
    try {
      const { data, error } = await supabase.auth.signUp({
        email: userData.email,
        password: userData.password,
        options: {
          data: {
            full_name: userData.full_name,
            nim: userData.nim,
            phone: userData.phone,
            program_studi: userData.program_studi,
            angkatan: userData.angkatan,
          }
        }
      })

      if (error) {
        console.error('Registration error:', error)
        return {
          success: false,
          message: 'Registration failed',
          error: error.message
        }
      }

      if (data.user) {
        return {
          success: true,
          message: 'Registration successful. Please check your email to verify your account.',
          user: null // User profile will be available after email verification
        }
      }

      return {
        success: false,
        message: 'No user data returned from registration'
      }

    } catch (error) {
      console.error('Unexpected registration error:', error)
      return {
        success: false,
        message: 'An unexpected error occurred during registration',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Logout current user
   */
  async logout(): Promise<{ success: boolean; message: string }> {
    try {
      const { error } = await supabase.auth.signOut()

      if (error) {
        console.error('Logout error:', error)
        return {
          success: false,
          message: 'Logout failed: ' + error.message
        }
      }

      return {
        success: true,
        message: 'Logged out successfully'
      }

    } catch (error) {
      console.error('Unexpected logout error:', error)
      return {
        success: false,
        message: 'An unexpected error occurred during logout'
      }
    }
  }

  /**
   * Get current authenticated user
   */
  async getCurrentUser(): Promise<UserProfile | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        return null
      }

      return await this.getUserProfile(user.id)

    } catch (error) {
      console.error('Get current user error:', error)
      return null
    }
  }

  /**
   * Get user profile with role information
   */
  async getUserProfile(userId: string): Promise<UserProfile | null> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          *,
          user_roles!inner(
            role
          )
        `)
        .eq('id', userId)
        .single()

      if (error) {
        console.error('Get profile error:', error)
        return null
      }

      // Combine profile and role data
      const profile: UserProfile = {
        ...data,
        role: data.user_roles.role
      }

      return profile

    } catch (error) {
      console.error('Get user profile error:', error)
      return null
    }
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, updates: Partial<Database['public']['Tables']['profiles']['Update']>): Promise<AuthResponse> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)
        .select()
        .single()

      if (error) {
        console.error('Update profile error:', error)
        return {
          success: false,
          message: 'Failed to update profile',
          error: error.message
        }
      }

      // Get updated profile with role
      const profile = await this.getUserProfile(userId)

      return {
        success: true,
        message: 'Profile updated successfully',
        user: profile
      }

    } catch (error) {
      console.error('Unexpected update profile error:', error)
      return {
        success: false,
        message: 'An unexpected error occurred while updating profile',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Reset password
   */
  async resetPassword(email: string): Promise<{ success: boolean; message: string }> {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })

      if (error) {
        console.error('Reset password error:', error)
        return {
          success: false,
          message: 'Failed to send reset password email',
        }
      }

      return {
        success: true,
        message: 'Password reset email sent. Please check your inbox.'
      }

    } catch (error) {
      console.error('Unexpected reset password error:', error)
      return {
        success: false,
        message: 'An unexpected error occurred while sending reset email'
      }
    }
  }

  /**
   * Update password
   */
  async updatePassword(newPassword: string): Promise<{ success: boolean; message: string }> {
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      })

      if (error) {
        console.error('Update password error:', error)
        return {
          success: false,
          message: 'Failed to update password',
        }
      }

      return {
        success: true,
        message: 'Password updated successfully'
      }

    } catch (error) {
      console.error('Unexpected update password error:', error)
      return {
        success: false,
        message: 'An unexpected error occurred while updating password'
      }
    }
  }

  /**
   * Check if current user has specific role
   */
  async hasRole(role: UserRole): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        return false
      }

      // Use the database function to check role
      const { data, error } = await supabase
        .rpc('get_user_role', { user_id: user.id })

      if (error) {
        console.error('Check role error:', error)
        return false
      }

      return data === role

    } catch (error) {
      console.error('Check role error:', error)
      return false
    }
  }

  /**
   * Check if current user is admin or owner
   */
  async isAdminOrOwner(): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc('is_admin_or_owner')

      if (error) {
        console.error('Check admin/owner role error:', error)
        return false
      }

      return data

    } catch (error) {
      console.error('Check admin/owner role error:', error)
      return false
    }
  }

  /**
   * Check if current user is owner
   */
  async isOwner(): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc('is_owner')

      if (error) {
        console.error('Check owner role error:', error)
        return false
      }

      return data

    } catch (error) {
      console.error('Check owner role error:', error)
      return false
    }
  }

  /**
   * Change user role (admin/owner only)
   */
  async changeUserRole(userId: string, newRole: UserRole): Promise<{ success: boolean; message: string }> {
    try {
      const { error } = await supabase.rpc('assign_user_role', {
        p_user_id: userId,
        p_role: newRole
      })

      if (error) {
        console.error('Change role error:', error)
        return {
          success: false,
          message: 'Failed to change user role',
        }
      }

      return {
        success: true,
        message: `User role changed to ${newRole} successfully`
      }

    } catch (error) {
      console.error('Unexpected change role error:', error)
      return {
        success: false,
        message: 'An unexpected error occurred while changing user role'
      }
    }
  }

  /**
   * Get user's current role
   */
  async getCurrentUserRole(): Promise<UserRole | null> {
    try {
      const { data, error } = await supabase.rpc('current_user_role')

      if (error) {
        console.error('Get current role error:', error)
        return null
      }

      return data as UserRole

    } catch (error) {
      console.error('Get current role error:', error)
      return null
    }
  }

  /**
   * Listen to auth state changes
   */
  onAuthStateChange(callback: (event: 'SIGNED_IN' | 'SIGNED_OUT' | 'TOKEN_REFRESHED', session: any) => void) {
    return supabase.auth.onAuthStateChange(callback)
  }

  /**
   * Upload avatar image
   */
  async uploadAvatar(userId: string, file: File): Promise<{ success: boolean; url?: string; error?: string }> {
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${userId}/avatar.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, {
          upsert: true,
          cacheControl: '3600'
        })

      if (uploadError) {
        console.error('Avatar upload error:', uploadError)
        return {
          success: false,
          error: 'Failed to upload avatar'
        }
      }

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName)

      // Update profile with new avatar URL
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', userId)

      if (updateError) {
        console.error('Avatar URL update error:', updateError)
        return {
          success: false,
          error: 'Failed to update avatar URL'
        }
      }

      return {
        success: true,
        url: publicUrl
      }

    } catch (error) {
      console.error('Avatar upload error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }
}

export const authService = new AuthService()