# Viva Preparation Guide: 55+ Questions & Answers

**Project:** Hospital Management System (REVA Care HMS)  
**Team:** CSIT A6 | **Student:** Insha Ahmed (`R25EJ043`)  

These answers are written in clear, natural language so you can explain them confidently to faculty evaluators.

---

## Section A: HTML5 & Web Basics

### 1. What is HTML?
**Answer:** HTML stands for **HyperText Markup Language**. It is the standard markup language used to define the structure and content of web pages using elements/tags like `<header>`, `<main>`, `<form>`, and `<table>`.

### 2. What is HTML5 and what semantic tags did you use?
**Answer:** HTML5 is the fifth major version of HTML, introducing semantic layout elements, native form validation (`required`, `type="email"`, `type="date"`), and `<canvas>`. In our project, we used `<aside>` for the sidebar, `<header>` for the topbar, `<main>` for page content, `<article>` for medical record cards, and `<canvas>` for Chart.js charts.

### 3. Why did you use `<form>` with `required` and `type="date"` / `type="email"`?
**Answer:** Native HTML5 input types provide immediate browser-level validation and mobile-friendly keyboards (like date pickers and email keyboards) before our JavaScript validation runs.

### 4. What is the difference between `<div>` and `<section>` or `<article>`?
**Answer:** `<div>` is a generic non-semantic container used purely for layout or styling, whereas `<section>` groups related thematic content and `<article>` represents a self-contained item such as a patient's medical record card.

### 5. Why are `<script>` tags placed at the bottom of `<body>`?
**Answer:** Placing `<script>` tags at the end of `<body>` ensures the HTML DOM finishes parsing first so the page renders faster and scripts can reliably find DOM elements when `DOMContentLoaded` fires.

---

## Section B: CSS3 & Responsive Design

### 6. What is CSS?
**Answer:** CSS stands for **Cascading Style Sheets**. It controls the visual presentation of HTML elements—colors, typography, spacing, layout grids, hover animations, and print styles.

### 7. What are CSS Custom Properties (Variables) and how did you use them?
**Answer:** CSS variables (like `--navy-900: #0f294a;` and `--teal-600: #0d9488;`) are defined inside `:root` in `css/style.css` and reused with `var(--navy-900)`. They keep our hospital color palette consistent and make theme updates easy from one place.

### 8. Explain the difference between Flexbox and CSS Grid in your project.
**Answer:** **Flexbox** is one-dimensional (row or column), which we used for the topbar, button alignment, sidebar navigation items, and modal headers. **CSS Grid** is two-dimensional (rows and columns), which we used for the 5-column KPI dashboard, 2-column charts grid, 3-column doctor cards, and form grids.

### 9. How did you make the application responsive for laptop, tablet, and mobile?
**Answer:** In `css/responsive.css`, we used `@media` queries at breakpoints (`1200px`, `992px`, `768px`, `520px`). On screens `<= 992px`, the fixed sidebar slides off-screen (`transform: translateX(-100%)`) and opens as a drawer via a hamburger toggle button, while multi-column grids stack cleanly into 2 or 1 columns.

### 10. How does your "Print Invoice" feature work using CSS?
**Answer:** In `css/style.css`, we wrote `@media print` rules. When the user clicks **Print Invoice**, JavaScript adds the `printing-invoice` class to `<body>` and calls `window.print()`. Our `@media print` CSS hides the sidebar, topbar, buttons, and background wrapper, leaving only the clean `.invoice-sheet` formatted for printing or Save as PDF.

---

## Section C: JavaScript & DOM

### 11. What is JavaScript?
**Answer:** JavaScript is a high-level, interpreted programming language that adds interactivity, dynamic DOM updates, form validation, calculations, and asynchronous backend communication (`fetch`/Supabase SDK) to web pages.

### 12. What is the DOM?
**Answer:** DOM stands for **Document Object Model**. When the browser loads an HTML page, it builds a tree of JavaScript objects representing every element. JavaScript uses the DOM API (`document.getElementById`, `querySelector`, `innerHTML`) to read inputs and update the screen dynamically without reloading the page.

### 13. What is an event listener?
**Answer:** An event listener (`element.addEventListener('click', handler)`) waits for a specific user or browser action—such as clicking a button, submitting a form, or typing in a search box—and executes a callback function when that event occurs.

### 14. Why did you wrap your JS modules in an IIFE `(function () { ... })()`?
**Answer:** An **Immediately Invoked Function Expression (IIFE)** creates a private scope for local variables (like `allPatients` or `editingId`) so different JS files don't accidentally overwrite each other's global variables. Only intentional APIs are exposed on `window.HMS`.

