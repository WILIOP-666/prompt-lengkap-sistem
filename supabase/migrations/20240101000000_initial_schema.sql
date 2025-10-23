-- Initial migration for Student Activity Points & NFC Attendance System
-- Create comprehensive database schema with all tables, relationships, and RLS policies

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ===============================================================================
-- 1. AUTHENTICATION & ROLES
-- ===============================================================================

-- Table for role-based access control
CREATE TABLE user_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT CHECK (role IN ('user', 'admin', 'owner')) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Function to get user role for RLS policies
CREATE OR REPLACE FUNCTION get_user_role(user_id UUID)
RETURNS TEXT AS $$
  SELECT role FROM user_roles WHERE user_roles.user_id = $1;
$$ LANGUAGE SQL SECURITY DEFINER;

-- Function to set user role (used by auth triggers)
CREATE OR REPLACE FUNCTION set_user_role()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically assign user role on signup
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION set_user_role();

-- ===============================================================================
-- 2. PROFILES & NFC CARDS
-- ===============================================================================

-- Extended user profiles for students
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nim VARCHAR(20) UNIQUE NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  program_studi VARCHAR(50),
  angkatan INTEGER,
  avatar_url TEXT,
  total_points INTEGER DEFAULT 0,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  experience_points INTEGER DEFAULT 0,
  bio TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- NFC cards physical management
CREATE TABLE nfc_cards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  card_uid VARCHAR(14) UNIQUE NOT NULL, -- 7-byte hex UID
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  card_status TEXT CHECK (card_status IN ('active', 'inactive', 'lost', 'damaged', 'unassigned')) DEFAULT 'unassigned',
  issued_date TIMESTAMPTZ,
  last_used TIMESTAMPTZ,
  assigned_by UUID REFERENCES profiles(id),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_card_uid ON nfc_cards(card_uid);
CREATE INDEX idx_card_user ON nfc_cards(user_id);
CREATE INDEX idx_card_status ON nfc_cards(card_status);

-- ===============================================================================
-- 3. CLASSES & ENROLLMENTS
-- ===============================================================================

-- Academic classes/courses
CREATE TABLE classes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_name VARCHAR(100) NOT NULL,
  course_code VARCHAR(20) UNIQUE NOT NULL,
  lecturer_id UUID REFERENCES profiles(id),
  semester VARCHAR(20),
  academic_year VARCHAR(10),
  schedule_day VARCHAR(20),
  schedule_start_time TIME,
  schedule_end_time TIME,
  room VARCHAR(50),
  capacity INTEGER,
  points_per_attendance INTEGER DEFAULT 10,
  late_tolerance_minutes INTEGER DEFAULT 15,
  minimum_attendance_percentage INTEGER DEFAULT 75,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Student enrollments in classes
CREATE TABLE class_enrollments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
  enrollment_status TEXT CHECK (enrollment_status IN ('active', 'dropped', 'completed')) DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, class_id)
);

-- Indexes for enrollments
CREATE INDEX idx_enrollments_user ON class_enrollments(user_id);
CREATE INDEX idx_enrollments_class ON class_enrollments(class_id);
CREATE INDEX idx_enrollments_status ON class_enrollments(enrollment_status);

-- ===============================================================================
-- 4. ATTENDANCE SYSTEM
-- ===============================================================================

