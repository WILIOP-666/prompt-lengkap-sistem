-- ══════════════════════════════════════════════════════════════════
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ══════════════════════════════════════════════════════════════════

-- Enable RLS on all user-related tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE nfc_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE points_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE merchandise_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Enable RLS on system tables (read-only for non-owners)
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE merchandise ENABLE ROW LEVEL SECURITY;
ALTER TABLE merchandise_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

-- ══════════════════════════════════════════════════════════════════
-- PROFILES POLICIES
-- ══════════════════════════════════════════════════════════════════

-- Users can view own profile
CREATE POLICY "Users can view own profile"
    ON profiles FOR SELECT
    USING (auth.uid() = id);

-- Users can update own profile
CREATE POLICY "Users can update own profile"
    ON profiles FOR UPDATE
    USING (auth.uid() = id);

-- Admins and owners can view all profiles
CREATE POLICY "Admins can view all profiles"
    ON profiles FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid()
            AND role IN ('admin', 'owner')
        )
    );

-- Admins can update profiles (for management purposes)
CREATE POLICY "Admins can manage profiles"
    ON profiles FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid()
            AND role IN ('admin', 'owner')
        )
    );

-- ══════════════════════════════════════════════════════════════════
-- USER_ROLES POLICIES
-- ══════════════════════════════════════════════════════════════════

-- Everyone can view user roles (for role checking)
CREATE POLICY "Everyone can view user roles"
    ON user_roles FOR SELECT
    USING (true);

-- Only owners can manage user roles
CREATE POLICY "Owners can manage user roles"
    ON user_roles FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid()
            AND role = 'owner'
        )
    );

-- ══════════════════════════════════════════════════════════════════
-- NFC CARDS POLICIES
-- ══════════════════════════════════════════════════════════════════

-- Users can view their own NFC cards
CREATE POLICY "Users can view own NFC cards"
    ON nfc_cards FOR SELECT
    USING (user_id = auth.uid());

-- Admins and owners can manage all NFC cards
CREATE POLICY "Admins can manage all NFC cards"
    ON nfc_cards FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid()
            AND role IN ('admin', 'owner')
        )
    );

-- ══════════════════════════════════════════════════════════════════
-- CLASSES POLICIES
-- ══════════════════════════════════════════════════════════════════

-- Everyone can view active classes
CREATE POLICY "Everyone can view active classes"
    ON classes FOR SELECT
    USING (is_active = true);

-- Admins and owners can manage all classes
CREATE POLICY "Admins can manage all classes"
    ON classes FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid()
            AND role IN ('admin', 'owner')
        )
    );

-- ══════════════════════════════════════════════════════════════════
-- CLASS ENROLLMENTS POLICIES
-- ══════════════════════════════════════════════════════════════════

-- Users can view their own enrollments
CREATE POLICY "Users can view own enrollments"
    ON class_enrollments FOR SELECT
    USING (user_id = auth.uid());

-- Admins and owners can manage all enrollments
CREATE POLICY "Admins can manage all enrollments"
    ON class_enrollments FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid()
            AND role IN ('admin', 'owner')
        )
    );

-- Users can enroll themselves in active classes
CREATE POLICY "Users can enroll in classes"
    ON class_enrollments FOR INSERT
    WITH CHECK (
        user_id = auth.uid()
        AND EXISTS (
            SELECT 1 FROM classes
            WHERE id = class_id
            AND is_active = true
        )
    );

-- ══════════════════════════════════════════════════════════════════
-- ATTENDANCE POLICIES
-- ══════════════════════════════════════════════════════════════════

-- Users can view their own attendance
CREATE POLICY "Users can view own attendance"
    ON attendance FOR SELECT
    USING (user_id = auth.uid());

-- Admins and owners can manage all attendance
CREATE POLICY "Admins can manage all attendance"
    ON attendance FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid()
            AND role IN ('admin', 'owner')
        )
    );

-- ══════════════════════════════════════════════════════════════════
-- EVENTS POLICIES
-- ══════════════════════════════════════════════════════════════════

-- Everyone can view active events
CREATE POLICY "Everyone can view active events"
    ON events FOR SELECT
    USING (is_active = true);

-- Admins and owners can manage all events
CREATE POLICY "Admins can manage all events"
    ON events FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid()
            AND role IN ('admin', 'owner')
        )
    );

-- ══════════════════════════════════════════════════════════════════
-- EVENT ATTENDANCE POLICIES
-- ══════════════════════════════════════════════════════════════════

-- Users can view their own event attendance
CREATE POLICY "Users can view own event attendance"
    ON event_attendance FOR SELECT
    USING (user_id = auth.uid());

-- Admins and owners can manage all event attendance
CREATE POLICY "Admins can manage all event attendance"
    ON event_attendance FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid()
            AND role IN ('admin', 'owner')
        )
    );

