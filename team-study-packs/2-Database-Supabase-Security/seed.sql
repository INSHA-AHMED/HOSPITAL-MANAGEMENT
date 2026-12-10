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
