# Member 4 Preparation Guide: Appointments, Billing & Medical Records

## Your Assigned Files
- `appointments.html` & `appointments.js` — Appointment booking, rescheduling, status updates (`Scheduled`, `Pending`, `Completed`, `Cancelled`), search/date filters, and real-time double-booking check
- `billing.html` & `billing.js` — Dynamic service line items, quick presets, auto-linking appointment doctor fee, real-time tax/discount/balance calculation, simulated payment updates, and printable A4 invoice modal
- `medical-records.html` & `medical-records.js` — Patient clinical timeline, vitals, diagnosis, prescriptions, doctor observations, search & date filters
- `project-report.md` & `viva-questions.md` — Full 20-section project report & 55 viva Q&As

## What to Explain in Your Viva
1. **Two-Layer Double-Booking Protection:** Client-side `checkDoubleBooking()` shows an instant warning before submit, and PostgreSQL's unique partial index guarantees no duplicate active slot can ever be saved. Cancelling frees the slot automatically.
2. **Automatic Billing Math:** `calculateTotals()` sums `quantity × unit_price`, applies 5% tax and discounts, computes balance due, and sets `Paid` / `Partially Paid` / `Unpaid` status automatically.
3. **Simulated Payments & Print Invoice:** Clearly explain that payment modes (`Simulated - Counter/UPI/Card`) are academic simulations (no real payment gateway), and show how `@media print` formats `.invoice-sheet` cleanly for printing.
4. **Medical Records Privacy:** Only **Admin** and **Doctor** can access `medical-records.html`; Receptionists see an RLS-aligned access restriction message.
