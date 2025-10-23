import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, message: 'Authorization header required' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    )

    // Get current user
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
    if (authError || !user) {
      return new Response(
        JSON.stringify({ success: false, message: 'Invalid authentication' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const {
      merchandise_id,
      quantity = 1,
      delivery_method = 'pickup',
      delivery_address = '',
      notes = ''
    } = await req.json()

    // Validate required fields
    if (!merchandise_id) {
      return new Response(
        JSON.stringify({ success: false, message: 'Merchandise ID is required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    if (quantity <= 0) {
      return new Response(
        JSON.stringify({ success: false, message: 'Quantity must be greater than 0' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Start transaction
    const { data: merchandise, error: merchError } = await supabaseClient
      .from('merchandise')
      .select(`
        *,
        merchandise_categories!inner(category_name)
      `)
      .eq('id', merchandise_id)
      .single()

    if (merchError || !merchandise) {
      return new Response(
        JSON.stringify({ success: false, message: 'Item not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Check availability
    if (!merchandise.is_available) {
      return new Response(
        JSON.stringify({ success: false, message: 'Item is currently unavailable' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Check stock
    if (merchandise.stock_quantity < quantity) {
      return new Response(
        JSON.stringify({
          success: false,
          message: `Insufficient stock. Only ${merchandise.stock_quantity} items available`,
          available_stock: merchandise.stock_quantity
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Calculate total points needed
    const totalPointsNeeded = merchandise.points_price * quantity

    // Get user profile and check points
    const { data: profile, error: profileError } = await supabaseClient
      .from('profiles')
      .select('total_points')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      return new Response(
        JSON.stringify({ success: false, message: 'User profile not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    if (profile.total_points < totalPointsNeeded) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Insufficient points',
          current_points: profile.total_points,
          points_needed: totalPointsNeeded,
          points_short: totalPointsNeeded - profile.total_points
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Check max order per user
    if (merchandise.max_order_per_user > 0) {
      const { data: existingOrders } = await supabaseClient
        .from('merchandise_orders')
        .select('quantity')
        .eq('user_id', user.id)
        .eq('merchandise_id', merchandise_id)
        .in('order_status', ['pending', 'processing', 'ready', 'completed'])

      const totalOrdered = existingOrders?.reduce((sum, order) => sum + order.quantity, 0) || 0
      if (totalOrdered + quantity > merchandise.max_order_per_user) {
        return new Response(
          JSON.stringify({
            success: false,
            message: `Maximum order limit exceeded. You can only order ${merchandise.max_order_per_user} items in total`,
            max_per_user: merchandise.max_order_per_user,
            already_ordered: totalOrdered
          }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        )
      }
    }

    // Validate delivery address if delivery method is delivery
    if (delivery_method === 'delivery' && !delivery_address.trim()) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Delivery address is required for delivery method'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Create the order
    const { data: order, error: orderError } = await supabaseClient
      .from('merchandise_orders')
      .insert({
        user_id: user.id,
        merchandise_id,
        quantity,
        total_points: -totalPointsNeeded, // Negative for redemption
        delivery_method,
        delivery_address: delivery_method === 'delivery' ? delivery_address : null,
        notes: notes || null,
        order_status: 'pending'
      })
      .select(`
        *,
        merchandise!inner(item_name, image_url)
      `)
      .single()

    if (orderError) {
      console.error('Order creation error:', orderError)
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Failed to create order',
          error: orderError.message
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Create points transaction
    const { error: pointsError } = await supabaseClient
      .from('points_transactions')
      .insert({
        user_id: user.id,
        transaction_type: 'redeem',
        amount: -totalPointsNeeded,
        category: 'redemption',
        reference_type: 'merchandise',
        reference_id: order.id,
        description: `Penukaran ${merchandise.item_name} (${quantity}x)`,
        status: 'completed'
      })

    if (pointsError) {
      console.error('Points transaction error:', pointsError)
      // Rollback order if points transaction fails
      await supabaseClient
        .from('merchandise_orders')
        .delete()
        .eq('id', order.id)

      return new Response(
        JSON.stringify({
          success: false,
          message: 'Failed to process points transaction',
          error: pointsError.message
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Deduct points from user profile
    const { error: updateError } = await supabaseClient.rpc('decrement_user_points', {
      p_user_id: user.id,
      p_amount: totalPointsNeeded
    })

    if (updateError) {
      console.error('Points update error:', updateError)
      // Rollback transactions
      await supabaseClient
        .from('merchandise_orders')
        .delete()
        .eq('id', order.id)

      await supabaseClient
        .from('points_transactions')
        .delete()
        .eq('reference_id', order.id)

      return new Response(
        JSON.stringify({
          success: false,
          message: 'Failed to update user points',
          error: updateError.message
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Update merchandise stock
    const { error: stockError } = await supabaseClient
      .from('merchandise')
      .update({
        stock_quantity: merchandise.stock_quantity - quantity,
        updated_at: new Date().toISOString()
      })
      .eq('id', merchandise_id)

    if (stockError) {
      console.error('Stock update error:', stockError)
      // Log error but don't fail the order
    }

    // Create notification for user
    await supabaseClient
      .from('notifications')
      .insert({
        user_id: user.id,
        title: 'Order Successful!',
        message: `Your order for ${quantity}x ${merchandise.item_name} has been placed. Order ID: ${order.id}`,
        notification_type: 'order',
        reference_type: 'merchandise_order',
        reference_id: order.id
      })

    // Create notification for admins
    const { data: admins } = await supabaseClient
      .from('user_roles')
      .select('user_id')
      .eq('role', 'admin')

    if (admins && admins.length > 0) {
      const adminNotifications = admins.map(admin => ({
        user_id: admin.user_id,
        title: 'New Order Received',
        message: `${quantity}x ${merchandise.item_name} ordered by ${user.email}`,
        notification_type: 'order',
        reference_type: 'merchandise_order',
        reference_id: order.id
      }))

      await supabaseClient
        .from('notifications')
        .insert(adminNotifications)
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Order placed successfully',
        data: {
          order_id: order.id,
          item_name: merchandise.item_name,
          quantity,
          total_points_spent: totalPointsNeeded,
          remaining_points: profile.total_points - totalPointsNeeded,
          delivery_method,
          estimated_delivery: getEstimatedDelivery(delivery_method)
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Redeem merchandise error:', error)
    return new Response(
      JSON.stringify({
        success: false,
        message: 'An internal error occurred',
        error: error.message
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

function getEstimatedDelivery(deliveryMethod: string): string {
  switch (deliveryMethod) {
    case 'pickup':
      return 'Ready in 2-3 business days'
    case 'delivery':
      return 'Delivered in 3-5 business days'
    case 'digital':
      return 'Delivered instantly'
    default:
      return 'Processing time may vary'
  }
}