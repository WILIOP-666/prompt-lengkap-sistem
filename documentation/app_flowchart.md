flowchart TD
    Start[Start]
    Start --> Auth[User Authentication]
    Auth --> RoleCheck{Role Check}
    RoleCheck -->|Student| StudentFlow[Student Flow]
    RoleCheck -->|Admin| AdminFlow[Admin Flow]
    RoleCheck -->|Owner| OwnerFlow[Owner Flow]

    StudentFlow --> NFCScan[NFC Scan]
    NFCScan --> RecordAttendance[Call record-attendance Edge Function]
    RecordAttendance --> CalculatePoints[Calculate Points]
    CalculatePoints --> UpdateProfile[Update Student Profile]
    UpdateProfile --> StudentDashboard[Student Dashboard]
    StudentDashboard --> BrowseMerch[Brow se Merchandise]
    BrowseMerch --> RedeemMerch[Redeem Merchandise]
    RedeemMerch --> RedeemFunc[Call redeem-merchandise Edge Function]
    RedeemFunc --> RedeemConfirm[Show Confirmation]
    RedeemConfirm --> StudentDashboard

    AdminFlow --> AdminDashboard[Admin Dashboard]
    AdminDashboard --> ViewAttendance[View Attendance Logs]
    AdminDashboard --> AdjustPoints[Adjust Points Manually]
    AdminDashboard --> ManageEvents[Manage Event Schedule]
    AdminDashboard --> ConfigureCards[Configure NFC Card Batches]
    ViewAttendance --> AdminDashboard
    AdjustPoints --> AdminDashboard
    ManageEvents --> AdminDashboard
    ConfigureCards --> AdminDashboard

    OwnerFlow --> OwnerDashboard[Owner Dashboard]
    OwnerDashboard --> ViewMetrics[View High-level Metrics]
    OwnerDashboard --> DesignPromo[Design Promotional Events]
    OwnerDashboard --> ExportReports[Export Financial Reports]
    ViewMetrics --> OwnerDashboard
    DesignPromo --> OwnerDashboard
    ExportReports --> OwnerDashboard

    subgraph RealtimeAndNotifications
        RealtimeUpdates[Real-time Updates via Supabase Realtime]
        Notifications[Push Notifications]
    end
    RecordAttendance --> RealtimeUpdates
    AdjustPoints --> RealtimeUpdates
    RedeemMerch --> RealtimeUpdates
    RealtimeUpdates --> AdminDashboard
    RealtimeUpdates --> StudentDashboard
    Notifications --> StudentDashboard