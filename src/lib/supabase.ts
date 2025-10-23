import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
})

// Type definitions for our database
export type Database = {
  public: {
    Tables: {
      user_roles: {
        Row: {
          id: string
          user_id: string
          role: 'user' | 'admin' | 'owner'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          role: 'user' | 'admin' | 'owner'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          role?: 'user' | 'admin' | 'owner'
          updated_at?: string
        }
      }
      profiles: {
        Row: {
          id: string
          nim: string | null
          full_name: string
          email: string
          phone: string | null
          program_studi: string | null
          angkatan: number | null
          avatar_url: string | null
          total_points: number
          current_streak: number
          longest_streak: number
          level: number
          experience_points: number
          bio: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          nim?: string
          full_name: string
          email: string
          phone?: string
          program_studi?: string
          angkatan?: number
          avatar_url?: string
          total_points?: number
          current_streak?: number
          longest_streak?: number
          level?: number
          experience_points?: number
          bio?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          nim?: string
          full_name?: string
          email?: string
          phone?: string
          program_studi?: string
          angkatan?: number
          avatar_url?: string
          total_points?: number
          current_streak?: number
          longest_streak?: number
          level?: number
          experience_points?: number
          bio?: string
          updated_at?: string
        }
      }
      nfc_cards: {
        Row: {
          id: string
          card_uid: string
          user_id: string | null
          card_status: 'active' | 'inactive' | 'lost' | 'damaged' | 'unassigned'
          issued_date: string | null
          last_used: string | null
          assigned_by: string | null
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          card_uid: string
          user_id?: string
          card_status?: 'active' | 'inactive' | 'lost' | 'damaged' | 'unassigned'
          issued_date?: string
          last_used?: string
          assigned_by?: string
          notes?: string
          created_at?: string
        }
        Update: {
          id?: string
          card_uid?: string
          user_id?: string
          card_status?: 'active' | 'inactive' | 'lost' | 'damaged' | 'unassigned'
          issued_date?: string
          last_used?: string
          assigned_by?: string
          notes?: string
        }
      }
      classes: {
        Row: {
          id: string
          course_name: string
          course_code: string
          lecturer_id: string | null
          semester: string | null
          academic_year: string | null
          schedule_day: string | null
          schedule_start_time: string | null
          schedule_end_time: string | null
          room: string | null
          capacity: number | null
          points_per_attendance: number
          late_tolerance_minutes: number
          minimum_attendance_percentage: number
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          course_name: string
          course_code: string
          lecturer_id?: string
          semester?: string
          academic_year?: string
          schedule_day?: string
          schedule_start_time?: string
          schedule_end_time?: string
          room?: string
          capacity?: number
          points_per_attendance?: number
          late_tolerance_minutes?: number
          minimum_attendance_percentage?: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          course_name?: string
          course_code?: string
          lecturer_id?: string
          semester?: string
          academic_year?: string
          schedule_day?: string
          schedule_start_time?: string
          schedule_end_time?: string
          room?: string
          capacity?: number
          points_per_attendance?: number
          late_tolerance_minutes?: number
          minimum_attendance_percentage?: number
          is_active?: boolean
          updated_at?: string
        }
      }
      attendance: {
        Row: {
          id: string
          user_id: string
          class_id: string
          card_uid: string
          check_in_time: string
          location_lat: number | null
          location_lng: number | null
          device_id: string | null
          status: 'present' | 'late' | 'excused' | 'absent'
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          class_id: string
          card_uid: string
          check_in_time?: string
          location_lat?: number
          location_lng?: number
          device_id?: string
          status?: 'present' | 'late' | 'excused' | 'absent'
          notes?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          class_id?: string
          card_uid?: string
          check_in_time?: string
          location_lat?: number
          location_lng?: number
          device_id?: string
          status?: 'present' | 'late' | 'excused' | 'absent'
          notes?: string
        }
      }
      events: {
        Row: {
          id: string
          event_name: string
          event_type: 'seminar' | 'workshop' | 'competition' | 'volunteer' | 'organization' | 'other'
          description: string | null
          organizer: string | null
          event_date: string | null
          start_time: string | null
          end_time: string | null
          location: string | null
          points_reward: number
          max_participants: number | null
          current_participants: number
          qr_code_data: string | null
          banner_image_url: string | null
          is_active: boolean
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          event_name: string
          event_type?: 'seminar' | 'workshop' | 'competition' | 'volunteer' | 'organization' | 'other'
          description?: string
          organizer?: string
          event_date?: string
          start_time?: string
          end_time?: string
          location?: string
          points_reward?: number
          max_participants?: number
          current_participants?: number
          qr_code_data?: string
          banner_image_url?: string
          is_active?: boolean
          created_by?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          event_name?: string
          event_type?: 'seminar' | 'workshop' | 'competition' | 'volunteer' | 'organization' | 'other'
          description?: string
          organizer?: string
          event_date?: string
          start_time?: string
          end_time?: string
          location?: string
          points_reward?: number
          max_participants?: number
          current_participants?: number
          qr_code_data?: string
          banner_image_url?: string
          is_active?: boolean
          created_by?: string
          updated_at?: string
        }
      }
      points_transactions: {
        Row: {
          id: string
          user_id: string
          transaction_type: 'earn' | 'redeem' | 'adjustment'
          amount: number
          category: 'attendance' | 'event' | 'achievement' | 'manual' | 'redemption' | 'bonus' | 'streak'
          reference_type: string | null
          reference_id: string | null
          description: string | null
          evidence_url: string | null
          status: 'pending' | 'approved' | 'rejected' | 'completed'
          approved_by: string | null
          approval_notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          transaction_type: 'earn' | 'redeem' | 'adjustment'
          amount: number
          category?: 'attendance' | 'event' | 'achievement' | 'manual' | 'redemption' | 'bonus' | 'streak'
          reference_type?: string
          reference_id?: string
          description?: string
          evidence_url?: string
          status?: 'pending' | 'approved' | 'rejected' | 'completed'
          approved_by?: string
          approval_notes?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          transaction_type?: 'earn' | 'redeem' | 'adjustment'
          amount?: number
          category?: 'attendance' | 'event' | 'achievement' | 'manual' | 'redemption' | 'bonus' | 'streak'
          reference_type?: string
          reference_id?: string
          description?: string
          evidence_url?: string
          status?: 'pending' | 'approved' | 'rejected' | 'completed'
          approved_by?: string
          approval_notes?: string
          updated_at?: string
        }
      }
      merchandise: {
        Row: {
          id: string
          category_id: string | null
          item_name: string
          description: string | null
          image_url: string | null
          points_price: number
          stock_quantity: number
          max_order_per_user: number
          is_featured: boolean
          is_available: boolean
          item_type: 'physical' | 'digital' | 'voucher' | 'privilege'
          display_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          category_id?: string
          item_name: string
          description?: string
          image_url?: string
          points_price: number
          stock_quantity?: number
          max_order_per_user?: number
          is_featured?: boolean
          is_available?: boolean
          item_type?: 'physical' | 'digital' | 'voucher' | 'privilege'
          display_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          category_id?: string
          item_name?: string
          description?: string
          image_url?: string
          points_price?: number
          stock_quantity?: number
          max_order_per_user?: number
          is_featured?: boolean
          is_available?: boolean
          item_type?: 'physical' | 'digital' | 'voucher' | 'privilege'
          display_order?: number
          updated_at?: string
        }
      }
      merchandise_orders: {
        Row: {
          id: string
          user_id: string
          merchandise_id: string
          quantity: number
          total_points: number
          order_status: 'pending' | 'processing' | 'ready' | 'completed' | 'cancelled'
          delivery_method: 'pickup' | 'delivery' | 'digital'
          delivery_address: string | null
          notes: string | null
          processed_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          merchandise_id: string
          quantity?: number
          total_points: number
          order_status?: 'pending' | 'processing' | 'ready' | 'completed' | 'cancelled'
          delivery_method?: 'pickup' | 'delivery' | 'digital'
          delivery_address?: string
          notes?: string
          processed_by?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          merchandise_id?: string
          quantity?: number
          total_points?: number
          order_status?: 'pending' | 'processing' | 'ready' | 'completed' | 'cancelled'
          delivery_method?: 'pickup' | 'delivery' | 'digital'
          delivery_address?: string
          notes?: string
          processed_by?: string
          updated_at?: string
        }
      }
      achievements: {
        Row: {
          id: string
          achievement_name: string
          description: string | null
          badge_icon_url: string | null
          achievement_type: 'attendance' | 'points' | 'events' | 'special'
          requirement_type: string | null
          requirement_value: number | null
          points_reward: number
          is_active: boolean
          rarity: 'common' | 'rare' | 'epic' | 'legendary'
          display_order: number
          created_at: string
        }
        Insert: {
          id?: string
          achievement_name: string
          description?: string
          badge_icon_url?: string
          achievement_type?: 'attendance' | 'points' | 'events' | 'special'
          requirement_type?: string
          requirement_value?: number
          points_reward?: number
          is_active?: boolean
          rarity?: 'common' | 'rare' | 'epic' | 'legendary'
          display_order?: number
          created_at?: string
        }
        Update: {
          id?: string
          achievement_name?: string
          description?: string
          badge_icon_url?: string
          achievement_type?: 'attendance' | 'points' | 'events' | 'special'
          requirement_type?: string
          requirement_value?: number
          points_reward?: number
          is_active?: boolean
          rarity?: 'common' | 'rare' | 'epic' | 'legendary'
          display_order?: number
        }
      }
      user_achievements: {
        Row: {
          id: string
          user_id: string
          achievement_id: string
          earned_date: string
          progress: number
          is_displayed: boolean
        }
        Insert: {
          id?: string
          user_id: string
          achievement_id: string
          earned_date?: string
          progress?: number
          is_displayed?: boolean
        }
        Update: {
          id?: string
          user_id?: string
          achievement_id?: string
          earned_date?: string
          progress?: number
          is_displayed?: boolean
        }
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          title: string
          message: string
          notification_type: 'info' | 'success' | 'warning' | 'achievement' | 'points' | 'order'
          reference_type: string | null
          reference_id: string | null
          is_read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          message: string
          notification_type?: 'info' | 'success' | 'warning' | 'achievement' | 'points' | 'order'
          reference_type?: string
          reference_id?: string
          is_read?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          message?: string
          notification_type?: 'info' | 'success' | 'warning' | 'achievement' | 'points' | 'order'
          reference_type?: string
          reference_id?: string
          is_read?: boolean
        }
      }
      system_settings: {
        Row: {
          key: string
          value: string
          description: string | null
          updated_by: string | null
          updated_at: string
        }
        Insert: {
          key: string
          value: string
          description?: string
          updated_by?: string
          updated_at?: string
        }
        Update: {
          key?: string
          value?: string
          description?: string
          updated_by?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_role: {
        Args: {
          user_id: string
        }
        Returns: string
      }
      is_admin_or_owner: {
        Returns: boolean
      }
      is_owner: {
        Returns: boolean
      }
      is_admin: {
        Returns: boolean
      }
      current_user_role: {
        Returns: string
      }
      increment_user_points: {
        Args: {
          p_user_id: string
          p_amount: number
        }
        Returns: void
      }
      decrement_user_points: {
        Args: {
          p_user_id: string
          p_amount: number
        }
        Returns: void
      }
      update_attendance_streak: {
        Args: {
          p_user_id: string
        }
        Returns: number
      }
      add_experience_and_check_level: {
        Args: {
          p_user_id: string
          p_xp: number
        }
        Returns: number
      }
      calculate_user_level: {
        Args: {
          p_experience_points: number
        }
        Returns: number
      }
      assign_user_role: {
        Args: {
          p_user_id: string
          p_role?: 'user' | 'admin' | 'owner'
        }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

// Helper types
export type UserRole = 'user' | 'admin' | 'owner'
export type AttendanceStatus = 'present' | 'late' | 'excused' | 'absent'
export type TransactionType = 'earn' | 'redeem' | 'adjustment'
export type OrderStatus = 'pending' | 'processing' | 'ready' | 'completed' | 'cancelled'
export type NotificationType = 'info' | 'success' | 'warning' | 'achievement' | 'points' | 'order'
export type AchievementRarity = 'common' | 'rare' | 'epic' | 'legendary'

// Profile with role
export type ProfileWithRole = Database['public']['Tables']['profiles']['Row'] & {
  role: UserRole
}

// User profile with complete info
export type UserProfile = ProfileWithRole & {
  user_roles: Database['public']['Tables']['user_roles']['Row']
}