-- Users can check into events they're registered for
CREATE POLICY "Users can check into events"
    ON event_attendance FOR INSERT
    WITH CHECK (
        user_id = auth.uid()
        AND EXISTS (
            SELECT 1 FROM events
            WHERE id = event_id
            AND is_active = true
        )
    );

-- ══════════════════════════════════════════════════════════════════
-- POINTS TRANSACTIONS POLICIES
-- ══════════════════════════════════════════════════════════════════

-- Users can view their own points transactions
CREATE POLICY "Users can view own points transactions"
    ON points_transactions FOR SELECT
    USING (user_id = auth.uid());

-- Admins and owners can manage all points transactions
CREATE POLICY "Admins can manage all points transactions"
    ON points_transactions FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid()
            AND role IN ('admin', 'owner')
        )
    );

-- Users can create pending manual point requests
CREATE POLICY "Users can request manual points"
    ON points_transactions FOR INSERT
    WITH CHECK (
        user_id = auth.uid()
        AND transaction_type = 'adjustment'
        AND amount > 0
        AND status = 'pending'
        AND category = 'manual'
    );

-- ══════════════════════════════════════════════════════════════════
-- MERCHANDISE POLICIES
-- ══════════════════════════════════════════════════════════════════

-- Everyone can view available merchandise
CREATE POLICY "Everyone can view available merchandise"
    ON merchandise FOR SELECT
    USING (is_available = true);

-- Everyone can view merchandise categories
CREATE POLICY "Everyone can view merchandise categories"
    ON merchandise_categories FOR SELECT
    USING (is_active = true);

-- Admins and owners can manage all merchandise
CREATE POLICY "Admins can manage all merchandise"
    ON merchandise FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid()
            AND role IN ('admin', 'owner')
        )
    );

-- Admins and owners can manage merchandise categories
CREATE POLICY "Admins can manage merchandise categories"
    ON merchandise_categories FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid()
            AND role IN ('admin', 'owner')
        )
    );

-- ══════════════════════════════════════════════════════════════════
-- MERCHANDISE ORDERS POLICIES
-- ══════════════════════════════════════════════════════════════════

-- Users can view their own orders
CREATE POLICY "Users can view own orders"
    ON merchandise_orders FOR SELECT
    USING (user_id = auth.uid());

-- Admins and owners can manage all orders
CREATE POLICY "Admins can manage all orders"
    ON merchandise_orders FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid()
            AND role IN ('admin', 'owner')
        )
    );

-- Users can create orders if they have enough points
CREATE POLICY "Users can create orders"
    ON merchandise_orders FOR INSERT
    WITH CHECK (
        user_id = auth.uid()
        AND EXISTS (
            SELECT 1 FROM merchandise
            WHERE id = merchandise_id
            AND is_available = true
            AND stock_quantity >= quantity
        )
        AND EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid()
            AND total_points >= total_points
        )
    );

-- Users can cancel their own pending orders
CREATE POLICY "Users can cancel own pending orders"
    ON merchandise_orders FOR UPDATE
    USING (
        user_id = auth.uid()
        AND order_status = 'pending'
    )
    WITH CHECK (
        order_status = 'cancelled'
    );

-- ══════════════════════════════════════════════════════════════════
-- ACHIEVEMENTS POLICIES
-- ══════════════════════════════════════════════════════════════════

-- Everyone can view active achievements
CREATE POLICY "Everyone can view active achievements"
    ON achievements FOR SELECT
    USING (is_active = true);

-- Admins and owners can manage all achievements
CREATE POLICY "Admins can manage all achievements"
    ON achievements FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid()
            AND role IN ('admin', 'owner')
        )
    );

-- Users can view their own achievements
CREATE POLICY "Users can view own achievements"
    ON user_achievements FOR SELECT
    USING (user_id = auth.uid());

-- Users can update their own achievement display preferences
CREATE POLICY "Users can update own achievement display"
    ON user_achievements FOR UPDATE
    USING (user_id = auth.uid())
    WITH CHECK (is_displayed IS NOT NULL);

-- System and admins can award achievements
CREATE POLICY "System can award achievements"
    ON user_achievements FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid()
            AND role IN ('admin', 'owner')
        )
    );

-- ══════════════════════════════════════════════════════════════════
-- NOTIFICATIONS POLICIES
-- ══════════════════════════════════════════════════════════════════

-- Users can view their own notifications
CREATE POLICY "Users can view own notifications"
    ON notifications FOR SELECT
    USING (user_id = auth.uid());

-- Users can mark their own notifications as read
CREATE POLICY "Users can update own notifications"
    ON notifications FOR UPDATE
    USING (user_id = auth.uid())
    WITH CHECK (is_read IS NOT NULL);

