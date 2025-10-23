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

    // Get authenticated user and verify admin role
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

    // Check if user is admin or owner
    const { data: userRole, error: roleError } = await supabaseClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .single()

    if (roleError || !userRole || !['admin', 'owner'].includes(userRole.role)) {
      return new Response(
        JSON.stringify({ success: false, message: 'Insufficient permissions' }),
        {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const { card_uid, student_nim, notes } = await req.json()

    if (!card_uid || !student_nim) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'card_uid and student_nim are required'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Validate card UID format (should be 14 hex characters for 7-byte UID)
    if (!/^[0-9A-F]{14}$/i.test(card_uid)) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Invalid card UID format. Must be 14 hexadecimal characters'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // 1. Check if card already exists
    const { data: existingCard, error: cardCheckError } = await supabaseClient
      .from('nfc_cards')
      .select('id, card_status, user_id')
      .eq('card_uid', card_uid)
      .single()

    if (cardCheckError && cardCheckError.code !== 'PGRST116') {
      throw cardCheckError
    }

    if (existingCard) {
      if (existingCard.card_status === 'active') {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Kartu sudah terdaftar dan aktif'
          }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        )
      } else {
        // Card exists but inactive - reactivate it
        const { error: reactivateError } = await supabaseClient
          .from('nfc_cards')
          .update({
            card_status: 'active',
            notes: notes || null,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingCard.id)

        if (reactivateError) {
          throw reactivateError
        }

        return new Response(
          JSON.stringify({
            success: true,
            message: 'Kartu berhasil diaktifkan kembali',
            card_id: existingCard.id,
            card_uid,
            card_status: 'active'
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        )
      }
    }

    // 2. Find student by NIM
    const { data: student, error: studentError } = await supabaseClient
      .from('profiles')
      .select('id, full_name, program_studi, angkatan')
      .eq('nim', student_nim)
      .single()

    if (studentError || !student) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Mahasiswa dengan NIM tersebut tidak ditemukan'
        }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // 3. Check if student already has an active card
    const { data: existingActiveCard, error: activeCardError } = await supabaseClient
      .from('nfc_cards')
      .select('id, card_uid, issued_date')
      .eq('user_id', student.id)
      .eq('card_status', 'active')
      .single()

    if (activeCardError && activeCardError.code !== 'PGRST116') {
      throw activeCardError
    }

    if (existingActiveCard) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Mahasiswa sudah memiliki kartu aktif',
          existing_card: {
            card_uid: existingActiveCard.card_uid,
            issued_date: existingActiveCard.issued_date
          }
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // 4. Deactivate any existing inactive cards for this student
    await supabaseClient
      .from('nfc_cards')
      .update({ card_status: 'inactive' })
      .eq('user_id', student.id)
      .in('card_status', ['inactive', 'lost', 'damaged'])

    // 5. Register new card
    const { data: newCard, error: registerError } = await supabaseClient
      .from('nfc_cards')
      .insert({
        card_uid,
        user_id: student.id,
        card_status: 'active',
        issued_date: new Date().toISOString(),
        assigned_by: user.id,
        notes: notes || null
      })
      .select()
      .single()

    if (registerError) {
      throw registerError
    }

    // 6. Create notification for student
    await supabaseClient
      .from('notifications')
      .insert({
        user_id: student.id,
        title: 'Kartu NFC Terdaftar',
        message: `Kartu NFC Anda (UID: ${card_uid}) telah berhasil didaftarkan. Anda sekarang dapat menggunakannya untuk absensi.`,
        notification_type: 'success',
        reference_type: 'nfc_card',
        reference_id: newCard.id
      })

    // 7. Log the registration for audit
    const { error: logError } = await supabaseClient
      .from('points_transactions')
      .insert({
        user_id: user.id, // Admin who registered
        transaction_type: 'adjustment',
        amount: 0,
        category: 'manual',
        reference_type: 'nfc_card',
        reference_id: newCard.id,
        description: `Register NFC card ${card_uid} for student ${student.full_name} (${student_nim})`,
        status: 'completed'
      })

    if (logError) {
      console.error('Audit log error:', logError)
    }

    const response = {
      success: true,
      message: 'Kartu NFC berhasil didaftarkan',
      card: {
        id: newCard.id,
        card_uid,
        card_status: 'active',
        issued_date: newCard.issued_date
      },
      student: {
        id: student.id,
        full_name: student.full_name,
        nim: student_nim,
        program_studi: student.program_studi,
        angkatan: student.angkatan
      },
      registered_by: user.id
    }

    return new Response(
      JSON.stringify(response),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('NFC card registration error:', error)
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