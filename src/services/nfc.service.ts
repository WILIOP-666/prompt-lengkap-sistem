import { supabase, type Database } from '@/lib/supabase'

export interface NFCCard {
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

export interface CreateCardData {
  card_uid: string
  notes?: string
}

export interface AssignCardData {
  card_uid: string
  user_id: string
  notes?: string
}

export interface UpdateCardData {
  card_status?: NFCCard['card_status']
  notes?: string
}

class NFCService {
  /**
   * Get all NFC cards (admin/owner only)
   */
  async getAllCards(filters?: {
    status?: NFCCard['card_status']
    user_id?: string
    search?: string
  }): Promise<{ data: NFCCard[] | null; error: string | null }> {
    try {
      let query = supabase
        .from('nfc_cards')
        .select(`
          *,
          profiles!nfc_cards_user_id_fkey (
            id,
            full_name,
            nim,
            email
          )
        `)

      // Apply filters
      if (filters?.status) {
        query = query.eq('card_status', filters.status)
      }

      if (filters?.user_id) {
        query = query.eq('user_id', filters.user_id)
      }

      if (filters?.search) {
        query = query.or(`card_uid.ilike.%${filters.search}%,profiles.full_name.ilike.%${filters.search}%,profiles.nim.ilike.%${filters.search}%`)
      }

      const { data, error } = await query.order('created_at', { ascending: false })

      if (error) {
        console.error('Get NFC cards error:', error)
        return { data: null, error: error.message }
      }

      return { data: data as NFCCard[], error: null }
    } catch (error) {
      console.error('Unexpected get NFC cards error:', error)
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Get NFC card by UID
   */
  async getCardByUID(cardUID: string): Promise<{ data: NFCCard | null; error: string | null }> {
    try {
      const { data, error } = await supabase
        .from('nfc_cards')
        .select(`
          *,
          profiles!nfc_cards_user_id_fkey (
            id,
            full_name,
            nim,
            email,
            avatar_url
          )
        `)
        .eq('card_uid', cardUID)
        .single()

      if (error) {
        console.error('Get NFC card error:', error)
        return { data: null, error: error.message }
      }

      return { data: data as NFCCard, error: null }
    } catch (error) {
      console.error('Unexpected get NFC card error:', error)
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Get cards for a specific user
   */
  async getUserCards(userId: string): Promise<{ data: NFCCard[] | null; error: string | null }> {
    try {
      const { data, error } = await supabase
        .from('nfc_cards')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Get user NFC cards error:', error)
        return { data: null, error: error.message }
      }

      return { data: data as NFCCard[], error: null }
    } catch (error) {
      console.error('Unexpected get user NFC cards error:', error)
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Create a new NFC card
   */
  async createCard(cardData: CreateCardData): Promise<{ success: boolean; data?: NFCCard; error?: string }> {
    try {
      // Validate card UID format (should be 14-character hex string for MIFARE Classic 1K)
      if (!this.isValidCardUID(cardData.card_uid)) {
        return {
          success: false,
          error: 'Invalid card UID format. Must be a 14-character hex string.'
        }
      }

      // Check if card already exists
      const { data: existingCard } = await supabase
        .from('nfc_cards')
        .select('id')
        .eq('card_uid', cardData.card_uid)
        .single()

      if (existingCard) {
        return {
          success: false,
          error: 'Card with this UID already exists'
        }
      }

      const { data, error } = await supabase
        .from('nfc_cards')
        .insert({
          card_uid: cardData.card_uid.toUpperCase(),
          notes: cardData.notes || null,
          card_status: 'unassigned'
        })
        .select()
        .single()

      if (error) {
        console.error('Create NFC card error:', error)
        return { success: false, error: error.message }
      }

      return { success: true, data: data as NFCCard }
    } catch (error) {
      console.error('Unexpected create NFC card error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Assign NFC card to user
   */
  async assignCard(assignData: AssignCardData): Promise<{ success: boolean; error?: string }> {
    try {
      // Check if card exists and is unassigned
      const { data: card, error: cardError } = await supabase
        .from('nfc_cards')
        .select('id, card_status, user_id')
        .eq('card_uid', assignData.card_uid)
        .single()

      if (cardError || !card) {
        return { success: false, error: 'Card not found' }
      }

      if (card.card_status !== 'unassigned' && card.user_id) {
        return { success: false, error: 'Card is already assigned to another user' }
      }

      // Check if user exists
      const { data: user, error: userError } = await supabase
        .from('profiles')
        .select('id, full_name')
        .eq('id', assignData.user_id)
        .single()

      if (userError || !user) {
        return { success: false, error: 'User not found' }
      }

      const { error } = await supabase
        .from('nfc_cards')
        .update({
          user_id: assignData.user_id,
          card_status: 'active',
          issued_date: new Date().toISOString(),
          assigned_by: (await supabase.auth.getUser()).data.user?.id,
          notes: assignData.notes || null
        })
        .eq('card_uid', assignData.card_uid)

      if (error) {
        console.error('Assign NFC card error:', error)
        return { success: false, error: error.message }
      }

      return { success: true }
    } catch (error) {
      console.error('Unexpected assign NFC card error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Update NFC card status
   */
  async updateCard(cardUID: string, updateData: UpdateCardData): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('nfc_cards')
        .update(updateData)
        .eq('card_uid', cardUID)

      if (error) {
        console.error('Update NFC card error:', error)
        return { success: false, error: error.message }
      }

      return { success: true }
    } catch (error) {
      console.error('Unexpected update NFC card error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Unassign NFC card from user
   */
  async unassignCard(cardUID: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('nfc_cards')
        .update({
          user_id: null,
          card_status: 'unassigned',
          issued_date: null,
          assigned_by: null,
          notes: 'Card unassigned by admin'
        })
        .eq('card_uid', cardUID)

      if (error) {
        console.error('Unassign NFC card error:', error)
        return { success: false, error: error.message }
      }

      return { success: true }
    } catch (error) {
      console.error('Unexpected unassign NFC card error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Delete NFC card
   */
  async deleteCard(cardUID: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('nfc_cards')
        .delete()
        .eq('card_uid', cardUID)

      if (error) {
        console.error('Delete NFC card error:', error)
        return { success: false, error: error.message }
      }

      return { success: true }
    } catch (error) {
      console.error('Unexpected delete NFC card error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Bulk import NFC cards from CSV data
   */
  async bulkImportCards(cardUIDs: string[]): Promise<{ success: boolean; imported: number; errors: string[] }> {
    const errors: string[] = []
    let imported = 0

    for (const cardUID of cardUIDs) {
      try {
        const result = await this.createCard({ card_uid: cardUID.trim() })
        if (result.success) {
          imported++
        } else {
          errors.push(`${cardUID}: ${result.error}`)
        }
      } catch (error) {
        errors.push(`${cardUID}: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

    return {
      success: errors.length === 0,
      imported,
      errors
    }
  }

  /**
   * Update card last used timestamp
   */
  async updateLastUsed(cardUID: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('nfc_cards')
        .update({
          last_used: new Date().toISOString()
        })
        .eq('card_uid', cardUID)

      if (error) {
        console.error('Update last used error:', error)
        return { success: false, error: error.message }
      }

      return { success: true }
    } catch (error) {
      console.error('Unexpected update last used error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Get card usage statistics
   */
  async getCardStatistics(): Promise<{
    total: number
    active: number
    inactive: number
    lost: number
    damaged: number
    unassigned: number
    usedToday: number
  } | null> {
    try {
      const [totalResult, statusResult, usedTodayResult] = await Promise.all([
        supabase.from('nfc_cards').select('id', { count: 'exact', head: true }),
        supabase
          .from('nfc_cards')
          .select('card_status')
          .not('card_status', 'is', null),
        supabase
          .from('nfc_cards')
          .select('id', { count: 'exact', head: true })
          .gte('last_used', new Date().toISOString().split('T')[0] + 'T00:00:00Z')
      ])

      if (totalResult.error || statusResult.error || usedTodayResult.error) {
        console.error('Get card statistics error')
        return null
      }

      const statusCounts = statusResult.data?.reduce((acc, card) => {
        acc[card.card_status] = (acc[card.card_status] || 0) + 1
        return acc
      }, {} as Record<string, number>) || {}

      return {
        total: totalResult.count || 0,
        active: statusCounts.active || 0,
        inactive: statusCounts.inactive || 0,
        lost: statusCounts.lost || 0,
        damaged: statusCounts.damaged || 0,
        unassigned: statusCounts.unassigned || 0,
        usedToday: usedTodayResult.count || 0
      }
    } catch (error) {
      console.error('Unexpected get card statistics error:', error)
      return null
    }
  }

  /**
   * Validate card UID format (MIFARE Classic 1K format)
   */
  private isValidCardUID(cardUID: string): boolean {
    // Remove any non-hex characters and convert to uppercase
    const cleanUID = cardUID.replace(/[^0-9A-Fa-f]/g, '').toUpperCase()

    // Check if it's a valid hex string of appropriate length
    // MIFARE Classic 1K has 7-byte UID = 14 hex characters
    return /^[0-9A-F]{14}$/.test(cleanUID)
  }

  /**
   * Format card UID for display
   */
  formatCardUID(cardUID: string): string {
    // Format as "XX:XX:XX:XX:XX:XX:XX" for better readability
    const clean = cardUID.replace(/[^0-9A-Fa-f]/g, '').toUpperCase()
    return clean.match(/.{2}/g)?.join(':') || clean
  }

  /**
   * Sanitize card UID (remove formatting)
   */
  sanitizeCardUID(cardUID: string): string {
    return cardUID.replace(/[^0-9A-Fa-f]/g, '').toUpperCase()
  }
}

export const nfcService = new NFCService()