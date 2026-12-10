# REVA Care HMS — Hospital Management System

**University:** REVA University  
**Branch:** B.Tech Computer Science and Information Technology  
**Section:** A | **Team:** CSIT A6  
**Student:** Insha Ahmed (`R25EJ043`)  
**Course:** Web Application Development  

---

## Problem Statement

> *"Hospitals need a centralised management of patients, doctors, appointments, billing and medical records."*

REVA Care HMS solves this by unifying patient registration, doctor directory & availability, conflict-free appointment scheduling, itemized billing with printable invoices, and clinical medical records in one responsive web application backed by Supabase PostgreSQL and Row Level Security (RLS).

---

## Technology Stack

- **HTML5**: Semantic structure across landing, login, dashboard, and module pages
- **CSS3**: Custom design system (`style.css`, `dashboard.css`, `responsive.css`) with CSS variables, Flexbox, Grid, animations, and print styles
- **JavaScript (ES6+)**: Modular client-side application logic, form validation, DOM updates, and Supabase SDK integration
- **Supabase**:
  - **Supabase Auth**: Email/password login, signup, and session persistence
  - **Supabase PostgreSQL**: Normalized relational schema with foreign keys, indexes, triggers, and unique constraints
  - **Supabase Row Level Security (RLS)**: Database-level role enforcement for `admin`, `doctor`, and `receptionist`
- **Chart.js**: Dynamic Appointment Status & 7-Day Revenue visualizations
- **Lucide Icons**: Crisp, consistent medical & UI iconography

---

## Folder Structure

```text
hospital-management-system/
├── index.html                    # Landing portal & instant demo launcher
├── login.html                    # Supabase Auth login, signup & demo role selector
├── dashboard.html                # Live KPIs, Chart.js analytics, recent & upcoming tables
├── pages/
│   ├── patients.html             # Patient registration, search, filter, profile & CRUD
│   ├── doctors.html              # Doctor directory, availability, search & CRUD
│   ├── appointments.html         # Booking, rescheduling, status & double-booking prevention
│   ├── billing.html              # Itemized billing, simulated payments & print invoice
│   └── medical-records.html      # Diagnoses, prescriptions, vitals & clinical history
├── css/
│   ├── style.css                 # Theme tokens, buttons, tables, modals, print styles
│   ├── dashboard.css             # Sidebar shell, KPIs, charts, cards, auth layout
│   └── responsive.css            # Laptop, tablet and mobile breakpoints
├── js/
│   ├── config.js                 # Public Supabase URL & publishable key configuration
│   ├── demo-data.js              # Fictional sample dataset for offline Demo Mode
│   ├── supabase.js               # Data repository (Live Supabase + Demo localStorage)
│   ├── auth.js                   # Session management & role-based permissions
│   ├── app.js                    # Shared UI shell, toasts, confirm dialogs & dashboard
│   ├── patients.js               # Patient module logic
│   ├── doctors.js                # Doctor module logic
│   ├── appointments.js           # Appointment module & slot conflict checking
│   ├── billing.js                # Billing calculations, simulated payment & print
│   └── medical-records.js        # Clinical records CRUD & filtering
├── database/
│   ├── schema.sql                # Tables, sequences, indexes & triggers
│   ├── rls-policies.sql          # Role-based PostgreSQL RLS policies
│   ├── seed.sql                  # Fictional sample records for quick evaluation
│   └── setup-all.sql             # Combined one-shot SQL script for Supabase SQL Editor
├── assets/
│   └── hospital-logo.svg         # Custom vector emblem
└── documentation/
    ├── README.md
    ├── setup-guide.md
    ├── database-design.md
    ├── project-report.md
    └── viva-questions.md
```

---

## Running Locally (2 Ways)

### Option 1: Using VS Code Live Server (Recommended)
1. Open the `hospital-management-system` folder in VS Code.
2. Right-click `index.html` and choose **Open with Live Server**.
3. Open `http://127.0.0.1:5500/index.html` in your browser.

### Option 2: Using Python Built-in Server
```bash
cd hospital-management-system
python -m http.server 5500
```
Then open `http://localhost:5500/index.html`.

---

## Connecting to Live Supabase

`js/config.js` is pre-configured with your Supabase project URL (`https://apjvapngiudeilkjahmw.supabase.co`) and client-safe publishable key.

**Before signing in to Live Mode for the first time:**
1. Open your [Supabase Dashboard](https://supabase.com/dashboard/project/apjvapngiudeilkjahmw) → **SQL Editor**.
2. Copy and run `database/setup-all.sql` (or run `schema.sql`, then `rls-policies.sql`, then `seed.sql` in order).
3. Create your initial **Admin** account via `login.html` → **Create Staff Account** (select role `Admin`) or via Supabase **Authentication → Users**.
4. See [setup-guide.md](./setup-guide.md) for full details and troubleshooting.

---

## Live Mode vs Demo Mode

- **Live Supabase Mode** (Green badge `Live Supabase`): Reads and writes directly to Supabase PostgreSQL with RLS enforced.
- **Demo Mode** (Amber badge `Demo Mode (Local)` + top warning banner): Uses browser `localStorage` with preloaded fictional data so your team can test or present even without internet. Local saves are explicitly labelled as Demo Mode and never pretend to be cloud saves.

---

## Team Distribution Checklist (CSIT A6)

- Share the entire `hospital-management-system/` folder (safe to share — contains **zero** secret/service-role keys).
- Assign viva explanation areas across the team:
  - **Member 1**: UI/UX, Landing, Login & Dashboard (`index.html`, `login.html`, `dashboard.html`, CSS)
  - **Member 2**: Database Schema, Constraints & RLS (`database/*.sql`, `database-design.md`)
  - **Member 3**: Patient & Doctor Modules (`patients.js`, `doctors.js`)
  - **Member 4**: Appointment Double-Booking & Medical Records (`appointments.js`, `medical-records.js`)
  - **Member 5**: Billing Calculations, Print Invoice & Supabase Integration (`billing.js`, `supabase.js`, `auth.js`)
