# Project Report: Hospital Management System (REVA Care HMS)

**University:** REVA University  
**Program:** B.Tech in Computer Science and Information Technology (CSIT)  
**Section:** A | **Team:** CSIT A6  
**Student:** Insha Ahmed (`R25EJ043`)  
**Course:** Web Application Development  

---

## 1. Project Introduction

Modern healthcare facilities handle hundreds of patient interactions daily across reception desks, outpatient consultation rooms, diagnostic labs, and billing counters. **REVA Care HMS** is a web-based Hospital Management System designed to unify hospital administrative and clinical workflows inside one responsive, secure, and user-friendly dashboard. Built using core web standards (**HTML5, CSS3, JavaScript**) integrated with **Supabase (PostgreSQL + Auth + Row Level Security)**, the system delivers enterprise-grade healthcare management without heavy frontend frameworks.

---

## 2. Problem Statement

> *"Hospitals need a centralised management of patients, doctors, appointments, billing and medical records."*

When patient profiles, appointment schedules, prescriptions, and billing invoices live in disconnected registers or spreadsheets, clinics suffer from double-booked doctors, lost clinical histories, manual billing errors, and unauthorized data exposure. REVA Care HMS directly resolves this by providing a single relational database and unified web portal.

---

## 3. Objectives

1. Centralise **patient demographics**, contact records, and baseline medical histories.
2. Maintain a live **doctor directory** with specialization, department, consultation fee, and availability status.
3. Provide **conflict-free appointment scheduling** that prevents double-booking a doctor at the same date and time.
4. Automate **itemized billing calculations** (subtotal, tax, discount, balance) and generate **print-ready invoices**.
5. Digitise **clinical medical records** (diagnoses, vitals, prescriptions, doctor observations).
6. Enforce **role-based access control (RBAC)** for Admin, Doctor, and Receptionist roles at the PostgreSQL database level using Row Level Security (RLS).
7. Visualise real-time operational KPIs and charts on a live analytics dashboard.

---

## 4. Existing System and Its Limitations

Traditional small-to-medium clinics often rely on paper registers, standalone Excel files, or legacy desktop software:
- **Data Fragmentation:** Reception, doctors, and billing maintain separate files, causing duplicated data entry.
- **Double-Booking Errors:** Manual calendars easily allow two patients to be booked for the same doctor and time slot.
- **Slow Search & Retrieval:** Finding past prescriptions or patient history across physical folders delays consultation.
- **Billing Mistakes:** Manual subtotal/tax/balance calculations are error-prone and lack standardized printable invoices.
- **Weak Access Control:** Shared spreadsheets allow anyone to read confidential clinical diagnoses or modify financial figures.

---

## 5. Proposed System

REVA Care HMS replaces fragmented workflows with a centralised three-tier web application:
- **Unified Portal:** Clean sidebar-driven SaaS interface with real-time search, filters, modal workflows, confirmation dialogs, and toast notifications.
- **Single Source of Truth:** All modules read from and write to normalized PostgreSQL tables linked via UUID foreign keys.
- **Database-Enforced Integrity:** Unique partial indexes prevent appointment double-booking even under concurrent requests; RLS policies restrict sensitive tables by staff role.
- **Resilient Demonstration Support:** Includes a transparent **Local Demo Mode** (`localStorage`) alongside **Live Supabase Mode** so faculty evaluations can proceed seamlessly with or without internet access.

---

## 6. Technologies Used and Why

| Technology | Purpose | Why Chosen |
| :--- | :--- | :--- |
| **HTML5** | Page structure & semantic forms | Native browser support, semantic tags (`<main>`, `<aside>`, `<header>`, `<article>`), accessible form validation attributes. |
| **CSS3** | Styling, layout & print media | CSS Custom Properties, Flexbox, CSS Grid, keyframe transitions, responsive media queries, and `@media print` invoice formatting without external CSS bloat. |
| **JavaScript (ES6+)** | Application logic & DOM updates | Clean modular IIFE scripts, `async/await` Supabase API calls, dynamic filtering, real-time billing math, and zero build-step complexity. |
| **Supabase Auth** | Staff login & JWT session handling | Built-in secure authentication, password hashing, and user metadata triggers without writing a custom auth server. |
| **Supabase PostgreSQL** | Relational cloud database | Strong ACID compliance, foreign keys, check constraints, sequences, triggers, and instant REST/JS SDK via PostgREST. |
| **Row Level Security (RLS)** | Database-level authorization | Enforces role permissions inside PostgreSQL itself so unauthorized queries fail even if client JS is bypassed. |
| **Chart.js** | Dashboard analytics charts | Lightweight canvas-based doughnut and bar charts driven directly by live database aggregations. |
| **Lucide Icons** | Consistent UI iconography | Clean, crisp medical and dashboard vector icons via lightweight CDN script. |