### 15. What are `async` and `await` and why are they used here?
**Answer:** Database requests to Supabase travel over the network and return **Promises**. Using `async/await` lets us write asynchronous database calls cleanly like synchronous code, wrapped in `try/catch` blocks to show loading spinners and handle errors gracefully.

### 16. How did you prevent Cross-Site Scripting (XSS) when rendering database data?
**Answer:** Every dynamic string from user input or the database is passed through `window.HMS.ui.escapeHtml()` before inserting into HTML templates, converting `<`, `>`, `&`, `"`, and `'` into safe HTML entities.

### 17. How does live search and filtering work without reloading the page?
**Answer:** When data loads from Supabase (or demo storage), we keep it cached in an array (e.g., `allPatients`). On every `input` or `change` event on the search box or dropdown filters, `applyFilters()` filters the array in memory using `.filter()` and re-renders the table DOM immediately.

### 18. Why did you build a custom confirmation modal instead of `window.confirm()`?
**Answer:** Browser `window.confirm()` blocks the main thread and looks dated. We built a styled Promise-based modal (`HMS.ui.confirm(...)`) that matches our hospital UI and returns `Promise<boolean>` so callers can simply `const ok = await ui.confirm(...)`.

---

## Section D: Supabase & PostgreSQL

### 19. What is Supabase?
**Answer:** Supabase is an open-source **Backend-as-a-Service (BaaS)** built on top of **PostgreSQL**. It provides a hosted Postgres database, instant REST APIs (via PostgREST), Authentication, and Row Level Security without needing to build and host a separate Express/Node server.

### 20. What is PostgreSQL?
**Answer:** PostgreSQL is a powerful, open-source, object-relational database management system (RDBMS) known for strict ACID compliance, rich constraints, triggers, indexing, and SQL standards support.

### 21. What is CRUD?
**Answer:** **CRUD** stands for **Create, Read, Update, and Delete**—the four fundamental operations on persistent data. In SQL they correspond to `INSERT`, `SELECT`, `UPDATE`, and `DELETE`.

### 22. What is a Primary Key (PK)?
**Answer:** A Primary Key uniquely identifies each row in a table and cannot be `NULL` or duplicated. In our schema, every table uses a `UUID` Primary Key generated automatically by `gen_random_uuid()`, alongside a unique human-readable code like `PAT-1001`.

### 23. What is a Foreign Key (FK)?
**Answer:** A Foreign Key is a column in one table that references the Primary Key of another table to enforce referential integrity. For example, `appointments.patient_id` references `patients.id` and `appointments.doctor_id` references `doctors.id`.

### 24. Why did you use `ON DELETE CASCADE` on `patients` vs `ON DELETE RESTRICT` on `doctors` in `appointments`?
**Answer:** If a patient record is deleted by an admin, their dependent appointments/items cascade cleanly (`ON DELETE CASCADE`). However, we used `ON DELETE RESTRICT` for `doctor_id` so an admin cannot accidentally delete a doctor who still has medical records or appointments referencing them.

### 25. What are `CHECK` constraints and give examples from your schema?
**Answer:** `CHECK` constraints validate column values inside PostgreSQL before saving. Examples in `schema.sql`: `age >= 0 AND age <= 130`, `consultation_fee >= 0`, `quantity > 0`, and `status IN ('Scheduled', 'Pending', 'Completed', 'Cancelled')`.

### 26. What are database sequences and why did you create them?
**Answer:** PostgreSQL sequences (`seq_patient_code`, `seq_doctor_code`, etc.) are atomic counters that generate sequential hospital IDs like `PAT-1001`, `PAT-1002`, `DOC-101` automatically as default column values, ensuring zero ID collisions.

### 27. What are triggers and how did you use them?
**Answer:** A trigger automatically runs a PL/pgSQL function on a table event (`INSERT` or `UPDATE`). We used:
1. `handle_updated_at()` on `BEFORE UPDATE` to automatically refresh `updated_at = now()`.
2. `handle_new_user()` on `AFTER INSERT ON auth.users` to automatically create a matching row in `public.profiles`.

