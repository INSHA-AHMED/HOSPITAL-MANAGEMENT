# Member 1 Preparation Guide: UI/UX, Auth & Dashboard

## Your Assigned Files
- `index.html` — Hospital landing page & quick demo launcher
- `login.html` — Staff Sign In, Staff Account Creation & Demo Role login
- `dashboard.html` — Operations Dashboard (5 live KPI cards, 2 Chart.js charts, Recent Patients & Upcoming Appointments)
- `style.css`, `dashboard.css`, `responsive.css` — Healthcare color system (Navy/Teal/Green), layout grids, mobile drawer & `@media print` styles
- `hospital-logo.svg` — Custom SVG hospital emblem
- `auth.js` — Session checks (`requireAuth`), Supabase email login/signup, role permission matrix (`can()`)
- `app.js` — Shared sidebar/topbar shell (`initShell`), toast notifications, Promise-based confirm modal, XSS escaping (`escapeHtml`), Dashboard Chart.js rendering

## What to Explain in Your Viva
1. **Responsive Design:** Explain how `responsive.css` uses CSS media queries (`1200px`, `992px`, `768px`, `520px`) to collapse the fixed sidebar into a mobile drawer and reflow KPI/chart grids.
2. **Dynamic Dashboard:** All 5 KPIs and both Chart.js charts (Appointment Status Doughnut + 7-Day Revenue Bar Chart) are calculated live from database records—never hardcoded.
3. **Authentication & Protected Routes:** Every internal page calls `HMS.auth.requireAuth()` on load; unauthenticated users are redirected to `login.html`.
4. **Demo Mode vs Live Mode:** Explain the green `Live Supabase` pill vs amber `Demo Mode (Local)` banner so faculty see clear separation.