---

## 7. System Architecture

```text
+-------------------------------------------------------------------+
|                   CLIENT BROWSER (Frontend)                       |
|  HTML5 Pages  +  CSS3 Design System  +  Modular Vanilla JS        |
|  (index, login, dashboard, patients, doctors, apts, billing, rec) |
+---------------------------------+---------------------------------+
                                  |
              +-------------------+-------------------+
              |                                       |
              v (Live Mode)                           v (Demo Mode)
+-----------------------------------+   +---------------------------+
|     SUPABASE CLOUD BACKEND        |   |   BROWSER LOCALSTORAGE    |
|  - Supabase Auth (JWT Sessions)   |   |   hms_demo_db_v1          |
|  - PostgREST API (HTTPS JSON)     |   |   hms_demo_session_v1     |
|  - PostgreSQL + RLS + Triggers    |   +---------------------------+
+-----------------------------------+
```

---

## 8. Frontend Implementation

The frontend uses a **multi-page modular architecture**. Every authenticated page shares the exact same shell rendered dynamically by `js/app.js` (`initShell`), which builds the role-aware sidebar, topbar status badge (`Live Supabase` vs `Demo Mode`), mobile drawer toggle, toast notification container, and promise-based confirmation dialog.

---

## 9. HTML Structure

- `index.html`: Executive hospital landing portal with problem statement, feature overview, and demo/login entry.
- `login.html`: Split-screen authentication card supporting Live Supabase Sign In, Staff Account Creation, and 1-click Demo Role login.
- `dashboard.html`: 5-card KPI grid, 2 Chart.js canvas containers, Recent Patients table, and Upcoming Appointments table.
- `pages/patients.html`, `doctors.html`, `appointments.html`, `billing.html`, `medical-records.html`: Dedicated module views featuring search/filter toolbars, responsive data tables or card grids, and modal dialogs for Create/Edit/Profile/Print operations.

---

## 10. CSS Styling

Styled across three focused stylesheets:
- `css/style.css`: Defines the healthcare palette (`--navy-900: #0f294a`, `--teal-600: #0d9488`, `--green-600: #059669`), typography, buttons, forms, status badges, tables, modals, toast notifications, loading spinners, and `@media print` rules for clean A4 invoice printing.
- `css/dashboard.css`: Defines the fixed navy sidebar, sticky topbar, KPI grid, Chart.js containers, doctor card grid, billing line-item editor, clinical record cards, and split login screen.
- `css/responsive.css`: Adapts grids and collapses the sidebar into a slide-over drawer at `<= 1200px`, `<= 992px`, `<= 768px`, and `<= 520px`.

---

## 11. JavaScript Functionality

- `js/config.js`: Holds public `SUPABASE_URL`, `SUPABASE_ANON_KEY`, hospital metadata, and `isSupabaseConfigured()`.
- `js/demo-data.js`: Generates realistic fictional sample records relative to today's date (`offsetDate`).
- `js/supabase.js`: Repository layer (`HMS.db`) exposing unified async methods (`list`, `create`, `update`, `remove`, `checkDoubleBooking`, `updatePayment`, `dashboard.getOverview`) that route transparently to Supabase or `localStorage`.
- `js/auth.js`: Manages session initialization, email login/signup, demo role switching, logout, and `HMS.auth.can(permission)` checks.
- `js/app.js` & module scripts (`patients.js`, `doctors.js`, `appointments.js`, `billing.js`, `medical-records.js`): Handle event listeners, client validation, DOM rendering, Chart.js lifecycle, and error/toast feedback.

---

## 12. Supabase Backend Integration

The official `@supabase/supabase-js@2` browser client initializes using the project URL and client-safe publishable key. Queries use PostgREST relational joins—for example:
```javascript
client.from('appointments')
  .select('*, patient:patients(id, patient_code, full_name, phone), doctor:doctors(id, doctor_code, full_name, specialization)')
```
This retrieves appointment rows joined with patient and doctor details in a single HTTPS request.

---

## 13. Database Tables and Relationships

