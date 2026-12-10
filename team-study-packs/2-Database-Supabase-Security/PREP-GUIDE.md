# Member 2 Preparation Guide: Database, Supabase & Security (RLS)

## Your Assigned Files
- `schema.sql` — 7 PostgreSQL tables (`doctors`, `profiles`, `patients`, `appointments`, `bills`, `bill_items`, `medical_records`), 5 ID sequences (`PAT-1001`, `DOC-101`...), indexes & triggers
- `rls-policies.sql` — Row Level Security policies for `admin`, `doctor`, and `receptionist` roles + `SECURITY DEFINER` helpers (`get_my_role`, `get_my_doctor_id`)
- `seed.sql` — Fictional demo doctors, patients, appointments, bills, and medical records + `setval()` sequence sync
- `setup-all.sql` — Combined single-run SQL file for Supabase SQL Editor
- `config.js` — Public `SUPABASE_URL` & client-safe `SUPABASE_ANON_KEY` (never secret keys!)
- `supabase.js` — Data repository layer (`HMS.db`) routing transparently between Supabase PostgREST and Demo `localStorage`
- `demo-data.js` — Fictional dataset generator relative to today's date
- `database-design.md` & `setup-guide.md` — ER diagram, constraints & setup instructions

## What to Explain in Your Viva
1. **Normalization & Relationships:** Why `bills` and `bill_items` are separated (3NF) and how `ON DELETE CASCADE` vs `ON DELETE RESTRICT` protects data integrity.
2. **Double-Booking Constraint:** Explain the PostgreSQL partial unique index `idx_appointments_no_double_booking` on `(doctor_id, appointment_date, appointment_time) WHERE status <> 'Cancelled'`.
3. **Row Level Security (RLS):** Why hiding buttons in JS isn't enough—PostgreSQL itself checks `get_my_role()` on every query, blocking e.g. a Receptionist from reading `medical_records` or a Doctor from reading `bills`.
4. **Key Security:** Why only the public publishable key is in `config.js` and `service_role` / `sb_secret` keys are never placed in frontend code.
