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
    const { user_id } = await req.json()

    if (!user_id) {
      return new Response(
        JSON.stringify({ success: false, message: 'User ID is required' }),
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

    // Get user profile with current stats
    const { data: profile, error: profileError } = await supabaseClient
      .from('profiles')
      .select('total_points, current_streak, longest_streak, level, experience_points')
      .eq('id', user_id)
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

    // Get user statistics
    const [
      attendanceResult,
      eventResult,
      userAchievementsResult
    ] = await Promise.all([
      // Total attendance count
      supabaseClient
        .from('attendance')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user_id),

      // Total event participation
      supabaseClient
        .from('event_attendance')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user_id)
        .eq('status', 'completed'),

      // Already earned achievements
      supabaseClient
        .from('user_achievements')
        .select('achievement_id')
        .eq('user_id', user_id)
    ])

    const attendanceCount = attendanceResult.count || 0
    const eventCount = eventResult.count || 0
    const earnedAchievementIds = new Set(
      userAchievementsResult.data?.map(ua => ua.achievement_id) || []
    )

    // Get active achievements
    const { data: achievements, error: achievementsError } = await supabaseClient
      .from('achievements')
      .select('*')
      .eq('is_active', true)
      .order('display_order')

    if (achievementsError) {
      console.error('Achievements fetch error:', achievementsError)
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Failed to fetch achievements'
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const newAchievements = []
    const progressUpdates = []

    for (const achievement of achievements) {
      // Skip if already earned
      if (earnedAchievementIds.has(achievement.id)) {
        continue
      }

      let earned = false
      let progress = 0
      let currentValue = 0

      // Calculate progress based on requirement type
      switch (achievement.requirement_type) {
        case 'total_points':
          currentValue = profile.total_points
          progress = Math.min(100, Math.floor((currentValue / achievement.requirement_value) * 100))
          earned = currentValue >= achievement.requirement_value
          break

        case 'streak':
          currentValue = profile.current_streak
          progress = Math.min(100, Math.floor((currentValue / achievement.requirement_value) * 100))
          earned = currentValue >= achievement.requirement_value
          break

        case 'longest_streak':
          currentValue = profile.longest_streak
          progress = Math.min(100, Math.floor((currentValue / achievement.requirement_value) * 100))
          earned = currentValue >= achievement.requirement_value
          break

        case 'attendance_count':
          currentValue = attendanceCount
          progress = Math.min(100, Math.floor((currentValue / achievement.requirement_value) * 100))
          earned = currentValue >= achievement.requirement_value
          break

        case 'event_count':
          currentValue = eventCount
          progress = Math.min(100, Math.floor((currentValue / achievement.requirement_value) * 100))
          earned = currentValue >= achievement.requirement_value
          break

        case 'level':
          currentValue = profile.level
          progress = Math.min(100, Math.floor((currentValue / achievement.requirement_value) * 100))
          earned = currentValue >= achievement.requirement_value
          break

        case 'experience_points':
          currentValue = profile.experience_points
          progress = Math.min(100, Math.floor((currentValue / achievement.requirement_value) * 100))
          earned = currentValue >= achievement.requirement_value
          break

        default:
          // Skip unknown requirement types
          continue
      }

      if (earned) {
        // Award the achievement
        const { error: insertError } = await supabaseClient
          .from('user_achievements')
          .insert({
            user_id,
            achievement_id: achievement.id,
            progress: 100,
            is_displayed: true
          })

        if (!insertError) {
          // Award bonus points if applicable
          if (achievement.points_reward > 0) {
            await supabaseClient
              .from('points_transactions')
              .insert({
                user_id,
                transaction_type: 'earn',
                amount: achievement.points_reward,
                category: 'achievement',
                reference_type: 'achievement',
                reference_id: achievement.id,
                description: `Achievement: ${achievement.achievement_name}`,
                status: 'approved'
              })

            // Update user's total points
            await supabaseClient.rpc('increment_user_points', {
              p_user_id: user_id,
              p_amount: achievement.points_reward
            })

            // Add experience points
            await supabaseClient.rpc('add_experience_and_check_level', {
              p_user_id: user_id,
              p_xp: achievement.points_reward
            })
          }

          // Create notification
          await supabaseClient
            .from('notifications')
            .insert({
              user_id,
              title: '🏆 Achievement Unlocked!',
              message: `Congratulations! You've earned "${achievement.achievement_name}"${achievement.points_reward > 0 ? ` (+${achievement.points_reward} points)` : ''}`,
              notification_type: 'achievement',
              reference_type: 'achievement',
              reference_id: achievement.id
            })

          newAchievements.push({
            ...achievement,
            earned_date: new Date().toISOString(),
            points_awarded: achievement.points_reward
          })
        }
      } else if (progress > 0) {
        // Update progress for non-earned achievements
        const { error: progressError } = await supabaseClient
          .from('user_achievements')
          .upsert({
            user_id,
            achievement_id: achievement.id,
            progress,
            is_displayed: false
          }, {
            onConflict: 'user_id,achievement_id'
          })

        if (!progressError) {
          progressUpdates.push({
            achievement_id: achievement.id,
            achievement_name: achievement.achievement_name,
            progress,
            current_value: currentValue,
            target_value: achievement.requirement_value
          })
        }
      }
    }

    // Get updated user stats
    const { data: updatedProfile } = await supabaseClient
      .from('profiles')
      .select('total_points, level, experience_points')
      .eq('id', user_id)
      .single()

    return new Response(
      JSON.stringify({
        success: true,
        message: `Achievement check completed. ${newAchievements.length} new achievements unlocked.`,
        data: {
          new_achievements: newAchievements,
          progress_updates: progressUpdates,
          user_stats: {
            total_points: updatedProfile?.total_points || profile.total_points,
            level: updatedProfile?.level || profile.level,
            experience_points: updatedProfile?.experience_points || profile.experience_points,
            current_streak: profile.current_streak,
            longest_streak: profile.longest_streak,
            attendance_count: attendanceCount,
            event_count: eventCount
          },
          summary: {
            total_achievements_checked: achievements.length,
            new_achievements_unlocked: newAchievements.length,
            total_points_awarded: newAchievements.reduce((sum, a) => sum + (a.points_awarded || 0), 0)
          }
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Check achievements error:', error)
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