-- Attendance records
CREATE TABLE attendance (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
  card_uid VARCHAR(14) NOT NULL,
  check_in_time TIMESTAMPTZ DEFAULT NOW(),
  location_lat DECIMAL(10,8),
  location_lng DECIMAL(11,8),
  device_id VARCHAR(100),
  status TEXT CHECK (status IN ('present', 'late', 'excused', 'absent')) DEFAULT 'present',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for attendance
CREATE INDEX idx_attendance_user ON attendance(user_id);
CREATE INDEX idx_attendance_class ON attendance(class_id);
CREATE INDEX idx_attendance_date ON attendance(check_in_time);
CREATE INDEX idx_attendance_status ON attendance(status);

-- ===============================================================================
-- 5. EVENTS & EVENT ATTENDANCE
-- ===============================================================================

-- Events (seminars, workshops, competitions, etc.)
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_name VARCHAR(100) NOT NULL,
  event_type TEXT CHECK (event_type IN ('seminar', 'workshop', 'competition', 'volunteer', 'organization', 'other')),
  description TEXT,
  organizer VARCHAR(100),
  event_date DATE,
  start_time TIME,
  end_time TIME,
  location VARCHAR(200),
  points_reward INTEGER DEFAULT 0,
  max_participants INTEGER,
  current_participants INTEGER DEFAULT 0,
  qr_code_data TEXT,
  banner_image_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Event attendance/check-ins
CREATE TABLE event_attendance (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  card_uid VARCHAR(14),
  check_in_time TIMESTAMPTZ DEFAULT NOW(),
  status TEXT CHECK (status IN ('checked_in', 'completed', 'no_show')) DEFAULT 'checked_in',
  feedback_rating INTEGER CHECK (feedback_rating BETWEEN 1 AND 5),
  feedback_comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(event_id, user_id)
);

-- ===============================================================================
-- 6. POINTS TRANSACTIONS
-- ===============================================================================

-- Points transaction ledger
CREATE TABLE points_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  transaction_type TEXT CHECK (transaction_type IN ('earn', 'redeem', 'adjustment')) NOT NULL,
  amount INTEGER NOT NULL, -- positive = earn, negative = redeem
  category TEXT CHECK (category IN ('attendance', 'event', 'achievement', 'manual', 'redemption', 'bonus', 'streak')),
  reference_type TEXT, -- 'attendance', 'event', 'merchandise', 'achievement'
  reference_id UUID,
  description TEXT,
  evidence_url TEXT,
  status TEXT CHECK (status IN ('pending', 'approved', 'rejected', 'completed')) DEFAULT 'pending',
  approved_by UUID REFERENCES profiles(id),
  approval_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for points transactions
CREATE INDEX idx_points_user ON points_transactions(user_id);
CREATE INDEX idx_points_status ON points_transactions(status);
CREATE INDEX idx_points_type ON points_transactions(transaction_type);
CREATE INDEX idx_points_category ON points_transactions(category);

-- ===============================================================================
-- 7. MERCHANDISE STORE
-- ===============================================================================

-- Merchandise categories
CREATE TABLE merchandise_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_name VARCHAR(50) NOT NULL,
  icon_url TEXT,
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Merchandise catalog
CREATE TABLE merchandise (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_id UUID REFERENCES merchandise_categories(id),
  item_name VARCHAR(100) NOT NULL,
  description TEXT,
  image_url TEXT,
  points_price INTEGER NOT NULL,
  stock_quantity INTEGER DEFAULT 0,
  max_order_per_user INTEGER DEFAULT 1,
  is_featured BOOLEAN DEFAULT FALSE,
  is_available BOOLEAN DEFAULT TRUE,
  item_type TEXT CHECK (item_type IN ('physical', 'digital', 'voucher', 'privilege')),
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Merchandise orders
CREATE TABLE merchandise_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  merchandise_id UUID REFERENCES merchandise(id) ON DELETE CASCADE,
  quantity INTEGER DEFAULT 1,
  total_points INTEGER NOT NULL,
  order_status TEXT CHECK (order_status IN ('pending', 'processing', 'ready', 'completed', 'cancelled')) DEFAULT 'pending',
  delivery_method TEXT CHECK (delivery_method IN ('pickup', 'delivery', 'digital')),
  delivery_address TEXT,
  notes TEXT,
  processed_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for merchandise
CREATE INDEX idx_merchandise_category ON merchandise(category_id);
CREATE INDEX idx_merchandise_available ON merchandise(is_available);
CREATE INDEX idx_orders_user ON merchandise_orders(user_id);
CREATE INDEX idx_orders_status ON merchandise_orders(order_status);

-- ===============================================================================
-- 8. ACHIEVEMENTS & BADGES
-- ===============================================================================

-- Achievement definitions
CREATE TABLE achievements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  achievement_name VARCHAR(100) NOT NULL,
  description TEXT,
  badge_icon_url TEXT,
  achievement_type TEXT CHECK (achievement_type IN ('attendance', 'points', 'events', 'special')),
  requirement_type TEXT, -- 'streak', 'total_points', 'event_count', 'manual'
  requirement_value INTEGER,
  points_reward INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  rarity TEXT CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')) DEFAULT 'common',
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User earned achievements
CREATE TABLE user_achievements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  achievement_id UUID REFERENCES achievements(id) ON DELETE CASCADE,
  earned_date TIMESTAMPTZ DEFAULT NOW(),
  progress INTEGER DEFAULT 0,
  is_displayed BOOLEAN DEFAULT TRUE,
  UNIQUE(user_id, achievement_id)
);

-- ===============================================================================
-- 9. NOTIFICATIONS
-- ===============================================================================

-- User notifications
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  title VARCHAR(100) NOT NULL,
  message TEXT NOT NULL,
  notification_type TEXT CHECK (notification_type IN ('info', 'success', 'warning', 'achievement', 'points', 'order')),
  reference_type TEXT,
  reference_id UUID,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for notifications
CREATE INDEX idx_notif_user ON notifications(user_id, is_read);
CREATE INDEX idx_notif_type ON notifications(notification_type);

-- ===============================================================================
-- 10. SYSTEM SETTINGS
-- ===============================================================================

-- System configuration
CREATE TABLE system_settings (
  key VARCHAR(50) PRIMARY KEY,
  value TEXT NOT NULL,
  description TEXT,
  updated_by UUID REFERENCES profiles(id),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default system settings
INSERT INTO system_settings (key, value, description) VALUES
('points_per_attendance', '10', 'Poin default per kehadiran'),
('streak_bonus_threshold', '5', 'Hari berturut-turut untuk bonus streak'),
('streak_bonus_points', '5', 'Bonus poin per streak'),
('level_up_base_xp', '100', 'Base XP untuk level 2'),
('level_up_multiplier', '1.5', 'Multiplier XP per level'),
('max_daily_attendance', '5', 'Max absensi per hari'),
('min_order_points', '50', 'Minimum poin untuk order merchandise'),
('system_name', 'Student Activity System', 'Nama sistem'),
('academic_year', '2024/2025', 'Tahun akademik default'),
('current_semester', 'Ganjil', 'Semester aktif');

-- Insert default merchandise categories
INSERT INTO merchandise_categories (category_name, display_order) VALUES
('Apparel', 1),
('Stationery', 2),
('Vouchers', 3),
('Privileges', 4),
('Exclusive', 5);

-- Insert sample achievements
INSERT INTO achievements (achievement_name, description, achievement_type, requirement_type, requirement_value, points_reward, rarity) VALUES
('First Step', 'Attend your first class', 'attendance', 'streak', 1, 10, 'common'),
('Regular Student', 'Attend 10 classes', 'attendance', 'total_points', 100, 50, 'common'),
('Point Collector', 'Earn 100 points', 'points', 'total_points', 100, 25, 'common'),
('Warming Up', '3-day attendance streak', 'attendance', 'streak', 3, 20, 'common'),
('On Fire', '7-day attendance streak', 'attendance', 'streak', 7, 100, 'rare');

-- ===============================================================================
-- 11. STORED PROCEDURES & FUNCTIONS
-- ===============================================================================

-- Function to increment user points atomically
CREATE OR REPLACE FUNCTION increment_user_points(p_user_id UUID, p_amount INTEGER)
RETURNS VOID AS $$
BEGIN
  UPDATE profiles
  SET total_points = total_points + p_amount,
      experience_points = experience_points + p_amount,
      updated_at = NOW()
  WHERE id = p_user_id;

  -- Check for level up
  UPDATE profiles
  SET level = level + 1,
      updated_at = NOW()
  WHERE id = p_user_id
    AND experience_points >= (SELECT CAST(level_up_base_xp * POWER(level_up_multiplier, level) AS INTEGER)
                              FROM system_settings
                              WHERE key = 'level_up_base_xp');
END;
$$ LANGUAGE plpgsql;

-- Function to decrement user points atomically
CREATE OR REPLACE FUNCTION decrement_user_points(p_user_id UUID, p_amount INTEGER)
RETURNS VOID AS $$
BEGIN
  -- Ensure user has enough points
  IF EXISTS (SELECT 1 FROM profiles WHERE id = p_user_id AND total_points >= p_amount) THEN
    UPDATE profiles
    SET total_points = total_points - p_amount,
        updated_at = NOW()
    WHERE id = p_user_id;
  ELSE
    RAISE EXCEPTION 'Insufficient points';
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to update attendance streak
CREATE OR REPLACE FUNCTION update_attendance_streak(p_user_id UUID)
RETURNS VOID AS $$
DECLARE
  yesterday_attended BOOLEAN;
  today_date DATE := CURRENT_DATE;
  yesterday_date DATE := CURRENT_DATE - INTERVAL '1 day';
  streak_threshold INTEGER;
BEGIN
  -- Get streak threshold from settings
  SELECT CAST(value AS INTEGER) INTO streak_threshold
  FROM system_settings
  WHERE key = 'streak_bonus_threshold';

  -- Check if user attended yesterday
  SELECT EXISTS(
    SELECT 1 FROM attendance
    WHERE user_id = p_user_id
      AND DATE(check_in_time) = yesterday_date
  ) INTO yesterday_attended;

  IF yesterday_attended THEN
    -- Continue streak
    UPDATE profiles
    SET current_streak = current_streak + 1,
        longest_streak = GREATEST(longest_streak, current_streak + 1),
        updated_at = NOW()
    WHERE id = p_user_id;

    -- Check for streak bonus
    IF (SELECT current_streak FROM profiles WHERE id = p_user_id) % streak_threshold = 0 THEN
      PERFORM increment_user_points(p_user_id,
        (SELECT CAST(value AS INTEGER) FROM system_settings WHERE key = 'streak_bonus_points')
      );
    END IF;
  ELSE
    -- Reset streak
    UPDATE profiles
    SET current_streak = 1,
        updated_at = NOW()
    WHERE id = p_user_id;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to check and award achievements
CREATE OR REPLACE FUNCTION check_achievements(p_user_id UUID)
RETURNS TABLE(achievement_id UUID, achievement_name TEXT, points_reward INTEGER) AS $$
BEGIN
  RETURN QUERY
  WITH user_stats AS (
    SELECT
      p.total_points,
      p.current_streak,
      COUNT(DISTINCT a.id) as attendance_count,
      COUNT(DISTINCT ea.event_id) as event_count
    FROM profiles p
    LEFT JOIN attendance a ON a.user_id = p.id
    LEFT JOIN event_attendance ea ON ea.user_id = p.id
    WHERE p.id = p_user_id
    GROUP BY p.id
  ),
  eligible_achievements AS (
    SELECT a.id, a.achievement_name, a.points_reward
    FROM achievements a
    WHERE a.is_active = true
      AND NOT EXISTS (
        SELECT 1 FROM user_achievements ua
        WHERE ua.user_id = p_user_id AND ua.achievement_id = a.id
      )
      AND (
        (a.requirement_type = 'total_points' AND a.requirement_value <= (SELECT total_points FROM user_stats))
        OR (a.requirement_type = 'streak' AND a.requirement_value <= (SELECT current_streak FROM user_stats))
        OR (a.requirement_type = 'event_count' AND a.requirement_value <= (SELECT event_count FROM user_stats))
      )
  )
  INSERT INTO user_achievements (user_id, achievement_id, earned_date, progress)
  SELECT p_user_id, ea.id, NOW(), 100
  FROM eligible_achievements ea
  RETURNING ea.id, ea.achievement_name, ea.points_reward;
END;
$$ LANGUAGE plpgsql;

-- ===============================================================================
-- 12. ROW LEVEL SECURITY (RLS) POLICIES
-- ===============================================================================

-- Enable RLS on all user-facing tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE nfc_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE points_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE merchandise_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_attendance ENABLE ROW LEVEL SECURITY;

-- PROFILE POLICIES
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins and owners can view all profiles" ON profiles
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'owner'))
  );

