# Database Design & Security Architecture

## 1. Overview

REVA Care HMS uses a normalized **PostgreSQL** relational database hosted on **Supabase**, consisting of **7 tables**, **5 sequences** for human-readable medical codes (`PAT-1001`, `DOC-101`, `APT-1001`, `INV-1001`, `REC-1001`), **2 trigger functions**, **1 partial unique index** for double-booking prevention, and **Row Level Security (RLS)** policies on every table.

---

## 2. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "links 1:1"
    DOCTORS ||--o{ PROFILES : "optional doctor_id"
    PATIENTS ||--o{ APPOINTMENTS : "books"
    DOCTORS ||--o{ APPOINTMENTS : "attends"
    PATIENTS ||--o{ BILLS : "billed to"
    APPOINTMENTS ||--o{ BILLS : "optional link"
    BILLS ||--|{ BILL_ITEMS : "contains"
    PATIENTS ||--o{ MEDICAL_RECORDS : "has history"
    DOCTORS ||--o{ MEDICAL_RECORDS : "authors"
```

---

## 3. Table Specifications

### 3.1 `public.doctors`
Stores hospital physicians, departments, duty status, and standard consultation fee.
- **PK:** `id` (`UUID`, `DEFAULT gen_random_uuid()`)
- **Unique:** `doctor_code` (`DOC-101`, ...), `email`
- **Checks:** `availability IN ('Available', 'In Consultation', 'On Leave', 'Off Duty')`, `consultation_fee >= 0`

### 3.2 `public.profiles`
Extends Supabase `auth.users` with application role metadata.
- **PK / FK:** `id` (`UUID REFERENCES auth.users(id) ON DELETE CASCADE`)
- **FK:** `doctor_id` (`UUID NULL REFERENCES public.doctors(id) ON DELETE SET NULL`)
- **Check:** `role IN ('admin', 'doctor', 'receptionist')`
- **Auto-Population:** Trigger `on_auth_user_created` executes `handle_new_user()` after every `auth.users` insert.

### 3.3 `public.patients`
Centralized patient demographics, contact details, blood group, and basic allergy/history summary.
- **PK:** `id` (`UUID`)
- **Unique:** `patient_code` (`PAT-1001`, ...)
- **Checks:** `age BETWEEN 0 AND 130`, `gender IN ('Male', 'Female', 'Other')`, `blood_group IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')`

### 3.4 `public.appointments`
Links patients to doctors at a specific date and time slot.
- **PK:** `id` (`UUID`)
- **FKs:** `patient_id -> patients(id) ON DELETE CASCADE`, `doctor_id -> doctors(id) ON DELETE RESTRICT`
- **Check:** `status IN ('Scheduled', 'Pending', 'Completed', 'Cancelled')`
- **Double-Booking Prevention (Database Constraint):**
  ```sql
  CREATE UNIQUE INDEX idx_appointments_no_double_booking
      ON public.appointments (doctor_id, appointment_date, appointment_time)
      WHERE status <> 'Cancelled';
  ```
  This guarantees at the database level that two non-cancelled appointments cannot occupy the same `(doctor_id, appointment_date, appointment_time)` tuple.

### 3.5 `public.bills` & `public.bill_items`
Normalized header/line-item billing model (3NF — avoids duplicating service details inside `bills`).
- **`bills`:** `bill_code` (`INV-1001`), `patient_id` (FK), `appointment_id` (nullable FK), `subtotal`, `tax_percent`, `tax_amount`, `discount_amount`, `total_amount`, `paid_amount`, `payment_status IN ('Paid', 'Unpaid', 'Partially Paid')`, `payment_mode`
- **`bill_items`:** `bill_id` (FK `ON DELETE CASCADE`), `service_name`, `category IN ('Consultation', 'Diagnostics', 'Pharmacy', 'Procedure', 'Room & Care')`, `quantity > 0`, `unit_price >= 0`, `line_total >= 0`

### 3.6 `public.medical_records`
Stores clinical visits, vitals, diagnoses, prescriptions, and follow-up dates.
- **PK:** `id` (`UUID`)
- **Unique:** `record_code` (`REC-1001`, ...)
- **FKs:** `patient_id -> patients(id) ON DELETE CASCADE`, `doctor_id -> doctors(id) ON DELETE RESTRICT`

---

## 4. Indexes for Search & Filter Performance

- `idx_patients_full_name`, `idx_patients_blood_group`, `idx_patients_reg_date`
- `idx_doctors_specialization`, `idx_doctors_department`, `idx_doctors_availability`
- `idx_appointments_date`, `idx_appointments_status`, `idx_appointments_patient`, `idx_appointments_doctor`
- `idx_bills_patient`, `idx_bills_status`, `idx_bills_date`, `idx_bill_items_bill_id`
- `idx_medical_records_patient`, `idx_medical_records_doctor`, `idx_medical_records_visit_date`

---

## 5. Row Level Security (RLS) Matrix

Helper functions `public.get_my_role()` and `public.get_my_doctor_id()` use `SECURITY DEFINER` to read `public.profiles` cleanly without policy recursion.

| Table | Admin | Doctor | Receptionist |
| :--- | :--- | :--- | :--- |
| `profiles` | View/Insert/Update all | View & update own name | View & update own name |
| `doctors` | Full CRUD | Read-only | Read-only |
| `patients` | Full CRUD | Read-only | Read, Insert, Update (No Delete) |
| `appointments` | Full CRUD | View & update assigned appointments | Read, Insert, Update (No Delete) |
| `bills` & `bill_items` | Full CRUD | **No Access** | Read, Insert, Update (No Delete) |
| `medical_records` | Full CRUD | View all; Insert & Update own records | **No Access** |
