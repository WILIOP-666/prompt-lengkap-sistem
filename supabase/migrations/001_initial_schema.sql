-- ══════════════════════════════════════════════════════════════════
-- SISTEM POIN KEGIATAN MAHASISWA & ABSENSI NFC - DATABASE SCHEMA
-- ══════════════════════════════════════════════════════════════════

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ══════════════════════════════════════════════════════════════════
-- 1. AUTHENTICATION & ROLES
-- ══════════════════════════════════════════════════════════════════

-- Tabel user_roles untuk Role-Based Access Control
CREATE TABLE IF NOT EXISTS user_roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT CHECK (role IN ('user', 'admin', 'owner')) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

-- Custom claims function untuk JWT
CREATE OR REPLACE FUNCTION get_user_role(user_id UUID)
RETURNS TEXT AS $$
    SELECT role FROM user_roles WHERE user_roles.user_id = $1;
$$ LANGUAGE SQL SECURITY DEFINER;

-- Function untuk assign role ke user
CREATE OR REPLACE FUNCTION assign_user_role(
    p_user_id UUID,
    p_role TEXT DEFAULT 'user'
)
RETURNS BOOLEAN AS $$
BEGIN
    IF p_role NOT IN ('user', 'admin', 'owner') THEN
        RAISE EXCEPTION 'Invalid role: %', p_role;
    END IF;

    INSERT INTO user_roles (user_id, role)
    VALUES (p_user_id, p_role)
    ON CONFLICT (user_id)
    DO UPDATE SET role = p_role, updated_at = NOW();

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger untuk auto-create profile dan user role saat register
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    -- Create user profile
    INSERT INTO public.profiles (id, full_name, email)
    VALUES (
        new.id,
        COALESCE(new.raw_user_meta_data->>'full_name', new.email),
        new.email
    );

    -- Assign default role as 'user'
    INSERT INTO public.user_roles (user_id, role)
    VALUES (new.id, 'user');

    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ══════════════════════════════════════════════════════════════════
-- 2. PROFILES & NFC CARDS
-- ══════════════════════════════════════════════════════════════════

-- Tabel profiles mahasiswa
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    nim VARCHAR(20) UNIQUE,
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

-- Tabel NFC cards fisik
CREATE TABLE IF NOT EXISTS nfc_cards (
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

-- Indexes untuk NFC cards
CREATE INDEX idx_card_uid ON nfc_cards(card_uid);
CREATE INDEX idx_card_user ON nfc_cards(user_id);
CREATE INDEX idx_card_status ON nfc_cards(card_status);

-- ══════════════════════════════════════════════════════════════════
-- 3. CLASSES & ENROLLMENTS
-- ══════════════════════════════════════════════════════════════════

-- Tabel mata kuliah
CREATE TABLE IF NOT EXISTS classes (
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

-- Tabel enrollment mahasiswa ke kelas
CREATE TABLE IF NOT EXISTS class_enrollments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
    enrollment_status TEXT CHECK (enrollment_status IN ('active', 'dropped', 'completed')) DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, class_id)
);

-- Indexes untuk enrollments
CREATE INDEX idx_enrollments_user ON class_enrollments(user_id);
CREATE INDEX idx_enrollments_class ON class_enrollments(class_id);
CREATE INDEX idx_enrollments_status ON class_enrollments(enrollment_status);

-- ══════════════════════════════════════════════════════════════════
-- 4. ATTENDANCE SYSTEM
-- ══════════════════════════════════════════════════════════════════

