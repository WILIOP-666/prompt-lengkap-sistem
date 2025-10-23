# Application Flow Document

## Onboarding and Sign-In/Sign-Up
When a new administrator or owner needs to access the portal, they open the landing page URL provided by the system. This page immediately directs them to the authentication screen. If the user does not yet have an account, they click the “Sign Up” link at the bottom of the login form. On the sign-up page, they enter their email address, choose a secure password, and submit the form. Behind the scenes, the application calls Supabase Auth to create the new user and assign a default role of “admin.” Owners are assigned manually via database scripts by the system administrator.

Once registration succeeds, the user receives a confirmation email. They click the verification link, which brings them back to the login screen. On the login form, they enter their verified email and password to access the portal. If they ever forget their password, they click the “Forgot Password” link, enter their registered email, and receive a reset link via email. Clicking that link opens a secure page where they set a new password. After resetting, the system redirects them to the login page to sign in with the updated credentials.

To sign out of the portal at any time, the user clicks their avatar in the top-right corner of the interface and selects “Sign Out.” This action clears their session, revokes their Supabase Auth token, and returns them to the login screen.

## Main Dashboard or Home Page
Upon successful login, the portal loads the main dashboard. The left side of the screen features a collapsible sidebar with navigation links grouped into sections such as “Dashboard,” “Classes,” “Students,” “Reports,” “Merchandise,” “Orders,” and “Settings.” The top of the page contains a header bar displaying the application logo on the left, a theme toggle switch, a notifications bell icon, and the user avatar with a dropdown menu for profile settings and sign out.

By default, an admin lands on the Admin Dashboard view, which shows key performance indicators such as total classes, active students, and pending point requests in card widgets. An owner sees the Owner Dashboard, which focuses on analytics charts for points trends, attendance metrics, and student engagement. Clicking any card or chart navigates the user to the detailed report screen for deeper analysis.

From this home page, the user can navigate to any other module in the application by selecting the corresponding item in the sidebar. When a user moves between pages, the header and sidebar remain persistent, ensuring a smooth and consistent navigation experience.

## Detailed Feature Flows and Page Transitions

### Classes Management Flow
When the user selects “Classes” from the sidebar, the application displays a paginated table listing all classes. Above the table, there is a “Create Class” button. Clicking this opens a full-page form where the user enters the class name, description, schedule details, and assigns instructors. Submitting the form sends a request to Supabase via the API service layer to insert the new class. Upon success, the user is returned to the class list with a success banner and the new class row highlighted. Each class row has “Edit” and “Delete” actions. Tapping “Edit” loads the same form prefilled with class data; saving updates the record. Tapping “Delete” opens a confirmation dialog; confirming removes the class and shows a toast notification.

### Students List Flow
Choosing “Students” in the sidebar loads a searchable and sortable table of all student profiles. A search field at the top filters by name or student ID. Clicking a student’s name opens a detail view on a new page. This detail view shows personal information, NFC card status, point history, and attendance records in tabs. In the “Points” tab, there is a “Manual Adjustment” button. Pressing it opens a modal with fields for point value, reason, and date. Submitting calls the API to insert a new point adjustment record. After submission, the modal closes and the point history list refreshes automatically.

### Attendance and Reporting Flow
Under “Reports,” the user finds “Attendance Reports.” Clicking it displays a filter panel at the top where they select date ranges, class, or individual student. Clicking “Generate Report” triggers a TanStack Query fetch to Supabase, and a loading spinner appears. When the data arrives, the page renders a table of attendance records and a chart summarizing attendance over time. The user can click “Export CSV” to download the report. Back on the sidebar, the “Live Check-in” link opens a real-time page where new attendance events stream into a list powered by Supabase Realtime. The page updates automatically without refresh.

### Merchandise and Order Management Flow
When the user taps “Merchandise,” they see a table of all items for sale including stock level, price, and status. A “Create Item” button opens a form for adding new merchandise. Editing and deleting follow the same modal and confirmation dialog pattern as classes. Selecting “Orders” in the sidebar shows pending and completed orders in tabs. Clicking an order expands a detail panel where the user can change its status between “Processing,” “Shipped,” or “Completed.” Changes are sent via API calls and the order list updates immediately. A search bar filters orders by order ID or student name.

### Audit Logs Flow
Accessing “Logs” under “Settings” navigates to the audit log page. Here, admins can view a chronological list of all critical system actions—such as user sign-in events, point adjustments, and NFC card activations. Each log entry shows the user, action, timestamp, and details. Filters let the user narrow logs by date range or action type. This page also uses TanStack Query for data fetching and caching.

## Settings and Account Management
Clicking the user avatar reveals a “Profile” link that opens the Account Settings page. On this page, the user can update their name, email, and password. Changing the password requires entering the current password for security. Below personal details, there is a section for Notification Preferences where the user can toggle email alerts on or off for points, attendance, and order events. All changes submit via API calls to Supabase and show inline success or error messages.

Under “Settings” in the sidebar, there is a System Settings page accessible only to owners. This page contains configuration forms for application-wide parameters such as the default point values per activity type, NFC card assignment rules, and session timeouts. Each form section ends with a “Save” button. Saving persists the settings to a configuration table in Supabase and triggers a notification banner. After any update, the user can click the “Return to Dashboard” link at the top to go back to the main view.

## Error States and Alternate Paths
If a user enters incorrect credentials on sign-in, an error banner appears below the form explaining that the email or password is invalid. During password reset, entering an unregistered email shows an error stating that no account was found. Across all pages, if the network connection is lost while fetching data, a persistent banner appears at the top saying “Connection lost. Reconnecting…” and the UI retries the request. Actions attempted while offline are queued by TanStack Query and retried automatically when connectivity returns.

If a user tries to navigate to a route they do not have permission for—such as a non-owner opening System Settings—they are redirected to a 403 Forbidden page explaining they lack the required role. Attempting to access an unknown URL shows a 404 Not Found page with a link to return to the home dashboard.

## Conclusion and Overall App Journey
An administrator’s journey begins with signing up via email or receiving credentials from the system owner. After verifying their account, they log in to the main dashboard and use the sidebar to manage classes, students, attendance, merchandise, orders, and view audit logs. They can adjust personal settings, update their password, and configure notification preferences. Owners follow a similar path but also access advanced analytics on their dashboard and the System Settings page for global configurations. Throughout the experience, Supabase Auth, TanStack Query, and Shadcn UI work together to provide seamless navigation, real-time updates, and clear feedback. From initial sign-up and first login to everyday tasks like approving point requests or generating reports, each page and action flows logically to the next, ensuring efficient and error-resilient administration of the student activity and attendance system.