### 28. What are database indexes and why did you add them?
**Answer:** Indexes are fast lookup structures (like a book's index) that speed up `WHERE` and `ORDER BY` queries without scanning the entire table. We indexed `patients(full_name)`, `doctors(specialization)`, `appointments(appointment_date, status)`, `bills(payment_status)`, and `medical_records(visit_date)`.

### 29. Why did you separate `bills` and `bill_items` into two tables?
**Answer:** That follows **Database Normalization (3NF)**. One bill can have multiple services (consultation, ECG, pharmacy). Storing items in a child `bill_items` table linked by `bill_id` avoids repeating patient/bill header data or limiting the number of services per bill.

---

## Section E: Authentication, Authorization & RLS

### 30. What is the difference between Authentication and Authorization?
**Answer:**
- **Authentication** verifies *who you are* (login with email and password via Supabase Auth, receiving a JWT token).
- **Authorization** verifies *what you are allowed to do* (Admin vs Doctor vs Receptionist permissions).

### 31. What is Row Level Security (RLS)?
**Answer:** Row Level Security is a PostgreSQL security feature that attaches SQL access policies directly to database tables. For every `SELECT`, `INSERT`, `UPDATE`, or `DELETE`, PostgreSQL checks the current authenticated user (`auth.uid()`) and their role before returning or modifying any row.

### 32. Why is hiding buttons in JavaScript NOT enough for security?
**Answer:** Because client-side JavaScript runs in the user's browser and can be inspected or bypassed via DevTools. Enforcing permissions with **Supabase RLS** ensures the PostgreSQL database itself blocks unauthorized reads or writes.

### 33. Why did you write `get_my_role()` with `SECURITY DEFINER` in `rls-policies.sql`?
**Answer:** If an RLS policy on `profiles` queried `profiles` directly without `SECURITY DEFINER`, PostgreSQL would trigger infinite policy recursion. Marking `get_my_role()` as `SECURITY DEFINER` lets the helper read the user's role safely once.

### 34. Explain the role permissions in your Hospital Management System.
**Answer:**
- **Admin:** Full access to doctors, patients, appointments, billing, and medical records.
- **Doctor:** Read-only access to patients/doctors; view & update assigned appointments; view, create, and edit medical records; **no access** to billing.
- **Receptionist:** Register/edit patients, book/manage appointments, and create/update billing & simulated payments; **no access** to clinical medical records.

### 35. Why must you NEVER put the Supabase `service_role` / secret key in `js/config.js`?
**Answer:** The secret/service-role key bypasses all Row Level Security policies and grants full admin control over the database. Anyone viewing page source in the browser could steal it. Frontend apps must only use the public `SUPABASE_ANON_KEY` (`sb_publishable_...`), which relies on JWT + RLS.

---

## Section F: Application Workflows & Architecture

### 36. How does data move from an HTML form into the Supabase database?
**Answer:**
1. User fills the modal form and clicks Submit.
2. JS intercepts the `submit` event (`e.preventDefault()`) and validates inputs.
3. JS calls our repository method (e.g., `HMS.db.patients.create(payload)`).
4. `supabase.js` sends an HTTPS `POST` request via `@supabase/supabase-js` to PostgREST with the user's JWT in the `Authorization` header.
5. PostgreSQL verifies RLS policies, checks table constraints, generates the `UUID` and `PAT-XXXX` code, inserts the row, and returns the saved JSON.
6. The UI closes the modal, shows a toast notification, and refreshes the table.

### 37. How does your appointment double-booking prevention work?
**Answer:** We protect against double-booking at **two layers**:
1. **Frontend Check (`checkDoubleBooking`):** When selecting doctor, date, and time, JS checks active non-cancelled appointments and warns the user immediately if the slot is taken.
2. **Database Constraint (`idx_appointments_no_double_booking`):** A PostgreSQL unique partial index on `(doctor_id, appointment_date, appointment_time) WHERE status <> 'Cancelled'` guarantees that even simultaneous requests cannot double-book a doctor. Cancelled slots automatically become available again!

### 38. How are Dashboard KPIs and Charts generated?
**Answer:** Nothing on the dashboard is hardcoded. `HMS.db.dashboard.getOverview()` fetches live lists of patients, doctors, appointments, and bills, calculates totals, today's appointments, pending counts, status distributions, and 7-day daily billed/collected revenue arrays, and passes them to **Chart.js** (`doughnut` and `bar` charts).

### 39. How does Billing auto-calculation work?
**Answer:** Each line item computes `quantity × unit_price`. Summing all rows gives `subtotal`. Then `tax_amount = subtotal × (tax_percent / 100)`, `total_amount = subtotal + tax_amount - discount_amount`, and `payment_status` automatically resolves to `Paid`, `Partially Paid`, or `Unpaid` based on `paid_amount`.

### 40. Why did you label billing payments as "Simulated"?
**Answer:** Integrating a real payment gateway (like Razorpay or Stripe) requires merchant KYC and server-side webhook verification, which is out of scope for an academic demo. Therefore, we clearly label all payment status updates (`Simulated - Counter`, `Simulated - UPI`, etc.) as simulated.

### 41. How does Demo Mode differ from Live Supabase Mode?
**Answer:** When running in Demo Mode, data is stored in browser `localStorage` (`hms_demo_db_v1`), and the UI displays an explicit amber **Demo Mode Active** banner and pill so it never misleads anyone into thinking local edits were persisted to the cloud database.

### 42. How did you link relational data in `supabase.js` without writing manual SQL joins in the browser?
**Answer:** Supabase PostgREST supports embedded resource syntax via foreign keys, such as `.select('*, patient:patients(full_name), doctor:doctors(full_name)')`, which returns nested JSON objects automatically.

### 43. How do you handle errors when a database constraint or RLS rule rejects an action?
**Answer:** `handleSupabaseError()` inspects PostgreSQL error codes—for instance `23505` (unique violation / double-booking), `23503` (foreign key reference), and `42501` (RLS permission denied)—and translates them into clear, human-readable error toasts.

### 44. How does the Patient Profile modal aggregate data from multiple modules?
**Answer:** When clicking the eye icon on a patient row, `openProfileModal()` displays demographics and baseline history, then queries appointments and (if permitted by role) medical records filtered by `patient_id` to give doctors and staff a 360-degree view.

### 45. What happens when a patient is registered via Date of Birth?
**Answer:** Changing the DOB input fires a `change` event that calls `computeAgeFromDob(dob)`, accurately adjusting for month and day to auto-populate the `Age` field before saving.

---

## Section G: Testing, Design & Viva Strategy

### 46. How does your application handle empty states and loading states?
**Answer:** Before every async fetch, `ui.renderLoading()` displays an animated spinner. If the query returns zero records or filters match nothing, `ui.renderEmpty()` shows a clean icon and helpful prompt. If a network/DB error occurs, `ui.renderError()` displays the reason with a **Try Again** button.

### 47. What happens if an unauthenticated user types `dashboard.html` or `pages/patients.html` directly in the URL bar?
**Answer:** On page load, `ui.initShell()` calls `HMS.auth.requireAuth()`, which checks for a valid Supabase session (or active Demo session). If none exists, it immediately redirects the browser to `login.html`.

### 48. Why did you avoid React or Next.js for this project?
**Answer:** This is a core Web Application Development project where demonstrating mastery of vanilla **HTML5, CSS3, DOM manipulation, and JavaScript** is essential. Keeping it framework-free ensures zero build tools, transparent code, and easy team comprehension during viva.

### 49. What is a JWT and how does Supabase Auth use it?
**Answer:** A **JSON Web Token (JWT)** is a digitally signed compact token issued upon login containing the user's `sub` (`auth.uid()`) and expiration. The Supabase JS client automatically attaches this JWT to every database request so PostgreSQL RLS knows who is making the call.

### 50. What is the purpose of `database/seed.sql` and `setval` at the end of the file?
**Answer:** `seed.sql` inserts realistic fictional doctors, patients, appointments, bills, and medical records for instant demonstration. The `SELECT setval(...)` statements advance PostgreSQL's sequence counters past the seeded IDs (`PAT-1007`, `DOC-106`, etc.) so newly created records never collide with seeded codes.

### 51. What is the difference between `LOCALSTORAGE` and a PostgreSQL database?
**Answer:** `localStorage` is client-side browser storage limited to ~5MB per origin on a single device with no multi-user sync or relational constraints. PostgreSQL is a centralised multi-user relational cloud database enforcing foreign keys, ACID transactions, and RLS security across devices.

### 52. How can a new team member run this project on their laptop?
**Answer:** Copy the `hospital-management-system` folder, open it in VS Code, launch **Live Server** (or `python -m http.server 5500`), and open `index.html`. Since `js/config.js` already holds the public Supabase URL and publishable key, it connects straight to the shared project once `setup-all.sql` has been run.

### 53. How can you link a Doctor's login account to a specific Doctor profile in the database?
**Answer:** In the `public.profiles` table, we included a nullable foreign key `doctor_id` referencing `public.doctors(id)`. Setting `doctor_id` on a Doctor's profile makes RLS automatically scope their `appointments` view to only their assigned consultations.

### 54. What improvements would you add if turning this into a commercial SaaS product?
**Answer:** Multi-tenant clinic support (`hospital_id` column + RLS), duration-based slot overlap exclusion (`tstzrange`), Supabase Storage for lab PDFs/X-rays, automated SMS/email appointment reminders via Edge Functions, and an immutable audit trail table.

### 55. Summarize your project in 30 seconds for the faculty panel.
**Answer:** *"REVA Care HMS is a centralised Hospital Management System built by Team CSIT A6 using HTML5, CSS3, modular JavaScript, Chart.js, and Supabase PostgreSQL. It digitizes patient registration, doctor directories, double-booking-protected appointments, itemized billing with printable invoices, and medical records—all secured by Supabase Authentication and database-level Row Level Security for Admin, Doctor, and Receptionist roles."*