-- Tabel attendance records
CREATE TABLE IF NOT EXISTS attendance (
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

-- Indexes untuk attendance
CREATE INDEX idx_attendance_user ON attendance(user_id);
CREATE INDEX idx_attendance_class ON attendance(class_id);
CREATE INDEX idx_attendance_date ON attendance(check_in_time);
CREATE INDEX idx_attendance_status ON attendance(status);

-- ══════════════════════════════════════════════════════════════════
-- 5. EVENTS & EVENT ATTENDANCE
-- ══════════════════════════════════════════════════════════════════

-- Tabel events (seminar, workshop, kompetisi, dll)
CREATE TABLE IF NOT EXISTS events (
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

-- Tabel event attendance
CREATE TABLE IF NOT EXISTS event_attendance (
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

-- Indexes untuk events
CREATE INDEX idx_events_date ON events(event_date);
CREATE INDEX idx_events_type ON events(event_type);
CREATE INDEX idx_events_active ON events(is_active);
CREATE INDEX idx_event_attendance_user ON event_attendance(user_id);
CREATE INDEX idx_event_attendance_event ON event_attendance(event_id);

-- ══════════════════════════════════════════════════════════════════
-- 6. POINTS TRANSACTIONS
-- ══════════════════════════════════════════════════════════════════

-- Tabel transaksi poin (earn & redeem)
CREATE TABLE IF NOT EXISTS points_transactions (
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

-- Indexes untuk points transactions
CREATE INDEX idx_points_user ON points_transactions(user_id);
CREATE INDEX idx_points_status ON points_transactions(status);
CREATE INDEX idx_points_type ON points_transactions(transaction_type);
CREATE INDEX idx_points_category ON points_transactions(category);

-- ══════════════════════════════════════════════════════════════════
-- 7. MERCHANDISE STORE
-- ══════════════════════════════════════════════════════════════════

-- Kategori merchandise
CREATE TABLE IF NOT EXISTS merchandise_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_name VARCHAR(50) NOT NULL,
    icon_url TEXT,
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Katalog merchandise
CREATE TABLE IF NOT EXISTS merchandise (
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

-- Orders merchandise
CREATE TABLE IF NOT EXISTS merchandise_orders (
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

-- Indexes untuk merchandise
CREATE INDEX idx_merchandise_category ON merchandise(category_id);
CREATE INDEX idx_merchandise_available ON merchandise(is_available);
CREATE INDEX idx_merchandise_featured ON merchandise(is_featured);
CREATE INDEX idx_orders_user ON merchandise_orders(user_id);
CREATE INDEX idx_orders_status ON merchandise_orders(order_status);

-- ══════════════════════════════════════════════════════════════════
-- 8. ACHIEVEMENTS & BADGES
-- ══════════════════════════════════════════════════════════════════

-- Master achievements/badges
CREATE TABLE IF NOT EXISTS achievements (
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

-- User achievements (badges yang sudah didapat)
CREATE TABLE IF NOT EXISTS user_achievements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    achievement_id UUID REFERENCES achievements(id) ON DELETE CASCADE,
    earned_date TIMESTAMPTZ DEFAULT NOW(),
    progress INTEGER DEFAULT 0,
    is_displayed BOOLEAN DEFAULT TRUE,
    UNIQUE(user_id, achievement_id)
);

-- Indexes untuk achievements
CREATE INDEX idx_achievements_active ON achievements(is_active);
CREATE INDEX idx_user_achievements_user ON user_achievements(user_id);
CREATE INDEX idx_user_achievements_achievement ON user_achievements(achievement_id);

-- ══════════════════════════════════════════════════════════════════
-- 9. NOTIFICATIONS
-- ══════════════════════════════════════════════════════════════════

-- Tabel notifications
CREATE TABLE IF NOT EXISTS notifications (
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

-- Indexes untuk notifications
CREATE INDEX idx_notif_user ON notifications(user_id, is_read);
CREATE INDEX idx_notif_type ON notifications(notification_type);

-- ══════════════════════════════════════════════════════════════════
-- 10. SYSTEM SETTINGS
-- ══════════════════════════════════════════════════════════════════

-- Configuration settings
CREATE TABLE IF NOT EXISTS system_settings (
    key VARCHAR(50) PRIMARY KEY,
    value TEXT NOT NULL,
    description TEXT,
    updated_by UUID REFERENCES profiles(id),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Default settings
INSERT INTO system_settings (key, value, description) VALUES
('points_per_attendance', '10', 'Poin default per kehadiran'),
('streak_bonus_threshold', '5', 'Hari berturut-turut untuk bonus streak'),
('streak_bonus_points', '5', 'Bonus poin per streak'),
('level_up_base_xp', '100', 'Base XP untuk level 2'),
('level_up_multiplier', '1.5', 'Multiplier XP per level'),
('max_daily_attendance', '5', 'Max absensi per hari'),
('min_order_points', '50', 'Minimum poin untuk order merchandise')
ON CONFLICT (key) DO NOTHING;

-- ══════════════════════════════════════════════════════════════════
-- UTILITY FUNCTIONS
-- ══════════════════════════════════════════════════════════════════

-- Function untuk increment user points
CREATE OR REPLACE FUNCTION increment_user_points(p_user_id UUID, p_amount INTEGER)
RETURNS VOID AS $$
BEGIN
    UPDATE profiles
    SET
        total_points = total_points + p_amount,
        updated_at = NOW()
    WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function untuk decrement user points
CREATE OR REPLACE FUNCTION decrement_user_points(p_user_id UUID, p_amount INTEGER)
RETURNS VOID AS $$
BEGIN
    UPDATE profiles
    SET
        total_points = total_points - p_amount,
        updated_at = NOW()
    WHERE id = p_user_id AND total_points >= p_amount;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function untuk update attendance streak
CREATE OR REPLACE FUNCTION update_attendance_streak(p_user_id UUID)
RETURNS INTEGER AS $$
DECLARE
    current_streak_val INTEGER;
    last_attendance_date TIMESTAMPTZ;
    days_diff INTEGER;
BEGIN
    -- Get current streak and last attendance date
    SELECT current_streak,
           (SELECT MAX(check_in_time) FROM attendance WHERE user_id = p_user_id)
    INTO current_streak_val, last_attendance_date
    FROM profiles
    WHERE id = p_user_id;

    -- Calculate days since last attendance
    IF last_attendance_date IS NOT NULL THEN
        days_diff := EXTRACT(DAY FROM NOW() - last_attendance_date);

        -- If last attendance was yesterday, increment streak
        IF days_diff = 1 THEN
            current_streak_val := current_streak_val + 1;
        -- If last attendance was more than 1 day ago, reset streak
        ELSIF days_diff > 1 THEN
            current_streak_val := 1;
        END IF;
    ELSE
        current_streak_val := 1;
    END IF;

    -- Update profile
    UPDATE profiles
    SET
        current_streak = current_streak_val,
        longest_streak = GREATEST(longest_streak, current_streak_val),
        updated_at = NOW()
    WHERE id = p_user_id;

    -- Check for streak bonus
    IF current_streak_val % (SELECT CAST(value AS INTEGER) FROM system_settings WHERE key = 'streak_bonus_threshold') = 0 THEN
        -- Award streak bonus points
        INSERT INTO points_transactions (
            user_id, transaction_type, amount, category,
            description, status
        ) VALUES (
            p_user_id, 'earn',
            (SELECT CAST(value AS INTEGER) FROM system_settings WHERE key = 'streak_bonus_points'),
            'streak',
            CONCAT('Streak bonus: ', current_streak_val, ' days'),
            'approved'
        );

        -- Update total points
        UPDATE profiles
        SET total_points = total_points + (SELECT CAST(value AS INTEGER) FROM system_settings WHERE key = 'streak_bonus_points')
        WHERE id = p_user_id;
    END IF;

    RETURN current_streak_val;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function untuk calculate user level based on experience points
CREATE OR REPLACE FUNCTION calculate_user_level(p_experience_points INTEGER)
RETURNS INTEGER AS $$
DECLARE
    base_xp INTEGER;
    multiplier NUMERIC;
    current_level INTEGER;
    next_level_xp INTEGER;
BEGIN
    -- Get system settings
    SELECT CAST(value AS INTEGER), CAST(value AS NUMERIC)
    INTO base_xp, multiplier
    FROM system_settings
    WHERE key IN ('level_up_base_xp', 'level_up_multiplier')
    ORDER BY key;

    -- Calculate level
    current_level := 1;
    next_level_xp := base_xp;

    WHILE p_experience_points >= next_level_xp LOOP
        current_level := current_level + 1;
        next_level_xp := next_level_xp * multiplier;
    END LOOP;

    RETURN current_level;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function untuk add experience points and check level up
CREATE OR REPLACE FUNCTION add_experience_and_check_level(p_user_id UUID, p_xp INTEGER)
RETURNS INTEGER AS $$
DECLARE
    current_exp INTEGER;
    current_level INTEGER;
    new_level INTEGER;
BEGIN
    -- Get current experience and level
    SELECT experience_points, level
    INTO current_exp, current_level
    FROM profiles
    WHERE id = p_user_id;

    -- Add experience points
    current_exp := current_exp + p_xp;

    -- Calculate new level
    new_level := calculate_user_level(current_exp);

    -- Update profile
    UPDATE profiles
    SET
        experience_points = current_exp,
        level = new_level,
        updated_at = NOW()
    WHERE id = p_user_id;

    -- If level up, award bonus points
    IF new_level > current_level THEN
        INSERT INTO points_transactions (
            user_id, transaction_type, amount, category,
            description, status
        ) VALUES (
            p_user_id, 'earn',
            new_level * 10, -- 10 points per level
            'bonus',
            CONCAT('Level up bonus: Level ', new_level),
            'approved'
        );

        -- Update total points
        UPDATE profiles
        SET total_points = total_points + (new_level * 10)
        WHERE id = p_user_id;

        -- Create notification
        INSERT INTO notifications (
            user_id, title, message, notification_type
        ) VALUES (
            p_user_id,
            'Level Up!',
            CONCAT('Congratulations! You reached level ', new_level),
            'achievement'
        );
    END IF;

    RETURN new_level;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ══════════════════════════════════════════════════════════════════
-- TRIGGERS
-- ══════════════════════════════════════════════════════════════════

-- Trigger untuk handle new user registration
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- Trigger untuk update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply timestamp triggers to relevant tables
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_classes_updated_at BEFORE UPDATE ON classes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON events
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_points_transactions_updated_at BEFORE UPDATE ON points_transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_merchandise_updated_at BEFORE UPDATE ON merchandise
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_merchandise_orders_updated_at BEFORE UPDATE ON merchandise_orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_system_settings_updated_at BEFORE UPDATE ON system_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ══════════════════════════════════════════════════════════════════
-- SAMPLE DATA (untuk development)
-- ══════════════════════════════════════════════════════════════════

-- Sample merchandise categories
INSERT INTO merchandise_categories (category_name, display_order) VALUES
('Apparel', 1),
('Stationery', 2),
('Vouchers', 3),
('Privileges', 4),
('Exclusive', 5)
ON CONFLICT DO NOTHING;

-- Sample achievements
INSERT INTO achievements (
    achievement_name, description, badge_icon_url, achievement_type,
    requirement_type, requirement_value, points_reward, rarity
) VALUES
('First Step', 'Attend your first class', '🏅', 'attendance', 'streak', 1, 10, 'common'),
('Regular Student', 'Attend 10 classes', '🏅', 'attendance', 'streak', 10, 50, 'common'),
('Dedicated Learner', 'Attend 50 classes', '🏅', 'attendance', 'streak', 50, 200, 'rare'),
('Point Collector', 'Earn 100 points', '💰', 'points', 'total_points', 100, 25, 'common'),
('Point Master', 'Earn 500 points', '💰', 'points', 'total_points', 500, 100, 'rare'),
('Warming Up', '3-day streak', '🔥', 'attendance', 'streak', 3, 20, 'common'),
('On Fire', '7-day streak', '🔥', 'attendance', 'streak', 7, 100, 'rare'),
('Event Enthusiast', 'Attend 5 events', '🎉', 'events', 'event_count', 5, 50, 'common')
ON CONFLICT DO NOTHING;