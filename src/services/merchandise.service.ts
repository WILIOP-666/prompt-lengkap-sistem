import { supabase, type Database } from '@/lib/supabase'

export interface MerchandiseCategory {
  id: string
  category_name: string
  icon_url: string | null
  display_order: number
  is_active: boolean
  created_at: string
}

export interface Merchandise {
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

export interface MerchandiseOrder {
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

export interface CreateMerchandiseData {
  category_id: string | null
  item_name: string
  description?: string
  image_url?: string
  points_price: number
  stock_quantity: number
  max_order_per_user?: number
  is_featured?: boolean
  is_available?: boolean
  item_type: Merchandise['item_type']
  display_order?: number
}

export interface CreateOrderData {
  merchandise_id: string
  quantity: number
  delivery_method: MerchandiseOrder['delivery_method']
  delivery_address?: string
  notes?: string
}

class MerchandiseService {
  /**
   * Get merchandise categories
   */
  async getCategories(): Promise<{ data: MerchandiseCategory[] | null; error: string | null }> {
    try {
      const { data, error } = await supabase
        .from('merchandise_categories')
        .select('*')
        .eq('is_active', true)
        .order('display_order')

      if (error) {
        console.error('Get categories error:', error)
        return { data: null, error: error.message }
      }

      return { data: data as MerchandiseCategory[], error: null }
    } catch (error) {
      console.error('Unexpected get categories error:', error)
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Get merchandise items with optional filters
   */
  async getMerchandise(filters?: {
    category_id?: string
    item_type?: Merchandise['item_type']
    is_available?: boolean
    is_featured?: boolean
    search?: string
    limit?: number
    offset?: number
  }): Promise<{ data: (Merchandise & { merchandise_categories?: MerchandiseCategory })[] | null; error: string | null; count?: number }> {
    try {
      let query = supabase
        .from('merchandise')
        .select(`
          *,
          merchandise_categories!inner(category_name, icon_url)
        `, { count: 'exact' })
        .order('display_order')

      // Apply filters
      if (filters?.category_id) {
        query = query.eq('category_id', filters.category_id)
      }

      if (filters?.item_type) {
        query = query.eq('item_type', filters.item_type)
      }

      if (filters?.is_available !== undefined) {
        query = query.eq('is_available', filters.is_available)
      }

      if (filters?.is_featured !== undefined) {
        query = query.eq('is_featured', filters.is_featured)
      }

      if (filters?.search) {
        query = query.or(`item_name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`)
      }

      if (filters?.limit) {
        query = query.limit(filters.limit)
      }

      if (filters?.offset) {
        query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1)
      }

      const { data, error, count } = await query

      if (error) {
        console.error('Get merchandise error:', error)
        return { data: null, error: error.message }
      }

      return { data: data as any, error: null, count: count || 0 }
    } catch (error) {
      console.error('Unexpected get merchandise error:', error)
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Get single merchandise item
   */
  async getMerchandiseItem(id: string): Promise<{ data: (Merchandise & { merchandise_categories?: MerchandiseCategory }) | null; error: string | null }> {
    try {
      const { data, error } = await supabase
        .from('merchandise')
        .select(`
          *,
          merchandise_categories!inner(category_name, icon_url)
        `)
        .eq('id', id)
        .single()

      if (error) {
        console.error('Get merchandise item error:', error)
        return { data: null, error: error.message }
      }

      return { data: data as any, error: null }
    } catch (error) {
      console.error('Unexpected get merchandise item error:', error)
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Create new merchandise item (admin/owner)
   */
  async createMerchandise(data: CreateMerchandiseData): Promise<{ success: boolean; data?: Merchandise; error?: string }> {
    try {
      const { data: result, error } = await supabase
        .from('merchandise')
        .insert({
          ...data,
          is_featured: data.is_featured || false,
          is_available: data.is_available !== undefined ? data.is_available : true,
          max_order_per_user: data.max_order_per_user || 1,
          display_order: data.display_order || 0
        })
        .select()
        .single()

      if (error) {
        console.error('Create merchandise error:', error)
        return { success: false, error: error.message }
      }

      return { success: true, data: result as Merchandise }
    } catch (error) {
      console.error('Unexpected create merchandise error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Update merchandise item (admin/owner)
   */
  async updateMerchandise(id: string, updates: Partial<CreateMerchandiseData>): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('merchandise')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)

      if (error) {
        console.error('Update merchandise error:', error)
        return { success: false, error: error.message }
      }

      return { success: true }
    } catch (error) {
      console.error('Unexpected update merchandise error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Delete merchandise item (admin/owner)
   */
  async deleteMerchandise(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('merchandise')
        .delete()
        .eq('id', id)

      if (error) {
        console.error('Delete merchandise error:', error)
        return { success: false, error: error.message }
      }

      return { success: true }
    } catch (error) {
      console.error('Unexpected delete merchandise error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Create merchandise order
   */
  async createOrder(userId: string, orderData: CreateOrderData): Promise<{ success: boolean; data?: MerchandiseOrder; error?: string }> {
    try {
      // Get merchandise item details
      const { data: merchandise, error: merchError } = await supabase
        .from('merchandise')
        .select('points_price, stock_quantity, max_order_per_user, is_available, item_name')
        .eq('id', orderData.merchandise_id)
        .single()

      if (merchError || !merchandise) {
        return { success: false, error: 'Merchandise item not found' }
      }

      if (!merchandise.is_available) {
        return { success: false, error: 'Item is not available' }
      }

      if (merchandise.stock_quantity < orderData.quantity) {
        return { success: false, error: 'Insufficient stock' }
      }

      const totalPoints = merchandise.points_price * orderData.quantity

      // Get user's current points
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('total_points')
        .eq('id', userId)
        .single()

      if (profileError || !profile) {
        return { success: false, error: 'User profile not found' }
      }

      if (profile.total_points < totalPoints) {
        return { success: false, error: 'Insufficient points' }
      }

      // Check max order per user
      if (merchandise.max_order_per_user > 0) {
        const { data: existingOrders } = await supabase
          .from('merchandise_orders')
          .select('quantity')
          .eq('user_id', userId)
          .eq('merchandise_id', orderData.merchandise_id)
          .in('order_status', ['pending', 'processing', 'ready', 'completed'])

        const totalOrdered = existingOrders?.reduce((sum, order) => sum + order.quantity, 0) || 0
        if (totalOrdered + orderData.quantity > merchandise.max_order_per_user) {
          return { success: false, error: `Maximum order limit is ${merchandise.max_order_per_user} items` }
        }
      }

      // Validate delivery address if required
      if (orderData.delivery_method === 'delivery' && !orderData.delivery_address?.trim()) {
        return { success: false, error: 'Delivery address is required for delivery method' }
      }

      // Create the order
      const { data: order, error: orderError } = await supabase
        .from('merchandise_orders')
        .insert({
          user_id: userId,
          merchandise_id: orderData.merchandise_id,
          quantity: orderData.quantity,
          total_points: -totalPoints,
          delivery_method: orderData.delivery_method,
          delivery_address: orderData.delivery_method === 'delivery' ? orderData.delivery_address : null,
          notes: orderData.notes || null,
          order_status: 'pending'
        })
        .select()
        .single()

      if (orderError) {
        console.error('Create order error:', orderError)
        return { success: false, error: orderError.message }
      }

      // Create points transaction
      const { error: pointsError } = await supabase
        .from('points_transactions')
        .insert({
          user_id: userId,
          transaction_type: 'redeem',
          amount: -totalPoints,
          category: 'redemption',
          reference_type: 'merchandise',
          reference_id: order.id,
          description: `Penukaran ${merchandise.item_name} (${orderData.quantity}x)`,
          status: 'completed'
        })

      if (pointsError) {
        console.error('Points transaction error:', pointsError)
        // Rollback order
        await supabase.from('merchandise_orders').delete().eq('id', order.id)
        return { success: false, error: 'Failed to process points transaction' }
      }

      // Update user's points
      const { error: updateError } = await supabase.rpc('decrement_user_points', {
        p_user_id: userId,
        p_amount: totalPoints
      })

      if (updateError) {
        console.error('Update user points error:', updateError)
        // Rollback transactions
        await supabase.from('merchandise_orders').delete().eq('id', order.id)
        await supabase.from('points_transactions').delete().eq('reference_id', order.id)
        return { success: false, error: 'Failed to update user points' }
      }

      // Update merchandise stock
      const { error: stockError } = await supabase
        .from('merchandise')
        .update({
          stock_quantity: merchandise.stock_quantity - orderData.quantity,
          updated_at: new Date().toISOString()
        })
        .eq('id', orderData.merchandise_id)

      if (stockError) {
        console.error('Update stock error:', stockError)
        // Log error but don't fail the order
      }

      return { success: true, data: order as MerchandiseOrder }
    } catch (error) {
      console.error('Unexpected create order error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Get user's orders
   */
  async getUserOrders(
    userId: string,
    filters?: {
      status?: MerchandiseOrder['order_status']
      limit?: number
      offset?: number
    }
  ): Promise<{ data: (MerchandiseOrder & { merchandise: Merchandise })[] | null; error: string | null; count?: number }> {
    try {
      let query = supabase
        .from('merchandise_orders')
        .select(`
          *,
          merchandise!inner(item_name, image_url, points_price)
        `, { count: 'exact' })
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (filters?.status) {
        query = query.eq('order_status', filters.status)
      }

      if (filters?.limit) {
        query = query.limit(filters.limit)
      }

      if (filters?.offset) {
        query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1)
      }

      const { data, error, count } = await query

      if (error) {
        console.error('Get user orders error:', error)
        return { data: null, error: error.message }
      }

      return { data: data as any, error: null, count: count || 0 }
    } catch (error) {
      console.error('Unexpected get user orders error:', error)
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Get all orders (admin/owner)
   */
  async getAllOrders(filters?: {
    status?: MerchandiseOrder['order_status']
    user_id?: string
    date_from?: string
    date_to?: string
    limit?: number
    offset?: number
  }): Promise<{ data: (MerchandiseOrder & { merchandise: Merchandise; profiles: Database['public']['Tables']['profiles']['Row'] })[] | null; error: string | null; count?: number }> {
    try {
      let query = supabase
        .from('merchandise_orders')
        .select(`
          *,
          merchandise!inner(item_name, image_url),
          profiles!merchandise_orders_user_id_fkey(full_name, nim, email)
        `, { count: 'exact' })
        .order('created_at', { ascending: false })

      if (filters?.status) {
        query = query.eq('order_status', filters.status)
      }

      if (filters?.user_id) {
        query = query.eq('user_id', filters.user_id)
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
        console.error('Get all orders error:', error)
        return { data: null, error: error.message }
      }

      return { data: data as any, error: null, count: count || 0 }
    } catch (error) {
      console.error('Unexpected get all orders error:', error)
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Update order status (admin/owner)
   */
  async updateOrderStatus(
    orderId: string,
    status: MerchandiseOrder['order_status'],
    processedBy?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('merchandise_orders')
        .update({
          order_status: status,
          processed_by: processedBy || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId)

      if (error) {
        console.error('Update order status error:', error)
        return { success: false, error: error.message }
      }

      return { success: true }
    } catch (error) {
      console.error('Unexpected update order status error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Cancel user order (user can cancel their own pending orders)
   */
  async cancelOrder(userId: string, orderId: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Get order details
      const { data: order, error: fetchError } = await supabase
        .from('merchandise_orders')
        .select('user_id, order_status, total_points, quantity, merchandise_id')
        .eq('id', orderId)
        .single()

      if (fetchError || !order) {
        return { success: false, error: 'Order not found' }
      }

      if (order.user_id !== userId) {
        return { success: false, error: 'You can only cancel your own orders' }
      }

      if (order.order_status !== 'pending') {
        return { success: false, error: 'Only pending orders can be cancelled' }
      }

      // Update order status
      const { error: updateError } = await supabase
        .from('merchandise_orders')
        .update({
          order_status: 'cancelled',
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId)

      if (updateError) {
        console.error('Cancel order error:', updateError)
        return { success: false, error: updateError.message }
      }

      // Refund points
      const refundPoints = Math.abs(order.total_points)

      // Create refund transaction
      const { error: pointsError } = await supabase
        .from('points_transactions')
        .insert({
          user_id: userId,
          transaction_type: 'earn',
          amount: refundPoints,
          category: 'redemption',
          reference_type: 'merchandise',
          reference_id: orderId,
          description: `Refund for cancelled order`,
          status: 'approved'
        })

      if (pointsError) {
        console.error('Refund points error:', pointsError)
        return { success: false, error: 'Failed to refund points' }
      }

      // Update user points
      const { error: updatePointsError } = await supabase.rpc('increment_user_points', {
        p_user_id: userId,
        p_amount: refundPoints
      })

      if (updatePointsError) {
        console.error('Update user points error:', updatePointsError)
        return { success: false, error: 'Failed to refund points to account' }
      }

      // Update merchandise stock
      const { error: stockError } = await supabase.rpc('increment_merchandise_stock', {
        p_merchandise_id: order.merchandise_id,
        p_quantity: order.quantity
      })

      if (stockError) {
        console.error('Update stock error:', stockError)
        // Log error but don't fail the cancellation
      }

      return { success: true }
    } catch (error) {
      console.error('Unexpected cancel order error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Get merchandise statistics (admin/owner)
   */
  async getMerchandiseStatistics(): Promise<{
    total_items: number
    total_orders: number
    total_points_redeemed: number
    low_stock_items: number
    top_selling_items: Array<{ item_name: string; total_sold: number; revenue: number }>
    orders_by_status: Record<string, number>
  } | null> {
    try {
      const [
        itemsResult,
        ordersResult,
        lowStockResult,
        topSellingResult,
        statusResult
      ] = await Promise.all([
        supabase.from('merchandise').select('id', { count: 'exact', head: true }),
        supabase.from('merchandise_orders').select('id', { count: 'exact', head: true }),
        supabase
          .from('merchandise')
          .select('item_name')
          .lt('stock_quantity', 10)
          .eq('is_available', true),
        supabase
          .from('merchandise_orders')
          .select('quantity, total_points')
          .select(`
            merchandise!inner(item_name)
          `)
          .in('order_status', ['completed']),
        supabase
          .from('merchandise_orders')
          .select('order_status')
          .select('order_status', { count: 'exact' })
      ])

      if (itemsResult.error || ordersResult.error) {
        console.error('Get merchandise statistics error')
        return null
      }

      const total_points_redeemed = topSellingResult.data?.reduce((sum, order: any) => sum + Math.abs(order.total_points), 0) || 0

      // Calculate top selling items
      const itemSales = topSellingResult.data?.reduce((acc: any, order: any) => {
        const itemName = order.merchandise?.item_name || 'Unknown'
        if (!acc[itemName]) {
          acc[itemName] = { total_sold: 0, revenue: 0 }
        }
        acc[itemName].total_sold += order.quantity
        acc[itemName].revenue += Math.abs(order.total_points)
        return acc
      }, {}) || {}

      const top_selling_items = Object.entries(itemSales)
        .map(([item_name, stats]: any) => ({ item_name, ...stats }))
        .sort((a, b) => b.total_sold - a.total_sold)
        .slice(0, 5)

      return {
        total_items: itemsResult.count || 0,
        total_orders: ordersResult.count || 0,
        total_points_redeemed,
        low_stock_items: lowStockResult.data?.length || 0,
        top_selling_items,
        orders_by_status: {} // To be implemented based on statusResult
      }
    } catch (error) {
      console.error('Unexpected get merchandise statistics error:', error)
      return null
    }
  }
}

export const merchandiseService = new MerchandiseService()