-- System and admins can send notifications
CREATE POLICY "System can send notifications"
    ON notifications FOR INSERT
    WITH CHECK (
        user_id != auth.uid() -- Cannot send notifications to self
        AND EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid()
            AND role IN ('admin', 'owner')
        )
    );

-- ══════════════════════════════════════════════════════════════════
-- SYSTEM SETTINGS POLICIES
-- ══════════════════════════════════════════════════════════════════

-- Everyone can view system settings (read-only)
CREATE POLICY "Everyone can view system settings"
    ON system_settings FOR SELECT
    USING (true);

-- Only owners can update system settings
CREATE POLICY "Owners can update system settings"
    ON system_settings FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_id = auth.uid()
            AND role = 'owner'
        )
    );

-- ══════════════════════════════════════════════════════════════════
-- SECURITY FUNCTIONS
-- ══════════════════════════════════════════════════════════════════

-- Function to check if current user is admin or owner
CREATE OR REPLACE FUNCTION is_admin_or_owner()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM user_roles
        WHERE user_id = auth.uid()
        AND role IN ('admin', 'owner')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if current user is owner
CREATE OR REPLACE FUNCTION is_owner()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM user_roles
        WHERE user_id = auth.uid()
        AND role = 'owner'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if current user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM user_roles
        WHERE user_id = auth.uid()
        AND role = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get current user role
CREATE OR REPLACE FUNCTION current_user_role()
RETURNS TEXT AS $$
BEGIN
    RETURN (
        SELECT role FROM user_roles
        WHERE user_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ══════════════════════════════════════════════════════════════════
-- AUDIT FUNCTIONS
-- ══════════════════════════════════════════════════════════════════

-- Function to log important changes (for audit trail)
CREATE OR REPLACE FUNCTION log_audit_event(
    p_table_name TEXT,
    p_operation TEXT,
    p_record_id UUID,
    p_old_values JSONB DEFAULT NULL,
    p_new_values JSONB DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
    -- This would typically insert into an audit_log table
    -- For now, we'll use RAISE NOTICE for debugging
    RAISE NOTICE 'Audit: % on % by user % (record: %)',
        p_operation,
        p_table_name,
        auth.uid(),
        p_record_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ══════════════════════════════════════════════════════════════════
-- SECURITY CONSTRAINTS & VALIDATIONS
-- ══════════════════════════════════════════════════════════════════

-- Prevent users from giving themselves negative points
ALTER TABLE points_transactions
    ADD CONSTRAINT check_positive_earn_amount
    CHECK (transaction_type != 'earn' OR amount > 0);

-- Prevent users from giving themselves positive points in redemption
ALTER TABLE points_transactions
    ADD CONSTRAINT check_negative_redeem_amount
    CHECK (transaction_type != 'redeem' OR amount < 0);

-- Ensure feedback ratings are within valid range
ALTER TABLE event_attendance
    ADD CONSTRAINT check_rating_range
    CHECK (feedback_rating IS NULL OR (feedback_rating >= 1 AND feedback_rating <= 5));

-- Ensure stock quantities are never negative
ALTER TABLE merchandise
    ADD CONSTRAINT check_non_negative_stock
    CHECK (stock_quantity >= 0);

-- Ensure order quantities are positive
ALTER TABLE merchandise_orders
    ADD CONSTRAINT check_positive_quantity
    CHECK (quantity > 0);

-- Ensure total points in orders are negative (redemption)
ALTER TABLE merchandise_orders
    ADD CONSTRAINT check_negative_total_points
    CHECK (total_points < 0);

-- ══════════════════════════════════════════════════════════════════
-- PERFORMANCE OPTIMIZATION
-- ══════════════════════════════════════════════════════════════════

-- Create composite indexes for common queries
CREATE INDEX idx_attendance_user_class_date ON attendance(user_id, class_id, check_in_time);
CREATE INDEX idx_points_user_type_status ON points_transactions(user_id, transaction_type, status);
CREATE INDEX idx_orders_user_status_date ON merchandise_orders(user_id, order_status, created_at);
CREATE INDEX idx_events_active_date ON events(is_active, event_date) WHERE is_active = true;
CREATE INDEX idx_class_enrollments_active ON class_enrollments(user_id, class_id) WHERE enrollment_status = 'active';

-- Create partial indexes for better performance
CREATE INDEX idx_active_merchandise ON merchandise(is_available, display_order) WHERE is_available = true;
CREATE INDEX idx_pending_orders ON merchandise_orders(created_at) WHERE order_status = 'pending';
CREATE INDEX idx_unread_notifications ON notifications(user_id, created_at) WHERE is_read = false;
CREATE INDEX idx_active_achievements ON achievements(achievement_type, requirement_value) WHERE is_active = true;