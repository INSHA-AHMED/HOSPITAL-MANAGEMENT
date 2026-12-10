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