CREATE POLICY "Admins can update profiles" ON profiles
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Owners have full access to profiles" ON profiles
  FOR ALL USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'owner')
  );

-- NFC CARDS POLICIES
CREATE POLICY "Users can view own cards" ON nfc_cards
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all cards" ON nfc_cards
  FOR ALL USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'owner'))
  );

-- ATTENDANCE POLICIES
CREATE POLICY "Users can view own attendance" ON attendance
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all attendance" ON attendance
  FOR ALL USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'owner'))
  );

-- POINTS TRANSACTIONS POLICIES
CREATE POLICY "Users can view own transactions" ON points_transactions
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all transactions" ON points_transactions
  FOR ALL USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'owner'))
  );

-- MERCHANDISE POLICIES
CREATE POLICY "Everyone can view merchandise" ON merchandise
  FOR SELECT USING (is_available = true);

CREATE POLICY "Admins can manage merchandise" ON merchandise
  FOR ALL USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'owner'))
  );

-- MERCHANDISE ORDERS POLICIES
CREATE POLICY "Users can view own orders" ON merchandise_orders
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all orders" ON merchandise_orders
  FOR ALL USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'owner'))
  );

-- NOTIFICATIONS POLICIES
CREATE POLICY "Users can view own notifications" ON notifications
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own notifications" ON notifications
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Admins can manage notifications" ON notifications
  FOR ALL USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'owner'))
  );

