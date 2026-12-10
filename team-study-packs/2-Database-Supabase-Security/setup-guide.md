# Setup & Supabase Configuration Guide

This guide walks you step-by-step through initializing your Supabase database, creating staff accounts (Admin, Doctor, Receptionist), and running the Hospital Management System locally for evaluation.

---

## 1. Security Rule (Important for Viva!)

- `js/config.js` **only** stores:
  - `SUPABASE_URL`: `https://apjvapngiudeilkjahmw.supabase.co`
  - `SUPABASE_ANON_KEY`: `sb_publishable__3Fq7aiXZ32QYcZShj22-A_XKMAefcf` (public client-safe publishable key)
- **NEVER** paste a secret/service-role key (`sb_secret_...` or `service_role`) into frontend JavaScript files. The secret key bypasses Row Level Security and belongs only on trusted backend servers.

---

## 2. Step-by-Step Supabase Database Setup

1. Open your Supabase project dashboard:  
   `https://supabase.com/dashboard/project/apjvapngiudeilkjahmw`
2. In the left sidebar, click **SQL Editor** → **New query**.
3. Open the file `database/setup-all.sql` from this project, copy its entire contents, paste into the SQL Editor, and click **Run** (or press `Ctrl + Enter`).
   - *Alternative modular execution*: Run `database/schema.sql`, then `database/rls-policies.sql`, then `database/seed.sql` one after another.
4. Verify in **Table Editor** that the following 7 tables exist and contain sample data:
   - `doctors` (6 sample doctors)
   - `patients` (7 sample patients)
   - `appointments` (7 sample appointments)
   - `bills` (3+ sample invoices)
   - `bill_items` (6 sample line items)
   - `medical_records` (3 sample records)
   - `profiles` (will populate automatically as users sign up)

---

## 3. Creating the Initial Admin, Doctor & Receptionist Accounts

### Method A: Directly from the Application (`login.html`)
1. Open **Authentication → Providers → Email** in your Supabase Dashboard.
   - For quick college evaluation, you can disable **Confirm email** temporarily so new staff accounts log in immediately without needing email verification.
2. Open `login.html` in your browser and click the **Create Staff Account** tab.
3. Create your **Admin** account:
   - Full Name: `Insha Ahmed`
   - Email: `admin@revacare.edu`
   - Role: `Admin (Full Access)`
   - Password: *(6+ characters)*
4. The PostgreSQL trigger `on_auth_user_created` automatically inserts a matching row into `public.profiles` with `role = 'admin'`.
5. Repeat to create a `doctor` and `receptionist` account if you want to demonstrate role-based RLS live!

### Method B: From Supabase Dashboard (if email confirmation is kept ON)
1. Go to **Authentication → Users → Add user → Create new user**.
2. Enter Email & Password and tick **Auto Confirm User**.
3. Go to **SQL Editor** and ensure the user's `profiles` row has the desired role:
   ```sql
   UPDATE public.profiles
   SET role = 'admin', full_name = 'Insha Ahmed'
   WHERE email = 'admin@revacare.edu';
   ```
4. *(Optional)* To link a Doctor login to a specific doctor record (so they see only their assigned appointments):
   ```sql
   UPDATE public.profiles
   SET role = 'doctor',
       doctor_id = '11111111-1111-4111-8111-111111111101'
   WHERE email = 'doctor@revacare.edu';
   ```

---

## 4. Verifying Live Connection vs Demo Mode

1. Open `login.html`. The badge at the top-right should read **`Supabase Connected`**.
2. Sign in with your Admin email and password.
3. On `dashboard.html`, verify:
   - The top-right pill reads **`Live Supabase`** (green).
   - No yellow Demo Mode banner is shown.
   - KPIs and charts reflect the rows seeded in PostgreSQL.
4. Try adding a new patient and refreshing the page — the record persists in Supabase PostgreSQL.

---

## 5. Offline / Backup Demo Mode

If campus Wi-Fi is unavailable during the viva:
1. Click **Admin**, **Doctor**, or **Receptionist** under **Instant Demo Mode (Local)** on `login.html`.
2. The yellow banner (`Demo Mode Active`) appears clearly at the top.
3. All CRUD operations, charts, double-booking checks, and invoice printing continue to work using browser `localStorage`.
4. Click **Reset Sample Data** in the banner anytime to restore clean initial records.
