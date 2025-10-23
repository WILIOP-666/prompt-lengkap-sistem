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

    // Validate required fields
    if (!card_uid || !class_id) {
      return new Response(
        JSON.stringify({ success: false, message: 'Card UID and Class ID are required' }),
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

    // 1. Find NFC card and validate
    const { data: card, error: cardError } = await supabaseClient
      .from('nfc_cards')
      .select('user_id, card_status, last_used')
      .eq('card_uid', card_uid)
      .single()

    if (cardError || !card) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Kartu NFC tidak terdaftar'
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
          message: 'Kartu tidak aktif. Status: ' + card.card_status
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // 2. Check if student is enrolled in the class
    const { data: enrollment, error: enrollmentError } = await supabaseClient
      .from('class_enrollments')
      .select(`
        user_id,
        class_id,
        enrollment_status,
        classes!inner(
          course_name,
          course_code,
          schedule_start_time,
          late_tolerance_minutes,
          points_per_attendance,
          is_active
        )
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

    if (!enrollment.classes.is_active) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Kelas tidak aktif'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // 3. Check for duplicate attendance (same day)
    const today = new Date().toISOString().split('T')[0]
    const { data: existing, error: existingError } = await supabaseClient
      .from('attendance')
      .select('id, check_in_time, status')
      .eq('user_id', card.user_id)
      .eq('class_id', class_id)
      .gte('check_in_time', `${today}T00:00:00Z`)
      .lte('check_in_time', `${today}T23:59:59Z`)
      .single()

    if (existing && !existingError) {
      return new Response(
        JSON.stringify({
          success: false,
          message: `Sudah absen hari ini pada ${new Date(existing.check_in_time).toLocaleTimeString('id-ID')}`,
          existing_attendance: existing
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // 4. Calculate attendance status (present/late)
    const now = new Date()
    const classTime = new Date(`${today}T${enrollment.classes.schedule_start_time}`)
    const toleranceMinutes = enrollment.classes.late_tolerance_minutes || 15
    const diffMinutes = (now.getTime() - classTime.getTime()) / (1000 * 60)

    let status = 'present'
    if (diffMinutes > toleranceMinutes) {
      status = 'late'
    }

    // 5. Insert attendance record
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
        status,
        notes: status === 'late' ? `Terlambat ${Math.floor(diffMinutes)} menit` : null
      })
      .select()
      .single()

    if (attendanceError) {
      console.error('Attendance insertion error:', attendanceError)
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Gagal mencatat absensi',
          error: attendanceError.message
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // 6. Auto-give points for attendance
    const pointsEarned = enrollment.classes.points_per_attendance || 10

    const { error: pointsError } = await supabaseClient
      .from('points_transactions')
      .insert({
        user_id: card.user_id,
        transaction_type: 'earn',
        amount: pointsEarned,
        category: 'attendance',
        reference_type: 'attendance',
        reference_id: attendanceRecord.id,
        description: `Kehadiran kelas ${enrollment.classes.course_name} (${enrollment.classes.course_code})`,
        status: 'approved'
      })

    if (pointsError) {
      console.error('Points insertion error:', pointsError)
      // Continue even if points allocation fails
    } else {
      // 7. Update total points
      await supabaseClient.rpc('increment_user_points', {
        p_user_id: card.user_id,
        p_amount: pointsEarned
      })

      // 8. Add experience points
      await supabaseClient.rpc('add_experience_and_check_level', {
        p_user_id: card.user_id,
        p_xp: Math.floor(pointsEarned / 2) // 50% of points as XP
      })

      // 9. Check & update streak
      await supabaseClient.rpc('update_attendance_streak', {
        p_user_id: card.user_id
      })

      // 10. Check for new achievements
      await checkAchievements(supabaseClient, card.user_id)
    }

    // 11. Update last used timestamp for NFC card
    await supabaseClient
      .from('nfc_cards')
      .update({ last_used: now.toISOString() })
      .eq('card_uid', card_uid)

    // 12. Get user info for response
    const { data: user } = await supabaseClient
      .from('profiles')
      .select('full_name, nim, total_points, level')
      .eq('id', card.user_id)
      .single()

    // 13. Create notification for user
    await supabaseClient
      .from('notifications')
      .insert({
        user_id: card.user_id,
        title: status === 'present' ? 'Absensi Berhasil' : 'Terlambat',
        message: `Anda telah absen untuk kelas ${enrollment.classes.course_name}. Status: ${status === 'present' ? 'Tepat Waktu' : `Terlambat ${Math.floor(diffMinutes)} menit`}. +${pointsEarned} poin`,
        notification_type: 'success',
        reference_type: 'attendance',
        reference_id: attendanceRecord.id
      })

    return new Response(
      JSON.stringify({
        success: true,
        message: `Absen berhasil - ${status === 'present' ? 'Tepat waktu' : `Terlambat ${Math.floor(diffMinutes)} menit`}`,
        data: {
          student_name: user.full_name,
          nim: user.nim,
          points_earned: pointsEarned,
          status,
          total_points: user.total_points,
          level: user.level,
          class_name: enrollment.classes.course_name,
          check_in_time: attendanceRecord.check_in_time
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Record attendance error:', error)
    return new Response(
      JSON.stringify({
        success: false,
        message: 'Terjadi kesalahan internal',
        error: error.message
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

async function checkAchievements(supabaseClient: any, userId: string) {
  try {
    // Get user stats
    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('total_points, current_streak')
      .eq('id', userId)
      .single()

    if (!profile) return

    // Get attendance count
    const { count: attendanceCount } = await supabaseClient
      .from('attendance')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)

    // Get event attendance count
    const { count: eventCount } = await supabaseClient
      .from('event_attendance')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('status', 'completed')

    // Get active achievements
    const { data: achievements } = await supabaseClient
      .from('achievements')
      .select('*')
      .eq('is_active', true)

    if (!achievements) return

    const newAchievements = []

    for (const achievement of achievements) {
      // Check if already earned
      const { data: existing } = await supabaseClient
        .from('user_achievements')
        .select()
        .eq('user_id', userId)
        .eq('achievement_id', achievement.id)
        .single()

      if (existing) continue

      let earned = false
      let progress = 0

      // Check achievement requirements
      if (achievement.requirement_type === 'total_points') {
        progress = Math.min(100, Math.floor((profile.total_points / achievement.requirement_value) * 100))
        earned = profile.total_points >= achievement.requirement_value
      } else if (achievement.requirement_type === 'streak') {
        progress = Math.min(100, Math.floor((profile.current_streak / achievement.requirement_value) * 100))
        earned = profile.current_streak >= achievement.requirement_value
      } else if (achievement.requirement_type === 'event_count') {
        progress = Math.min(100, Math.floor((eventCount || 0 / achievement.requirement_value) * 100))
        earned = (eventCount || 0) >= achievement.requirement_value
      }

      if (earned) {
        // Award achievement
        const { error: insertError } = await supabaseClient
          .from('user_achievements')
          .insert({
            user_id: userId,
            achievement_id: achievement.id,
            progress: 100,
            is_displayed: true
          })

        if (!insertError) {
          // Award points for achievement
          if (achievement.points_reward > 0) {
            await supabaseClient
              .from('points_transactions')
              .insert({
                user_id: userId,
                transaction_type: 'earn',
                amount: achievement.points_reward,
                category: 'achievement',
                reference_type: 'achievement',
                reference_id: achievement.id,
                description: `Achievement: ${achievement.achievement_name}`,
                status: 'approved'
              })

            await supabaseClient.rpc('increment_user_points', {
              p_user_id: userId,
              p_amount: achievement.points_reward
            })
          }

          // Create notification
          await supabaseClient
            .from('notifications')
            .insert({
              user_id: userId,
              title: 'Achievement Unlocked!',
              message: `Congratulations! You've earned "${achievement.achievement_name}"${achievement.points_reward > 0 ? ` (+${achievement.points_reward} points)` : ''}`,
              notification_type: 'achievement',
              reference_type: 'achievement',
              reference_id: achievement.id
            })

          newAchievements.push(achievement)
        }
      } else if (progress > 0) {
        // Update progress if not already earned
        await supabaseClient
          .from('user_achievements')
          .upsert({
            user_id: userId,
            achievement_id: achievement.id,
            progress,
            is_displayed: false
          }, {
            onConflict: 'user_id,achievement_id'
          })
      }
    }

    return newAchievements
  } catch (error) {
    console.error('Achievement check error:', error)
    return []
  }
}