-- ACHIEVEMENTS POLICIES
CREATE POLICY "Everyone can view achievements" ON achievements
  FOR SELECT USING (is_active = true);

CREATE POLICY "Users can view own achievements" ON user_achievements
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can manage achievements" ON achievements
  FOR ALL USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'owner'))
  );

-- CLASSES POLICIES
CREATE POLICY "Everyone can view active classes" ON classes
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage classes" ON classes
  FOR ALL USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'owner'))
  );

-- ENROLLMENTS POLICIES
CREATE POLICY "Users can view own enrollments" ON class_enrollments
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can manage enrollments" ON class_enrollments
  FOR ALL USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'owner'))
  );

-- EVENTS POLICIES
CREATE POLICY "Everyone can view active events" ON events
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage events" ON events
  FOR ALL USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'owner'))
  );

-- EVENT ATTENDANCE POLICIES
CREATE POLICY "Users can view own event attendance" ON event_attendance
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can manage event attendance" ON event_attendance
  FOR ALL USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'owner'))
  );

-- ===============================================================================
-- 13. TRIGGERS FOR AUTOMATIC UPDATES
-- ===============================================================================

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to relevant tables
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_classes_updated_at BEFORE UPDATE ON classes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_merchandise_updated_at BEFORE UPDATE ON merchandise
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON merchandise_orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_points_transactions_updated_at BEFORE UPDATE ON points_transactions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_system_settings_updated_at BEFORE UPDATE ON system_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ===============================================================================
-- 14. VIEWS FOR COMMON QUERIES
-- ===============================================================================

