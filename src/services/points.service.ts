import { supabase, type Database } from '@/lib/supabase'

export interface PointsTransaction {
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

export interface ManualPointsRequest {
  user_id: string
  amount: number
  category: PointsTransaction['category']
  description: string
  evidence_url?: string
}

export interface PointsStatistics {
  total_earned: number
  total_redeemed: number
  current_balance: number
  pending_approvals: number
  this_month_earned: number
  this_month_redeemed: number
  by_category: Record<string, number>
}

class PointsService {
  /**
   * Get user's points transactions
   */
  async getUserTransactions(
    userId: string,
    filters?: {
      type?: PointsTransaction['transaction_type']
      category?: PointsTransaction['category']
      status?: PointsTransaction['status']
      date_from?: string
      date_to?: string
      limit?: number
      offset?: number
    }
  ): Promise<{ data: PointsTransaction[] | null; error: string | null; count?: number }> {
    try {
      let query = supabase
        .from('points_transactions')
        .select('*', { count: 'exact' })
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      // Apply filters
      if (filters?.type) {
        query = query.eq('transaction_type', filters.type)
      }

      if (filters?.category) {
        query = query.eq('category', filters.category)
      }

      if (filters?.status) {
        query = query.eq('status', filters.status)
      }

      if (filters?.date_from) {
        query = query.gte('created_at', filters.date_from)
      }

      if (filters?.date_to) {
        query = query.lte('created_at', filters.date_to)
      }

      if (filters?.limit) {
        query = query.limit(filters.limit)
      }

      if (filters?.offset) {
        query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1)
      }

      const { data, error, count } = await query

      if (error) {
        console.error('Get user transactions error:', error)
        return { data: null, error: error.message }
      }

      return { data: data as PointsTransaction[], error: null, count: count || 0 }
    } catch (error) {
      console.error('Unexpected get user transactions error:', error)
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Get all points transactions (admin/owner only)
   */
  async getAllTransactions(filters?: {
    user_id?: string
    type?: PointsTransaction['transaction_type']
    category?: PointsTransaction['category']
    status?: PointsTransaction['status']
    date_from?: string
    date_to?: string
    limit?: number
    offset?: number
  }): Promise<{ data: (PointsTransaction & { profiles: Database['public']['Tables']['profiles']['Row'] })[] | null; error: string | null; count?: number }> {
    try {
      let query = supabase
        .from('points_transactions')
        .select(`
          *,
          profiles!points_transactions_user_id_fkey (
            full_name,
            nim,
            email,
            avatar_url
          )
        `, { count: 'exact' })
        .order('created_at', { ascending: false })

      // Apply filters
      if (filters?.user_id) {
        query = query.eq('user_id', filters.user_id)
      }

      if (filters?.type) {
        query = query.eq('transaction_type', filters.type)
      }

      if (filters?.category) {
        query = query.eq('category', filters.category)
      }

      if (filters?.status) {
        query = query.eq('status', filters.status)
      }

      if (filters?.date_from) {
        query = query.gte('created_at', filters.date_from)
      }

      if (filters?.date_to) {
        query = query.lte('created_at', filters.date_to)
      }

      if (filters?.limit) {
        query = query.limit(filters.limit)
      }

      if (filters?.offset) {
        query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1)
      }

      const { data, error, count } = await query

      if (error) {
        console.error('Get all transactions error:', error)
        return { data: null, error: error.message }
      }

      return { data: data as any, error: null, count: count || 0 }
    } catch (error) {
      console.error('Unexpected get all transactions error:', error)
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Request manual points (user)
   */
  async requestManualPoints(request: ManualPointsRequest): Promise<{ success: boolean; error?: string; data?: PointsTransaction }> {
    try {
      if (request.amount <= 0) {
        return { success: false, error: 'Amount must be greater than 0' }
      }

      const { data, error } = await supabase
        .from('points_transactions')
        .insert({
          user_id: request.user_id,
          transaction_type: 'adjustment',
          amount: request.amount,
          category: request.category,
          description: request.description,
          evidence_url: request.evidence_url || null,
          status: 'pending'
        })
        .select()
        .single()

      if (error) {
        console.error('Request manual points error:', error)
        return { success: false, error: error.message }
      }

      return { success: true, data: data as PointsTransaction }
    } catch (error) {
      console.error('Unexpected request manual points error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Approve manual points request (admin/owner)
   */
  async approveManualPoints(
    transactionId: string,
    approvalNotes?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Get transaction details first
      const { data: transaction, error: fetchError } = await supabase
        .from('points_transactions')
        .select('user_id, amount, status')
        .eq('id', transactionId)
        .single()

      if (fetchError || !transaction) {
        return { success: false, error: 'Transaction not found' }
      }

      if (transaction.status !== 'pending') {
        return { success: false, error: 'Transaction is not pending' }
      }

      // Update transaction status
      const { error: updateError } = await supabase
        .from('points_transactions')
        .update({
          status: 'approved',
          approved_by: (await supabase.auth.getUser()).data.user?.id,
          approval_notes: approvalNotes || null
        })
        .eq('id', transactionId)

      if (updateError) {
        console.error('Approve manual points error:', updateError)
        return { success: false, error: updateError.message }
      }

      // Update user's total points
      const { error: pointsError } = await supabase.rpc('increment_user_points', {
        p_user_id: transaction.user_id,
        p_amount: transaction.amount
      })

      if (pointsError) {
        console.error('Increment user points error:', pointsError)
        return { success: false, error: 'Failed to update user points' }
      }

      return { success: true }
    } catch (error) {
      console.error('Unexpected approve manual points error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Reject manual points request (admin/owner)
   */
  async rejectManualPoints(
    transactionId: string,
    rejectionReason: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { data: transaction, error: fetchError } = await supabase
        .from('points_transactions')
        .select('status')
        .eq('id', transactionId)
        .single()

      if (fetchError || !transaction) {
        return { success: false, error: 'Transaction not found' }
      }

      if (transaction.status !== 'pending') {
        return { success: false, error: 'Transaction is not pending' }
      }

      const { error } = await supabase
        .from('points_transactions')
        .update({
          status: 'rejected',
          approved_by: (await supabase.auth.getUser()).data.user?.id,
          approval_notes: rejectionReason
        })
        .eq('id', transactionId)

      if (error) {
        console.error('Reject manual points error:', error)
        return { success: false, error: error.message }
      }

      return { success: true }
    } catch (error) {
      console.error('Unexpected reject manual points error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Add points directly (system use only)
   */
  async addPoints(
    userId: string,
    amount: number,
    category: PointsTransaction['category'],
    description: string,
    referenceType?: string,
    referenceId?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (amount <= 0) {
        return { success: false, error: 'Amount must be greater than 0' }
      }

      const { error: transactionError } = await supabase
        .from('points_transactions')
        .insert({
          user_id: userId,
          transaction_type: 'earn',
          amount,
          category,
          description,
          reference_type: referenceType || null,
          reference_id: referenceId || null,
          status: 'approved'
        })

      if (transactionError) {
        console.error('Add points error:', transactionError)
        return { success: false, error: transactionError.message }
      }

      const { error: pointsError } = await supabase.rpc('increment_user_points', {
        p_user_id: userId,
        p_amount: amount
      })

      if (pointsError) {
        console.error('Increment user points error:', pointsError)
        return { success: false, error: 'Failed to update user points' }
      }

      return { success: true }
    } catch (error) {
      console.error('Unexpected add points error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Deduct points (system use only)
   */
  async deductPoints(
    userId: string,
    amount: number,
    category: PointsTransaction['category'],
    description: string,
    referenceType?: string,
    referenceId?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      if (amount <= 0) {
        return { success: false, error: 'Amount must be greater than 0' }
      }

      // Check user's current points
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('total_points')
        .eq('id', userId)
        .single()

      if (profileError || !profile) {
        return { success: false, error: 'User not found' }
      }

      if (profile.total_points < amount) {
        return { success: false, error: 'Insufficient points' }
      }

      const { error: transactionError } = await supabase
        .from('points_transactions')
        .insert({
          user_id: userId,
          transaction_type: 'redeem',
          amount: -amount,
          category,
          description,
          reference_type: referenceType || null,
          reference_id: referenceId || null,
          status: 'completed'
        })

      if (transactionError) {
        console.error('Deduct points error:', transactionError)
        return { success: false, error: transactionError.message }
      }

      const { error: pointsError } = await supabase.rpc('decrement_user_points', {
        p_user_id: userId,
        p_amount: amount
      })

      if (pointsError) {
        console.error('Decrement user points error:', pointsError)
        return { success: false, error: 'Failed to update user points' }
      }

      return { success: true }
    } catch (error) {
      console.error('Unexpected deduct points error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Get user points statistics
   */
  async getUserPointsStatistics(userId: string): Promise<PointsStatistics | null> {
    try {
      const currentMonth = new Date().toISOString().slice(0, 7) // YYYY-MM

      const [
        profileResult,
        earnedResult,
        redeemedResult,
        pendingResult,
        monthlyEarnedResult,
        monthlyRedeemedResult,
        categoryResult
      ] = await Promise.all([
        // Current balance
        supabase
          .from('profiles')
          .select('total_points')
          .eq('id', userId)
          .single(),

        // Total earned
        supabase
          .from('points_transactions')
          .select('amount')
          .eq('user_id', userId)
          .eq('transaction_type', 'earn')
          .eq('status', 'approved'),

        // Total redeemed
        supabase
          .from('points_transactions')
          .select('amount')
          .eq('user_id', userId)
          .eq('transaction_type', 'redeem')
          .eq('status', 'completed'),

        // Pending approvals
        supabase
          .from('points_transactions')
          .select('id')
          .eq('user_id', userId)
          .eq('status', 'pending'),

        // This month earned
        supabase
          .from('points_transactions')
          .select('amount')
          .eq('user_id', userId)
          .eq('transaction_type', 'earn')
          .eq('status', 'approved')
          .gte('created_at', `${currentMonth}-01T00:00:00Z`)
          .lte('created_at', `${currentMonth}-31T23:59:59Z`),

        // This month redeemed
        supabase
          .from('points_transactions')
          .select('amount')
          .eq('user_id', userId)
          .eq('transaction_type', 'redeem')
          .eq('status', 'completed')
          .gte('created_at', `${currentMonth}-01T00:00:00Z`)
          .lte('created_at', `${currentMonth}-31T23:59:59Z`),

        // By category
        supabase
          .from('points_transactions')
          .select('category, amount')
          .eq('user_id', userId)
          .in('status', ['approved', 'completed'])
      ])

      if (profileResult.error || earnedResult.error || redeemedResult.error) {
        console.error('Get points statistics error')
        return null
      }

      const total_earned = earnedResult.data?.reduce((sum, t) => sum + t.amount, 0) || 0
      const total_redeemed = Math.abs(redeemedResult.data?.reduce((sum, t) => sum + t.amount, 0) || 0)
      const this_month_earned = monthlyEarnedResult.data?.reduce((sum, t) => sum + t.amount, 0) || 0
      const this_month_redeemed = Math.abs(monthlyRedeemedResult.data?.reduce((sum, t) => sum + t.amount, 0) || 0)

      const by_category = categoryResult.data?.reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + Math.abs(t.amount)
        return acc
      }, {} as Record<string, number>) || {}

      return {
        total_earned,
        total_redeemed,
        current_balance: profileResult.data?.total_points || 0,
        pending_approvals: pendingResult.data?.length || 0,
        this_month_earned,
        this_month_redeemed,
        by_category
      }
    } catch (error) {
      console.error('Unexpected get points statistics error:', error)
      return null
    }
  }

  /**
   * Get system points statistics (admin/owner only)
   */
  async getSystemPointsStatistics(): Promise<{
    total_users: number
    total_points_earned: number
    total_points_redeemed: number
    points_in_circulation: number
    average_points_per_user: number
    total_transactions: number
    this_month_earned: number
    this_month_redeemed: number
  } | null> {
    try {
      const currentMonth = new Date().toISOString().slice(0, 7)

      const [
        usersResult,
        totalEarnedResult,
        totalRedeemedResult,
        transactionsResult,
        monthlyEarnedResult,
        monthlyRedeemedResult
      ] = await Promise.all([
        supabase.from('profiles').select('total_points', { count: 'exact', head: true }),
        supabase
          .from('points_transactions')
          .select('amount')
          .eq('transaction_type', 'earn')
          .eq('status', 'approved'),
        supabase
          .from('points_transactions')
          .select('amount')
          .eq('transaction_type', 'redeem')
          .eq('status', 'completed'),
        supabase
          .from('points_transactions')
          .select('id', { count: 'exact', head: true }),
        supabase
          .from('points_transactions')
          .select('amount')
          .eq('transaction_type', 'earn')
          .eq('status', 'approved')
          .gte('created_at', `${currentMonth}-01T00:00:00Z`)
          .lte('created_at', `${currentMonth}-31T23:59:59Z`),
        supabase
          .from('points_transactions')
          .select('amount')
          .eq('transaction_type', 'redeem')
          .eq('status', 'completed')
          .gte('created_at', `${currentMonth}-01T00:00:00Z`)
          .lte('created_at', `${currentMonth}-31T23:59:59Z`)
      ])

      if (usersResult.error) {
        console.error('Get system points statistics error')
        return null
      }

      const total_points_earned = totalEarnedResult.data?.reduce((sum, t) => sum + t.amount, 0) || 0
      const total_points_redeemed = Math.abs(totalRedeemedResult.data?.reduce((sum, t) => sum + t.amount, 0) || 0)
      const this_month_earned = monthlyEarnedResult.data?.reduce((sum, t) => sum + t.amount, 0) || 0
      const this_month_redeemed = Math.abs(monthlyRedeemedResult.data?.reduce((sum, t) => sum + t.amount, 0) || 0)

      return {
        total_users: usersResult.count || 0,
        total_points_earned,
        total_points_redeemed,
        points_in_circulation: total_points_earned - total_points_redeemed,
        average_points_per_user: Math.round((total_points_earned - total_points_redeemed) / (usersResult.count || 1)),
        total_transactions: transactionsResult.count || 0,
        this_month_earned,
        this_month_redeemed
      }
    } catch (error) {
      console.error('Unexpected get system points statistics error:', error)
      return null
    }
  }

  /**
   * Get pending manual points requests (admin/owner)
   */
  async getPendingRequests(): Promise<{ data: (PointsTransaction & { profiles: Database['public']['Tables']['profiles']['Row'] })[] | null; error: string | null }> {
    try {
      const { data, error } = await supabase
        .from('points_transactions')
        .select(`
          *,
          profiles!points_transactions_user_id_fkey (
            full_name,
            nim,
            email,
            avatar_url
          )
        `)
        .eq('status', 'pending')
        .eq('transaction_type', 'adjustment')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Get pending requests error:', error)
        return { data: null, error: error.message }
      }

      return { data: data as any, error: null }
    } catch (error) {
      console.error('Unexpected get pending requests error:', error)
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Get points history for leaderboard
   */
  async getLeaderboard(limit: number = 10): Promise<{ data: Array<{ user: Database['public']['Tables']['profiles']['Row']; total_points: number; rank: number }> | null; error: string | null }> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, nim, avatar_url, total_points, level')
        .not('total_points', 'is', null)
        .order('total_points', { ascending: false })
        .limit(limit)

      if (error) {
        console.error('Get leaderboard error:', error)
        return { data: null, error: error.message }
      }

      const leaderboard = (data || []).map((user, index) => ({
        user,
        total_points: user.total_points || 0,
        rank: index + 1
      }))

      return { data: leaderboard, error: null }
    } catch (error) {
      console.error('Unexpected get leaderboard error:', error)
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const pointsService = new PointsService()