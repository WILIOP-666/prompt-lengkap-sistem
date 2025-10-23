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
    const authHeader = req.headers.get('Authorization')!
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

    // Get authenticated user
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
    if (authError || !user) {
      return new Response(
        JSON.stringify({ success: false, message: 'Unauthorized' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const { merchandise_id, quantity = 1, delivery_method, delivery_address, notes } = await req.json()

    if (!merchandise_id) {
      return new Response(
        JSON.stringify({ success: false, message: 'merchandise_id is required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // 1. Get merchandise info
    const { data: merch, error: merchError } = await supabaseClient
      .from('merchandise')
      .select(`
        *,
        merchandise_categories!inner(category_name)
      `)
      .eq('id', merchandise_id)
      .single()

    if (merchError || !merch) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Item tidak ditemukan'
        }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    if (!merch.is_available) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Item tidak tersedia'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    if (merch.stock_quantity < quantity) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Stok tidak mencukupi'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Check max order per user
    if (quantity > merch.max_order_per_user) {
      return new Response(
        JSON.stringify({
          success: false,
          message: `Maksimal order per user adalah ${merch.max_order_per_user}`
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const total_points = merch.points_price * quantity

    // 2. Check user points
    const { data: profile, error: profileError } = await supabaseClient
      .from('profiles')
      .select('total_points, full_name')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Profil pengguna tidak ditemukan'
        }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    if (profile.total_points < total_points) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Poin tidak mencukupi',
          required: total_points,
          available: profile.total_points
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // 3. Check minimum order points setting
    const { data: minOrderSetting } = await supabaseClient
      .from('system_settings')
      .select('value')
      .eq('key', 'min_order_points')
      .single()

    const minOrderPoints = minOrderSetting ? parseInt(minOrderSetting.value) : 50

    if (total_points < minOrderPoints) {
      return new Response(
        JSON.stringify({
          success: false,
          message: `Minimum poin untuk order adalah ${minOrderPoints}`
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // 4. Create order
    const { data: order, error: orderError } = await supabaseClient
      .from('merchandise_orders')
      .insert({
        user_id: user.id,
        merchandise_id,
        quantity,
        total_points,
        order_status: 'pending',
        delivery_method: delivery_method || (merch.item_type === 'digital' ? 'digital' : 'pickup'),
        delivery_address: delivery_address,
        notes
      })
      .select(`
        *,
        merchandise!inner(item_name, image_url, item_type)
      `)
      .single()

    if (orderError) {
      throw orderError
    }

    // 5. Deduct points atomically
    const { error: deductError } = await supabaseClient.rpc('decrement_user_points', {
      p_user_id: user.id,
      p_amount: total_points
    })

    if (deductError) {
      // Rollback order if points deduction fails
      await supabaseClient
        .from('merchandise_orders')
        .delete()
        .eq('id', order.id)

      return new Response(
        JSON.stringify({
          success: false,
          message: 'Gagal mendebit poin',
          error: deductError.message
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // 6. Record points transaction
    const { error: transactionError } = await supabaseClient
      .from('points_transactions')
      .insert({
        user_id: user.id,
        transaction_type: 'redeem',
        amount: -total_points,
        category: 'redemption',
        reference_type: 'merchandise',
        reference_id: order.id,
        description: `Penukaran ${merch.item_name} (${quantity}x)`,
        status: 'completed'
      })

    if (transactionError) {
      console.error('Transaction recording error:', transactionError)
    }

    // 7. Update stock
    const { error: stockError } = await supabaseClient
      .from('merchandise')
      .update({ stock_quantity: merch.stock_quantity - quantity })
      .eq('id', merchandise_id)

    if (stockError) {
      console.error('Stock update error:', stockError)
    }

    // 8. Create notification for user
    await supabaseClient
      .from('notifications')
      .insert({
        user_id: user.id,
        title: 'Order Berhasil!',
        message: `Order ${merch.item_name} Anda telah dibuat dengan total ${total_points} poin.`,
        notification_type: 'order',
        reference_type: 'merchandise_order',
        reference_id: order.id
      })

    // 9. Create notification for admins (if stock is low)
    if (merch.stock_quantity - quantity <= 10) {
      const { data: admins } = await supabaseClient
        .from('user_roles')
        .select('user_id')
        .eq('role', 'admin')

      if (admins) {
        for (const admin of admins) {
          await supabaseClient
            .from('notifications')
            .insert({
              user_id: admin.user_id,
              title: 'Stok Menipis',
              message: `Stok ${merch.item_name} tersisa ${merch.stock_quantity - quantity} items`,
              notification_type: 'warning',
              reference_type: 'merchandise',
              reference_id: merchandise_id
            })
        }
      }
    }

    const response = {
      success: true,
      message: 'Order berhasil dibuat',
      order: {
        id: order.id,
        item_name: order.merchandise.item_name,
        quantity: order.quantity,
        total_points: order.total_points,
        status: order.order_status,
        delivery_method: order.delivery_method,
        estimated_ready: '2-3 hari kerja'
      },
      remaining_points: profile.total_points - total_points
    }

    return new Response(
      JSON.stringify(response),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Merchandise redemption error:', error)
    return new Response(
      JSON.stringify({
        success: false,
        message: 'Terjadi kesalahan sistem',
        error: error.message
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})