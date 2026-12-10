-- ============================================================================
-- Hospital Management System - Row Level Security (RLS) Policies
-- Enforces Role-Based Access Control directly in PostgreSQL
-- Roles: admin, doctor, receptionist
-- ============================================================================

-- Ensure API roles have schema, table, sequence & function privileges
-- (RLS policies below still strictly control which rows each role can access)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO authenticated;

-- Enable RLS on all application tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bill_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Helper functions to inspect the current authenticated user's role & doctor_id
-- SECURITY DEFINER avoids infinite recursion when checking public.profiles
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT AS $$
    SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.get_my_doctor_id()
RETURNS UUID AS $$
    SELECT doctor_id FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.get_my_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_my_doctor_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_doctor_id() TO authenticated;

-- ============================================================================
-- 1. PROFILES POLICIES
-- ============================================================================
DROP POLICY IF EXISTS "Users can view own profile or admin views all" ON public.profiles;
CREATE POLICY "Users can view own profile or admin views all"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (id = auth.uid() OR public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Admins can insert profiles" ON public.profiles;
CREATE POLICY "Admins can insert profiles"
    ON public.profiles FOR INSERT
    TO authenticated
    WITH CHECK (public.get_my_role() = 'admin' OR id = auth.uid());

DROP POLICY IF EXISTS "Admins can update any profile or users update own name" ON public.profiles;
CREATE POLICY "Admins can update any profile or users update own name"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (public.get_my_role() = 'admin' OR id = auth.uid())
    WITH CHECK (
        public.get_my_role() = 'admin'
        OR (id = auth.uid() AND role = public.get_my_role())
    );

-- ============================================================================
-- 2. DOCTORS POLICIES
-- Admin: Full CRUD | Doctor & Receptionist: Read-only directory
-- ============================================================================
DROP POLICY IF EXISTS "Authenticated staff can view doctors" ON public.doctors;
CREATE POLICY "Authenticated staff can view doctors"
    ON public.doctors FOR SELECT
    TO authenticated
    USING (public.get_my_role() IN ('admin', 'doctor', 'receptionist'));

DROP POLICY IF EXISTS "Only admins can insert doctors" ON public.doctors;
CREATE POLICY "Only admins can insert doctors"
    ON public.doctors FOR INSERT
    TO authenticated
    WITH CHECK (public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Only admins can update doctors" ON public.doctors;
CREATE POLICY "Only admins can update doctors"
    ON public.doctors FOR UPDATE
    TO authenticated
    USING (public.get_my_role() = 'admin')
    WITH CHECK (public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Only admins can delete doctors" ON public.doctors;
CREATE POLICY "Only admins can delete doctors"
    ON public.doctors FOR DELETE
    TO authenticated
    USING (public.get_my_role() = 'admin');

-- ============================================================================
-- 3. PATIENTS POLICIES
-- Admin: Full CRUD | Receptionist: View, Insert, Update | Doctor: View
-- ============================================================================
DROP POLICY IF EXISTS "Authenticated staff can view patients" ON public.patients;
CREATE POLICY "Authenticated staff can view patients"
    ON public.patients FOR SELECT
    TO authenticated
    USING (public.get_my_role() IN ('admin', 'doctor', 'receptionist'));

DROP POLICY IF EXISTS "Admins and receptionists can insert patients" ON public.patients;
CREATE POLICY "Admins and receptionists can insert patients"
    ON public.patients FOR INSERT
    TO authenticated
    WITH CHECK (public.get_my_role() IN ('admin', 'receptionist'));

DROP POLICY IF EXISTS "Admins and receptionists can update patients" ON public.patients;
CREATE POLICY "Admins and receptionists can update patients"
    ON public.patients FOR UPDATE
    TO authenticated
    USING (public.get_my_role() IN ('admin', 'receptionist'))
    WITH CHECK (public.get_my_role() IN ('admin', 'receptionist'));

DROP POLICY IF EXISTS "Only admins can delete patients" ON public.patients;
CREATE POLICY "Only admins can delete patients"
    ON public.patients FOR DELETE
    TO authenticated
    USING (public.get_my_role() = 'admin');

-- ============================================================================
-- 4. APPOINTMENTS POLICIES
-- Admin & Receptionist: Manage all appointments
-- Doctor: View and update status/notes for their assigned appointments
-- ============================================================================
DROP POLICY IF EXISTS "Staff view appointments by role" ON public.appointments;
CREATE POLICY "Staff view appointments by role"
    ON public.appointments FOR SELECT
    TO authenticated
    USING (
        public.get_my_role() IN ('admin', 'receptionist')
        OR (
            public.get_my_role() = 'doctor'
            AND (public.get_my_doctor_id() IS NULL OR doctor_id = public.get_my_doctor_id())
        )
    );

DROP POLICY IF EXISTS "Admins and receptionists can create appointments" ON public.appointments;
CREATE POLICY "Admins and receptionists can create appointments"
    ON public.appointments FOR INSERT
    TO authenticated
    WITH CHECK (public.get_my_role() IN ('admin', 'receptionist'));

DROP POLICY IF EXISTS "Staff update appointments by role" ON public.appointments;
CREATE POLICY "Staff update appointments by role"
    ON public.appointments FOR UPDATE
    TO authenticated
    USING (
        public.get_my_role() IN ('admin', 'receptionist')
        OR (
            public.get_my_role() = 'doctor'
            AND (public.get_my_doctor_id() IS NULL OR doctor_id = public.get_my_doctor_id())
        )
    )
    WITH CHECK (
        public.get_my_role() IN ('admin', 'receptionist')
        OR (
            public.get_my_role() = 'doctor'
            AND (public.get_my_doctor_id() IS NULL OR doctor_id = public.get_my_doctor_id())
        )
    );

DROP POLICY IF EXISTS "Only admins can delete appointments" ON public.appointments;
CREATE POLICY "Only admins can delete appointments"
    ON public.appointments FOR DELETE
    TO authenticated
    USING (public.get_my_role() = 'admin');

-- ============================================================================
-- 5. BILLS & BILL ITEMS POLICIES
-- Admin & Receptionist: Manage billing | Doctor: No billing modification
-- ============================================================================
DROP POLICY IF EXISTS "Admins and receptionists can view bills" ON public.bills;
CREATE POLICY "Admins and receptionists can view bills"
    ON public.bills FOR SELECT
    TO authenticated
    USING (public.get_my_role() IN ('admin', 'receptionist'));

DROP POLICY IF EXISTS "Admins and receptionists can insert bills" ON public.bills;
CREATE POLICY "Admins and receptionists can insert bills"
    ON public.bills FOR INSERT
    TO authenticated
    WITH CHECK (public.get_my_role() IN ('admin', 'receptionist'));

DROP POLICY IF EXISTS "Admins and receptionists can update bills" ON public.bills;
CREATE POLICY "Admins and receptionists can update bills"
    ON public.bills FOR UPDATE
    TO authenticated
    USING (public.get_my_role() IN ('admin', 'receptionist'))
    WITH CHECK (public.get_my_role() IN ('admin', 'receptionist'));

DROP POLICY IF EXISTS "Only admins can delete bills" ON public.bills;
CREATE POLICY "Only admins can delete bills"
    ON public.bills FOR DELETE
    TO authenticated
    USING (public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Admins and receptionists can view bill items" ON public.bill_items;
CREATE POLICY "Admins and receptionists can view bill items"
    ON public.bill_items FOR SELECT
    TO authenticated
    USING (public.get_my_role() IN ('admin', 'receptionist'));

DROP POLICY IF EXISTS "Admins and receptionists can insert bill items" ON public.bill_items;
CREATE POLICY "Admins and receptionists can insert bill items"
    ON public.bill_items FOR INSERT
    TO authenticated
    WITH CHECK (public.get_my_role() IN ('admin', 'receptionist'));

DROP POLICY IF EXISTS "Admins and receptionists can update bill items" ON public.bill_items;
CREATE POLICY "Admins and receptionists can update bill items"
    ON public.bill_items FOR UPDATE
    TO authenticated
    USING (public.get_my_role() IN ('admin', 'receptionist'))
    WITH CHECK (public.get_my_role() IN ('admin', 'receptionist'));

DROP POLICY IF EXISTS "Only admins can delete bill items" ON public.bill_items;
CREATE POLICY "Only admins can delete bill items"
    ON public.bill_items FOR DELETE
    TO authenticated
    USING (public.get_my_role() = 'admin');

-- ============================================================================
-- 6. MEDICAL RECORDS POLICIES
-- Admin & Doctor: View and manage medical records
-- (Receptionist does not access clinical diagnoses or prescriptions)
-- ============================================================================
DROP POLICY IF EXISTS "Admins and doctors can view medical records" ON public.medical_records;
CREATE POLICY "Admins and doctors can view medical records"
    ON public.medical_records FOR SELECT
    TO authenticated
    USING (public.get_my_role() IN ('admin', 'doctor'));

DROP POLICY IF EXISTS "Admins and doctors can insert medical records" ON public.medical_records;
CREATE POLICY "Admins and doctors can insert medical records"
    ON public.medical_records FOR INSERT
    TO authenticated
    WITH CHECK (
        public.get_my_role() = 'admin'
        OR (
            public.get_my_role() = 'doctor'
            AND (public.get_my_doctor_id() IS NULL OR doctor_id = public.get_my_doctor_id())
        )
    );

DROP POLICY IF EXISTS "Admins and doctors can update medical records" ON public.medical_records;
CREATE POLICY "Admins and doctors can update medical records"
    ON public.medical_records FOR UPDATE
    TO authenticated
    USING (
        public.get_my_role() = 'admin'
        OR (
            public.get_my_role() = 'doctor'
            AND (public.get_my_doctor_id() IS NULL OR doctor_id = public.get_my_doctor_id())
        )
    )
    WITH CHECK (
        public.get_my_role() = 'admin'
        OR (
            public.get_my_role() = 'doctor'
            AND (public.get_my_doctor_id() IS NULL OR doctor_id = public.get_my_doctor_id())
        )
    );

DROP POLICY IF EXISTS "Only admins can delete medical records" ON public.medical_records;
CREATE POLICY "Only admins can delete medical records"
    ON public.medical_records FOR DELETE
    TO authenticated
    USING (public.get_my_role() = 'admin');
