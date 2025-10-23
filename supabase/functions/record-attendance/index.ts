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
    const { card_uid, class_id, device_id, location } = await req.json()

    if (!card_uid || !class_id) {
      return new Response(
        JSON.stringify({ success: false, message: 'card_uid and class_id are required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // 1. Find user by card UID
    const { data: card, error: cardError } = await supabaseClient
      .from('nfc_cards')
      .select('user_id, card_status')
      .eq('card_uid', card_uid)
      .single()

    if (cardError || !card) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Kartu tidak terdaftar'
        }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    if (card.card_status !== 'active') {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Kartu tidak aktif'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // 2. Check enrollment
    const { data: enrollment, error: enrollmentError } = await supabaseClient
      .from('class_enrollments')
      .select(`
        user_id,
        class_id,
        profiles!inner(full_name, nim)
      `)
      .eq('user_id', card.user_id)
      .eq('class_id', class_id)
      .eq('enrollment_status', 'active')
      .single()

    if (enrollmentError || !enrollment) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Mahasiswa tidak terdaftar di kelas ini'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // 3. Check duplicate attendance (same day)
    const today = new Date().toISOString().split('T')[0]
    const { data: existing, error: existingError } = await supabaseClient
      .from('attendance')
      .select('id')
      .eq('user_id', card.user_id)
      .eq('class_id', class_id)
      .gte('check_in_time', `${today}T00:00:00Z`)
      .lte('check_in_time', `${today}T23:59:59Z`)

    if (existingError) {
      throw existingError
    }

    if (existing && existing.length > 0) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Sudah absen hari ini'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // 4. Get class info for schedule validation
    const { data: classData, error: classError } = await supabaseClient
      .from('classes')
      .select('course_name, schedule_start_time, late_tolerance_minutes, points_per_attendance')
      .eq('id', class_id)
      .single()

    if (classError || !classData) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Kelas tidak ditemukan'
        }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // 5. Calculate attendance status (present/late)
    const now = new Date()
    const scheduleTime = new Date(`${today}T${classData.schedule_start_time}`)
    const diffMinutes = (now - scheduleTime) / 1000 / 60

    const status = diffMinutes <= classData.late_tolerance_minutes ? 'present' : 'late'

    // 6. Insert attendance record
    const { data: attendanceRecord, error: attendanceError } = await supabaseClient
      .from('attendance')
      .insert({
        user_id: card.user_id,
        class_id,
        card_uid,
        check_in_time: now.toISOString(),
        location_lat: location?.lat,
        location_lng: location?.lng,
        device_id,
        status
      })
      .select()
      .single()

    if (attendanceError) {
      throw attendanceError
    }

    // 7. Auto-give points
    const { error: pointsError } = await supabaseClient
      .from('points_transactions')
      .insert({
        user_id: card.user_id,
        transaction_type: 'earn',
        amount: classData.points_per_attendance,
        category: 'attendance',
        reference_type: 'attendance',
        reference_id: attendanceRecord.id,
        description: `Kehadiran kelas ${classData.course_name}`,
        status: 'approved'
      })

    if (pointsError) {
      throw pointsError
    }

    // 8. Update total points
    const { error: updateError } = await supabaseClient.rpc('increment_user_points', {
      p_user_id: card.user_id,
      p_amount: classData.points_per_attendance
    })

    if (updateError) {
      throw updateError
    }

    // 9. Check & update streak
    const { error: streakError } = await supabaseClient.rpc('update_attendance_streak', {
      p_user_id: card.user_id
    })

    if (streakError) {
      console.error('Streak update error:', streakError)
    }

    // 10. Check for new achievements
    const { data: newAchievements } = await supabaseClient.rpc('check_achievements', {
      p_user_id: card.user_id
    })

    // 11. Update card last used timestamp
    await supabaseClient
      .from('nfc_cards')
      .update({ last_used: now.toISOString() })
      .eq('card_uid', card_uid)

    const response = {
      success: true,
      message: `Absen berhasil - ${status === 'present' ? 'Tepat waktu' : 'Terlambat'}`,
      student_name: enrollment.profiles.full_name,
      nim: enrollment.profiles.nim,
      points_earned: classData.points_per_attendance,
      status,
      attendance_id: attendanceRecord.id,
      new_achievements: newAchievements || []
    }

    return new Response(
      JSON.stringify(response),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Attendance recording error:', error)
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