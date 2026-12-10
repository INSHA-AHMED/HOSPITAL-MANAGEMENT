# Member 3 Preparation Guide: Patient & Doctor Management Modules

## Your Assigned Files
- `patients.html` & `patients.js` — Patient registration, live search, gender & blood-group filters, edit modal, confirmation-guarded delete, and 360° Patient Profile modal
- `doctors.html` & `doctors.js` — Doctor card directory, search by name/ID/specialization, availability & department filters, consultation fees, and Admin CRUD

## What to Explain in Your Viva
1. **DOM & Live Filtering:** Explain how `patients.js` and `doctors.js` listen to `input` and `change` events on search boxes and `<select>` dropdowns to filter cached records in real time without page reloads.
2. **DOB-to-Age Auto-Calculation:** Show how changing `#patient-dob` triggers `computeAgeFromDob()` to accurately compute age accounting for month/day.
3. **Patient Profile Aggregation:** Clicking the View (eye) button opens `openProfileModal()`, which pulls demographics, allergies/history, recent appointments, and (for authorized roles) clinical records for that `patient_id`.
4. **Role Enforcement:** Receptionists can register and edit patients, but only **Admin** sees and can execute Patient Delete or Doctor Add/Edit/Remove (matching PostgreSQL RLS).