-- User dashboard view
CREATE VIEW user_dashboard_stats AS
SELECT
  p.id as user_id,
  p.full_name,
  p.total_points,
  p.level,
  p.current_streak,
  p.longest_streak,
  COUNT(DISTINCT a.id) as total_attendance,
  COUNT(DISTINCT CASE WHEN DATE(a.check_in_time) = CURRENT_DATE THEN a.id END) as today_attendance,
  COUNT(DISTINCT ea.event_id) as total_events,
  COUNT(DISTINCT ua.achievement_id) as total_achievements,
  COUNT(DISTINCT mo.id) as total_orders
FROM profiles p
LEFT JOIN attendance a ON a.user_id = p.id
LEFT JOIN event_attendance ea ON ea.user_id = p.id
LEFT JOIN user_achievements ua ON ua.user_id = p.id
LEFT JOIN merchandise_orders mo ON mo.user_id = p.id
GROUP BY p.id;

-- Attendance summary by class
CREATE VIEW class_attendance_summary AS
SELECT
  c.id as class_id,
  c.course_name,
  c.course_code,
  COUNT(DISTINCT ce.user_id) as enrolled_students,
  COUNT(DISTINCT a.user_id) as total_attended,
  COUNT(DISTINCT CASE WHEN DATE(a.check_in_time) = CURRENT_DATE THEN a.user_id END) as today_attended,
  ROUND(
    (COUNT(DISTINCT a.user_id)::decimal / NULLIF(COUNT(DISTINCT ce.user_id), 0)) * 100,
    2
  ) as attendance_rate
FROM classes c
LEFT JOIN class_enrollments ce ON ce.class_id = c.id AND ce.enrollment_status = 'active'
LEFT JOIN attendance a ON a.class_id = c.id
WHERE c.is_active = true
GROUP BY c.id;

-- Leaderboard view
CREATE VIEW points_leaderboard AS
SELECT
  p.id,
  p.full_name,
  p.nim,
  p.program_studi,
  p.angkatan,
  p.total_points,
  p.level,
  p.current_streak,
  RANK() OVER (ORDER BY p.total_points DESC) as overall_rank,
  RANK() OVER (PARTITION BY p.program_studi ORDER BY p.total_points DESC) as program_rank,
  RANK() OVER (PARTITION BY p.angkatan ORDER BY p.total_points DESC) as batch_rank
FROM profiles p
ORDER BY p.total_points DESC;

-- Points economy view
CREATE VIEW points_economy_summary AS
SELECT
  COALESCE(SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END), 0) as total_earned,
  COALESCE(SUM(CASE WHEN amount < 0 THEN ABS(amount) ELSE 0 END), 0) as total_redeemed,
  COALESCE(SUM(amount), 0) as net_balance,
  COUNT(DISTINCT user_id) as active_users,
  COUNT(CASE WHEN transaction_type = 'earn' THEN 1 END) as earn_transactions,
  COUNT(CASE WHEN transaction_type = 'redeem' THEN 1 END) as redeem_transactions
FROM points_transactions
WHERE status = 'completed';