Seven relational tables (`doctors`, `profiles`, `patients`, `appointments`, `bills`, `bill_items`, `medical_records`) enforce referential integrity with `FOREIGN KEY` constraints (`ON DELETE CASCADE` for child items like `bill_items` and `appointments` of deleted patients; `ON DELETE RESTRICT` to prevent deleting doctors who have medical records). Human-readable sequential codes (`PAT-1001`, `DOC-101`, `APT-1001`, `INV-1001`, `REC-1001`) are auto-generated by PostgreSQL sequences.

---

## 14. Authentication

Authentication uses **Supabase Auth** (`signInWithPassword`, `signUp`, `getSession`, `signOut`). Upon signup, the PostgreSQL trigger `on_auth_user_created` executes `public.handle_new_user()`, copying `full_name` and `role` from `raw_user_meta_data` into `public.profiles`. Protected pages invoke `HMS.auth.requireAuth()` on load and redirect unauthenticated visitors to `login.html`.

---

## 15. CRUD Operations

Every core module implements full **Create, Read, Update, and Delete**:
- **Patients:** Register (Create), Directory & Profile View (Read), Edit Info (Update), Confirmation-guarded Delete.
- **Doctors:** Add Specialist (Create), Card Grid & Availability Search (Read), Edit Details/Status (Update), Reference-safe Remove (Delete).
- **Appointments:** Book Slot with Conflict Check (Create), Filtered Schedule (Read), Reschedule & Status Updates (Update), Cancel/Delete.
- **Billing:** Generate Multi-item Invoice (Create), Invoice List & Printable View (Read), Simulated Payment Status Update (Update), Delete.
- **Medical Records:** Add Diagnosis & Prescription (Create), Patient History Timeline (Read), Edit Record (Update), Delete.

---

## 16. Security and RLS

- **No Secret Keys in Frontend:** Only the publishable key is placed in `js/config.js`; `service_role` / `sb_secret` keys are strictly excluded.
- **Database-Level RLS:** Even if someone opens browser DevTools and tries to call `supabase.from('medical_records').select()` while signed in as a Receptionist, PostgreSQL rejects the query via RLS (`42501` / empty result).
- **XSS Prevention:** All user-entered strings pass through `HMS.ui.escapeHtml()` before DOM insertion.

---

## 17. Testing

All modules were verified across both Demo Mode and Supabase client integration:
1. Navigation links across root and `pages/` sub-directory verified.
2. Form validations (required fields, email format, non-negative fees/prices, DOB-to-age calculation).
3. Full CRUD cycles verified in Patient, Doctor, Appointment, Billing, and Medical Records modules.
4. Search inputs and multi-criteria filters (gender, blood group, availability, status, date, patient) verified.
5. Double-booking prevention verified (both live pre-check warning and submission block for matching doctor + date + time).
6. Billing calculations verified (`subtotal`, `5% tax`, `discount`, `net total`, `balance`, `Paid / Partially Paid / Unpaid` auto-status, and print layout).
7. Role-based visibility & access restriction verified across Admin, Doctor, and Receptionist roles.
8. Responsive layouts checked across desktop, tablet, and mobile viewports.

---

## 18. Limitations

1. **Simulated Payments:** No live payment gateway (Razorpay/Stripe) is integrated; payments are counter/UPI/card status simulations for academic demonstration.
2. **Single-Facility Scope:** Designed for one hospital/clinic branch rather than multi-branch hospital chains.
3. **Appointment Slot Granularity:** Double-booking checks exact `(doctor_id, appointment_date, appointment_time)` matches rather than variable appointment durations (e.g., 15-minute vs 45-minute overlap windows).
4. **No Automated Email/SMS Reminders:** Appointment confirmations and invoices are viewed/printed in-browser without external SMS/SMTP triggers.

---

## 19. Future Enhancements

- Integration of an **Online Patient Portal** where patients can view their own prescriptions and book slots.
- **Duration-based slot interval overlap** checking using PostgreSQL `tstzrange` exclusion constraints.
- **Pharmacy Inventory & Lab Report PDF Uploads** using Supabase Storage buckets.
- **Automated Email/WhatsApp Notifications** via Supabase Edge Functions.
- **Audit Logging Table** tracking who created, modified, or deleted clinical and financial records.

---

## 20. Conclusion

**REVA Care HMS** demonstrates how foundational web technologies—**HTML5, CSS3, and modular JavaScript**—combined with **Supabase PostgreSQL and Row Level Security** can solve a real-world healthcare problem cleanly, securely, and responsively. It eliminates fragmented hospital paperwork while remaining transparent, maintainable, and ready for academic viva demonstration.
