-- ============================================================================
-- ALL-IN-ONE SUPABASE SETUP SCRIPT (Schema + RLS Policies + Seed Data)
-- Paste this entire file into Supabase SQL Editor and click RUN.
-- ============================================================================

-- ============================================================================
-- Hospital Management System - PostgreSQL Database Schema (Supabase)
-- REVA University | B.Tech CSIT | Section A | Team: CSIT A6
-- Student: Insha Ahmed (SRN: R25EJ043)
-- ============================================================================

-- Enable UUID generation extension if not already active
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- Sequences for human-readable IDs (PAT-1001, DOC-101, APT-1001, INV-1001, REC-1001)
-- ============================================================================
CREATE SEQUENCE IF NOT EXISTS seq_patient_code START 1001;
CREATE SEQUENCE IF NOT EXISTS seq_doctor_code START 101;
CREATE SEQUENCE IF NOT EXISTS seq_appointment_code START 1001;
CREATE SEQUENCE IF NOT EXISTS seq_bill_code START 1001;
CREATE SEQUENCE IF NOT EXISTS seq_record_code START 1001;

-- ============================================================================
-- 1. DOCTORS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.doctors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_code TEXT NOT NULL UNIQUE DEFAULT ('DOC-' || nextval('seq_doctor_code')),
    full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
    specialization TEXT NOT NULL,
    department TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    availability TEXT NOT NULL DEFAULT 'Available'
        CHECK (availability IN ('Available', 'In Consultation', 'On Leave', 'Off Duty')),
    consultation_fee NUMERIC(10, 2) NOT NULL DEFAULT 500.00 CHECK (consultation_fee >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 2. PROFILES TABLE (Linked to Supabase Auth users)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL DEFAULT 'receptionist'
        CHECK (role IN ('admin', 'doctor', 'receptionist')),
    doctor_id UUID NULL REFERENCES public.doctors(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 3. PATIENTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_code TEXT NOT NULL UNIQUE DEFAULT ('PAT-' || nextval('seq_patient_code')),
    full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
    date_of_birth DATE NOT NULL,
    age INTEGER NOT NULL CHECK (age >= 0 AND age <= 130),
    gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
    phone TEXT NOT NULL,
    email TEXT,
    address TEXT NOT NULL,
    blood_group TEXT NOT NULL
        CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
    medical_history TEXT NOT NULL DEFAULT 'No known allergies or chronic conditions recorded.',
    registration_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 4. APPOINTMENTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_code TEXT NOT NULL UNIQUE DEFAULT ('APT-' || nextval('seq_appointment_code')),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE RESTRICT,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Scheduled'
        CHECK (status IN ('Scheduled', 'Pending', 'Completed', 'Cancelled')),
    notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Prevent double-booking a doctor for the same date and time (unless cancelled)
CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_no_double_booking
    ON public.appointments (doctor_id, appointment_date, appointment_time)
    WHERE status <> 'Cancelled';

-- ============================================================================
-- 5. BILLS & BILL ITEMS TABLES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.bills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bill_code TEXT NOT NULL UNIQUE DEFAULT ('INV-' || nextval('seq_bill_code')),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    appointment_id UUID NULL REFERENCES public.appointments(id) ON DELETE SET NULL,
    bill_date DATE NOT NULL DEFAULT CURRENT_DATE,
    subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
    tax_percent NUMERIC(5, 2) NOT NULL DEFAULT 5.00 CHECK (tax_percent >= 0),
    tax_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
    discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    paid_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
    payment_status TEXT NOT NULL DEFAULT 'Unpaid'
        CHECK (payment_status IN ('Paid', 'Unpaid', 'Partially Paid')),
    payment_mode TEXT NOT NULL DEFAULT 'Simulated - Counter',
    notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bill_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bill_id UUID NOT NULL REFERENCES public.bills(id) ON DELETE CASCADE,
    service_name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Consultation'
        CHECK (category IN ('Consultation', 'Diagnostics', 'Pharmacy', 'Procedure', 'Room & Care')),
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
    line_total NUMERIC(10, 2) NOT NULL CHECK (line_total >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 6. MEDICAL RECORDS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.medical_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    record_code TEXT NOT NULL UNIQUE DEFAULT ('REC-' || nextval('seq_record_code')),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE RESTRICT,
    visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
    diagnosis TEXT NOT NULL,
    prescription TEXT NOT NULL,
    observations TEXT NOT NULL,
    vitals TEXT DEFAULT '',
    follow_up_date DATE NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- INDEXES FOR FREQUENTLY SEARCHED & FILTERED FIELDS
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_patients_full_name ON public.patients (full_name);
CREATE INDEX IF NOT EXISTS idx_patients_blood_group ON public.patients (blood_group);
CREATE INDEX IF NOT EXISTS idx_patients_reg_date ON public.patients (registration_date DESC);

CREATE INDEX IF NOT EXISTS idx_doctors_specialization ON public.doctors (specialization);
CREATE INDEX IF NOT EXISTS idx_doctors_department ON public.doctors (department);
CREATE INDEX IF NOT EXISTS idx_doctors_availability ON public.doctors (availability);

CREATE INDEX IF NOT EXISTS idx_appointments_date ON public.appointments (appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON public.appointments (status);
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON public.appointments (patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor ON public.appointments (doctor_id);

CREATE INDEX IF NOT EXISTS idx_bills_patient ON public.bills (patient_id);
CREATE INDEX IF NOT EXISTS idx_bills_status ON public.bills (payment_status);
CREATE INDEX IF NOT EXISTS idx_bills_date ON public.bills (bill_date DESC);
CREATE INDEX IF NOT EXISTS idx_bill_items_bill_id ON public.bill_items (bill_id);

CREATE INDEX IF NOT EXISTS idx_medical_records_patient ON public.medical_records (patient_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_doctor ON public.medical_records (doctor_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_visit_date ON public.medical_records (visit_date DESC);

-- ============================================================================
-- TRIGGER FUNCTIONS: Auto-update updated_at & Create Profile on Auth Signup
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_doctors_updated_at ON public.doctors;
CREATE TRIGGER trg_doctors_updated_at BEFORE UPDATE ON public.doctors
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_patients_updated_at ON public.patients;
CREATE TRIGGER trg_patients_updated_at BEFORE UPDATE ON public.patients
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_appointments_updated_at ON public.appointments;
CREATE TRIGGER trg_appointments_updated_at BEFORE UPDATE ON public.appointments
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_bills_updated_at ON public.bills;
CREATE TRIGGER trg_bills_updated_at BEFORE UPDATE ON public.bills
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_medical_records_updated_at ON public.medical_records;
CREATE TRIGGER trg_medical_records_updated_at BEFORE UPDATE ON public.medical_records
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Automatically create a profile row when a new Supabase Auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, email, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'role', 'receptionist')
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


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


-- ============================================================================
-- Hospital Management System - Fictional Demo Seed Data
-- Run AFTER schema.sql and rls-policies.sql in Supabase SQL Editor.
-- All names, contacts, and clinical notes are 100% fictional.
-- ============================================================================

-- 1. Seed Doctors
INSERT INTO public.doctors (id, doctor_code, full_name, specialization, department, phone, email, availability, consultation_fee)
VALUES
    ('11111111-1111-4111-8111-111111111101', 'DOC-101', 'Dr. Aarav Sharma', 'Cardiology', 'Heart & Vascular', '+91 98450 11001', 'aarav.sharma@revahealth.demo', 'Available', 900.00),
    ('11111111-1111-4111-8111-111111111102', 'DOC-102', 'Dr. Priya Nair', 'Pediatrics', 'Child Care', '+91 98450 11002', 'priya.nair@revahealth.demo', 'Available', 650.00),
    ('11111111-1111-4111-8111-111111111103', 'DOC-103', 'Dr. Rohan Kulkarni', 'Orthopedics', 'Bone & Joint', '+91 98450 11003', 'rohan.kulkarni@revahealth.demo', 'In Consultation', 800.00),
    ('11111111-1111-4111-8111-111111111104', 'DOC-104', 'Dr. Meera Iyer', 'Neurology', 'Neurosciences', '+91 98450 11004', 'meera.iyer@revahealth.demo', 'Available', 1100.00),
    ('11111111-1111-4111-8111-111111111105', 'DOC-105', 'Dr. Vikram Menon', 'General Medicine', 'Outpatient Care', '+91 98450 11005', 'vikram.menon@revahealth.demo', 'Available', 500.00),
    ('11111111-1111-4111-8111-111111111106', 'DOC-106', 'Dr. Ananya Deshmukh', 'Dermatology', 'Skin & Aesthetics', '+91 98450 11006', 'ananya.deshmukh@revahealth.demo', 'On Leave', 700.00)
ON CONFLICT (id) DO NOTHING;

-- 2. Seed Patients (Fictional Records)
INSERT INTO public.patients (id, patient_code, full_name, date_of_birth, age, gender, phone, email, address, blood_group, medical_history, registration_date)
VALUES
    ('22222222-2222-4222-8222-222222222201', 'PAT-1001', 'Siddharth Verma', '1991-04-14', 35, 'Male', '+91 99001 22001', 'siddharth.v@example.demo', '42 Yelahanka New Town, Bengaluru', 'O+', 'Mild seasonal rhinitis; no drug allergies.', CURRENT_DATE - INTERVAL '18 days'),
    ('22222222-2222-4222-8222-222222222202', 'PAT-1002', 'Kavya Reddy', '1997-08-23', 29, 'Female', '+91 99001 22002', 'kavya.r@example.demo', '19 Hebbal Ring Road, Bengaluru', 'A+', 'Allergic to penicillin. Occasional migraine.', CURRENT_DATE - INTERVAL '14 days'),
    ('22222222-2222-4222-8222-222222222203', 'PAT-1003', 'Raghavendra Rao', '1968-11-05', 58, 'Male', '+91 99001 22003', 'raghav.rao@example.demo', '78 Malleshwaram 8th Cross, Bengaluru', 'B+', 'Controlled Stage-1 hypertension; on regular checkups.', CURRENT_DATE - INTERVAL '10 days'),
    ('22222222-2222-4222-8222-222222222204', 'PAT-1004', 'Neha Kapoor', '2001-02-19', 25, 'Female', '+91 99001 22004', 'neha.k@example.demo', '114 Indiranagar 100ft Rd, Bengaluru', 'AB+', 'No chronic conditions. Lactose intolerant.', CURRENT_DATE - INTERVAL '6 days'),
    ('22222222-2222-4222-8222-222222222205', 'PAT-1005', 'Aryan Joshi', '2018-06-11', 8, 'Male', '+91 99001 22005', 'parent.joshi@example.demo', '25 Sahakar Nagar, Bengaluru', 'O-', 'Up to date on pediatric immunizations.', CURRENT_DATE - INTERVAL '3 days'),
    ('22222222-2222-4222-8222-222222222206', 'PAT-1006', 'Lakshmi Narayanan', '1979-09-30', 47, 'Female', '+91 99001 22006', 'lakshmi.n@example.demo', '9 Jayanagar 4th Block, Bengaluru', 'B-', 'Type 2 diabetes managed with diet and Metformin.', CURRENT_DATE - INTERVAL '1 day'),
    ('22222222-2222-4222-8222-222222222207', 'PAT-1007', 'Devansh Malhotra', '1986-01-22', 40, 'Male', '+91 99001 22007', 'devansh.m@example.demo', '61 Jakkur Plantation Rd, Bengaluru', 'A-', 'Previous right ankle sprain (2024); recovered.', CURRENT_DATE)
ON CONFLICT (id) DO NOTHING;

-- 3. Seed Appointments
INSERT INTO public.appointments (id, appointment_code, patient_id, doctor_id, appointment_date, appointment_time, reason, status, notes)
VALUES
    ('33333333-3333-4333-8333-333333333301', 'APT-1001', '22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111101', CURRENT_DATE, '09:30:00', 'Routine cardiac & blood pressure follow-up', 'Scheduled', 'Bring previous ECG report'),
    ('33333333-3333-4333-8333-333333333302', 'APT-1002', '22222222-2222-4222-8222-222222222205', '11111111-1111-4111-8111-111111111102', CURRENT_DATE, '11:00:00', 'Annual pediatric wellness checkup', 'Pending', 'Guardian accompanied'),
    ('33333333-3333-4333-8333-333333333303', 'APT-1003', '22222222-2222-4222-8222-222222222207', '11111111-1111-4111-8111-111111111103', CURRENT_DATE, '14:30:00', 'Post-exercise knee stiffness consultation', 'Scheduled', ''),
    ('33333333-3333-4333-8333-333333333304', 'APT-1004', '22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111104', CURRENT_DATE + INTERVAL '1 day', '10:30:00', 'Recurring migraine evaluation', 'Scheduled', 'Track headache frequency'),
    ('33333333-3333-4333-8333-333333333305', 'APT-1005', '22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111105', CURRENT_DATE - INTERVAL '3 days', '10:00:00', 'Seasonal cold and sore throat', 'Completed', 'Prescription issued'),
    ('33333333-3333-4333-8333-333333333306', 'APT-1006', '22222222-2222-4222-8222-222222222206', '11111111-1111-4111-8111-111111111105', CURRENT_DATE - INTERVAL '1 day', '16:00:00', 'Fasting glucose review', 'Completed', 'HbA1c improved'),
    ('33333333-3333-4333-8333-333333333307', 'APT-1007', '22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111106', CURRENT_DATE + INTERVAL '2 days', '15:00:00', 'Skin allergy rash review', 'Cancelled', 'Rescheduled due to doctor leave')
ON CONFLICT (id) DO NOTHING;

-- 4. Seed Bills & Bill Items
INSERT INTO public.bills (id, bill_code, patient_id, appointment_id, bill_date, subtotal, tax_percent, tax_amount, discount_amount, total_amount, paid_amount, payment_status, payment_mode, notes)
VALUES
    ('44444444-4444-4444-8444-444444444401', 'INV-1001', '22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333305', CURRENT_DATE - INTERVAL '3 days', 850.00, 5.00, 42.50, 0.00, 892.50, 892.50, 'Paid', 'Simulated - UPI', 'Outpatient visit settled'),
    ('44444444-4444-4444-8444-444444444402', 'INV-1002', '22222222-2222-4222-8222-222222222206', '33333333-3333-4333-8333-333333333306', CURRENT_DATE - INTERVAL '1 day', 1450.00, 5.00, 72.50, 50.00, 1472.50, 800.00, 'Partially Paid', 'Simulated - Card', 'Balance due on next visit'),
    ('44444444-4444-4444-8444-444444444403', 'INV-1003', '22222222-2222-4222-8222-222222222203', '33333333-3333-4333-8333-333333333301', CURRENT_DATE, 2100.00, 5.00, 105.00, 0.00, 2205.00, 0.00, 'Unpaid', 'Simulated - Counter', 'Cardiology + ECG')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.bill_items (id, bill_id, service_name, category, quantity, unit_price, line_total)
VALUES
    ('55555555-5555-4555-8555-555555555501', '44444444-4444-4444-8444-444444444401', 'General Consultation (Dr. Vikram Menon)', 'Consultation', 1, 500.00, 500.00),
    ('55555555-5555-4555-8555-555555555502', '44444444-4444-4444-8444-444444444401', 'Pharmacy Prescription Pack', 'Pharmacy', 1, 350.00, 350.00),
    ('55555555-5555-4555-8555-555555555503', '44444444-4444-4444-8444-444444444402', 'General Consultation (Dr. Vikram Menon)', 'Consultation', 1, 500.00, 500.00),
    ('55555555-5555-4555-8555-555555555504', '44444444-4444-4444-8444-444444444402', 'HbA1c & Lipid Profile Panel', 'Diagnostics', 1, 950.00, 950.00),
    ('55555555-5555-4555-8555-555555555505', '44444444-4444-4444-8444-444444444403', 'Cardiology Consultation (Dr. Aarav Sharma)', 'Consultation', 1, 900.00, 900.00),
    ('55555555-5555-4555-8555-555555555506', '44444444-4444-4444-8444-444444444403', '12-Lead ECG & Blood Pressure Monitoring', 'Diagnostics', 1, 1200.00, 1200.00)
ON CONFLICT (id) DO NOTHING;

-- 5. Seed Medical Records
INSERT INTO public.medical_records (id, record_code, patient_id, doctor_id, visit_date, diagnosis, prescription, observations, vitals, follow_up_date)
VALUES
    ('66666666-6666-4666-8666-666666666601', 'REC-1001', '22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111105', CURRENT_DATE - INTERVAL '3 days', 'Acute Viral Nasopharyngitis', 'Paracetamol 500mg SOS, Cetirizine 10mg OD for 5 days, Warm saline gargles', 'Mild pharyngeal erythema; lungs clear on auscultation.', 'BP: 118/76 mmHg | Temp: 99.4 F | SpO2: 99%', CURRENT_DATE + INTERVAL '7 days'),
    ('66666666-6666-4666-8666-666666666602', 'REC-1002', '22222222-2222-4222-8222-222222222206', '11111111-1111-4111-8111-111111111105', CURRENT_DATE - INTERVAL '1 day', 'Type 2 Diabetes Mellitus (Well Controlled)', 'Continue Metformin 500mg BD after meals; low-glycemic diet plan', 'HbA1c reduced from 7.2% to 6.6%. Advised daily 30-min brisk walk.', 'BP: 124/80 mmHg | FBS: 108 mg/dL | BMI: 24.8', CURRENT_DATE + INTERVAL '90 days'),
    ('66666666-6666-4666-8666-666666666603', 'REC-1003', '22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111101', CURRENT_DATE - INTERVAL '10 days', 'Essential Hypertension - Stage 1', 'Amlodipine 5mg OD morning; dietary sodium restriction (<2g/day)', 'Heart sounds S1 S2 normal, no murmur. Home BP log reviewed.', 'BP: 134/84 mmHg | HR: 74 bpm | SpO2: 98%', CURRENT_DATE)
ON CONFLICT (id) DO NOTHING;

-- Advance sequences past seeded numbers so new inserts never collide
SELECT setval('seq_doctor_code', GREATEST((SELECT COALESCE(MAX(substring(doctor_code FROM '[0-9]+$')::int), 100) FROM public.doctors), 106));
SELECT setval('seq_patient_code', GREATEST((SELECT COALESCE(MAX(substring(patient_code FROM '[0-9]+$')::int), 1000) FROM public.patients), 1007));
SELECT setval('seq_appointment_code', GREATEST((SELECT COALESCE(MAX(substring(appointment_code FROM '[0-9]+$')::int), 1000) FROM public.appointments), 1007));
SELECT setval('seq_bill_code', GREATEST((SELECT COALESCE(MAX(substring(bill_code FROM '[0-9]+$')::int), 1000) FROM public.bills), 1003));
SELECT setval('seq_record_code', GREATEST((SELECT COALESCE(MAX(substring(record_code FROM '[0-9]+$')::int), 1000) FROM public.medical_records), 1003));

