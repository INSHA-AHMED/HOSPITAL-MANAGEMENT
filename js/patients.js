/**
 * ============================================================================
 * Hospital Management System - Patient Management Module
 * ============================================================================
 */
(function () {
    const ui = window.HMS.ui;
    const db = window.HMS.db;
    const auth = window.HMS.auth;

    let allPatients = [];
    let editingId = null;

    function getElements() {
        return {
            tableWrap: document.getElementById('patients-table-wrap'),
            searchInput: document.getElementById('patient-search'),
            genderFilter: document.getElementById('patient-gender-filter'),
            bloodFilter: document.getElementById('patient-blood-filter'),
            addBtn: document.getElementById('add-patient-btn'),
            modalTitle: document.getElementById('patient-modal-title'),
            form: document.getElementById('patient-form'),
            dobInput: document.getElementById('patient-dob'),
            ageInput: document.getElementById('patient-age'),
            submitBtn: document.getElementById('patient-submit-btn'),
            profileBody: document.getElementById('patient-profile-body')
        };
    }

    function applyFilters() {
        const { searchInput, genderFilter, bloodFilter } = getElements();
        const q = (searchInput.value || '').trim().toLowerCase();
        const gender = genderFilter.value;
        const blood = bloodFilter.value;

        const filtered = allPatients.filter((p) => {
            const matchesQuery = !q ||
                p.full_name.toLowerCase().includes(q) ||
                p.patient_code.toLowerCase().includes(q) ||
                (p.phone || '').toLowerCase().includes(q);
            const matchesGender = !gender || p.gender === gender;
            const matchesBlood = !blood || p.blood_group === blood;
            return matchesQuery && matchesGender && matchesBlood;
        });

        renderPatientsTable(filtered);
    }

    function renderPatientsTable(list) {
        const { tableWrap } = getElements();
        const canEdit = auth.can('createEditPatients');
        const canDelete = auth.can('deletePatients');

        if (!list.length) {
            ui.renderEmpty(
                tableWrap,
                'users',
                'No Patients Found',
                'Try adjusting your search or filters, or register a new patient.'
            );
            return;
        }

        tableWrap.innerHTML = `
            <div class="table-responsive">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Patient ID</th>
                            <th>Full Name</th>
                            <th>Age / Gender</th>
                            <th>Blood Group</th>
                            <th>Contact</th>
                            <th>Registered</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${list.map((p) => `
                            <tr>
                                <td><span class="code-pill">${ui.escapeHtml(p.patient_code)}</span></td>
                                <td>
                                    <div style="font-weight:600;color:var(--navy-900);">${ui.escapeHtml(p.full_name)}</div>
                                    <div style="font-size:0.76rem;color:var(--text-muted);">${ui.escapeHtml(p.address)}</div>
                                </td>
                                <td>${ui.escapeHtml(p.age)} yrs • ${ui.escapeHtml(p.gender)}</td>
                                <td><span class="badge badge-info">${ui.escapeHtml(p.blood_group)}</span></td>
                                <td>
                                    <div>${ui.escapeHtml(p.phone)}</div>
                                    <div style="font-size:0.76rem;color:var(--text-muted);">${ui.escapeHtml(p.email || 'No email')}</div>
                                </td>
                                <td>${ui.formatDate(p.registration_date)}</td>
                                <td>
                                    <div class="table-actions">
                                        <button type="button" class="btn btn-ghost btn-icon" title="View Profile" data-view-patient="${ui.escapeHtml(p.id)}">
                                            <i data-lucide="eye" style="width:16px;height:16px;"></i>
                                        </button>
                                        ${canEdit ? `
                                            <button type="button" class="btn btn-ghost btn-icon" title="Edit Patient" data-edit-patient="${ui.escapeHtml(p.id)}">
                                                <i data-lucide="pencil" style="width:16px;height:16px;"></i>
                                            </button>
                                        ` : ''}
                                        ${canDelete ? `
                                            <button type="button" class="btn btn-ghost btn-icon" title="Delete Patient" style="color:var(--danger-text);" data-delete-patient="${ui.escapeHtml(p.id)}">
                                                <i data-lucide="trash-2" style="width:16px;height:16px;"></i>
                                            </button>
                                        ` : ''}
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;

        tableWrap.querySelectorAll('[data-view-patient]').forEach((btn) => {
            btn.addEventListener('click', () => openProfileModal(btn.getAttribute('data-view-patient')));
        });
        tableWrap.querySelectorAll('[data-edit-patient]').forEach((btn) => {
            btn.addEventListener('click', () => openEditModal(btn.getAttribute('data-edit-patient')));
        });
        tableWrap.querySelectorAll('[data-delete-patient]').forEach((btn) => {
            btn.addEventListener('click', () => handleDelete(btn.getAttribute('data-delete-patient')));
        });

        ui.renderIcons();
    }

    async function loadPatients() {
        const { tableWrap } = getElements();
        ui.renderLoading(tableWrap, 'Loading patient directory...');
        try {
            allPatients = await db.patients.list();
            applyFilters();
        } catch (err) {
            ui.renderError(tableWrap, err.message, loadPatients);
        }
    }

    function openAddModal() {
        const { form, modalTitle, submitBtn } = getElements();
        editingId = null;
        form.reset();
        document.getElementById('patient-reg-date').value = window.HMS.demoData.offsetDate(0);
        modalTitle.textContent = 'Register New Patient';
        submitBtn.textContent = 'Register Patient';
        ui.openModal('patient-modal');
    }

    function openEditModal(id) {
        const patient = allPatients.find((p) => p.id === id);
        if (!patient) return;

        const { modalTitle, submitBtn } = getElements();
        editingId = id;
        modalTitle.textContent = `Edit Patient (${patient.patient_code})`;
        submitBtn.textContent = 'Save Changes';

        document.getElementById('patient-name').value = patient.full_name || '';
        document.getElementById('patient-dob').value = patient.date_of_birth || '';
        document.getElementById('patient-age').value = patient.age ?? '';
        document.getElementById('patient-gender').value = patient.gender || 'Male';
        document.getElementById('patient-blood').value = patient.blood_group || 'O+';
        document.getElementById('patient-phone').value = patient.phone || '';
        document.getElementById('patient-email').value = patient.email || '';
        document.getElementById('patient-address').value = patient.address || '';
        document.getElementById('patient-history').value = patient.medical_history || '';
        document.getElementById('patient-reg-date').value = patient.registration_date || '';

        ui.openModal('patient-modal');
    }

    async function openProfileModal(id) {
        const patient = allPatients.find((p) => p.id === id);
        if (!patient) return;
        const { profileBody } = getElements();

        profileBody.innerHTML = `<div class="state-box" style="padding:2rem;"><div class="spinner"></div><div>Loading patient profile...</div></div>`;
        ui.openModal('patient-profile-modal');

        let patientAppointments = [];
        let patientRecords = [];
        try {
            const [apts, recs] = await Promise.all([
                db.appointments.list().catch(() => []),
                auth.can('viewMedicalRecords') ? db.medicalRecords.list().catch(() => []) : Promise.resolve([])
            ]);
            patientAppointments = apts.filter((a) => a.patient_id === id).slice(0, 5);
            patientRecords = recs.filter((r) => r.patient_id === id).slice(0, 5);
        } catch (err) {
            console.warn('Sub-details load warning:', err);
        }

        profileBody.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:1rem;">
                <div>
                    <span class="code-pill">${ui.escapeHtml(patient.patient_code)}</span>
                    <h3 style="margin:6px 0 2px;font-size:1.25rem;color:var(--navy-900);">${ui.escapeHtml(patient.full_name)}</h3>
                    <div style="font-size:0.84rem;color:var(--text-muted);">Registered on ${ui.formatDate(patient.registration_date)}</div>
                </div>
                <span class="badge badge-info" style="font-size:0.85rem;padding:0.35rem 0.85rem;">Blood Group: ${ui.escapeHtml(patient.blood_group)}</span>
            </div>

            <div class="profile-detail-grid">
                <div class="detail-item"><label>Age / Date of Birth</label><span>${ui.escapeHtml(patient.age)} yrs (${ui.formatDate(patient.date_of_birth)})</span></div>
                <div class="detail-item"><label>Gender</label><span>${ui.escapeHtml(patient.gender)}</span></div>
                <div class="detail-item"><label>Phone Number</label><span>${ui.escapeHtml(patient.phone)}</span></div>
                <div class="detail-item"><label>Email Address</label><span>${ui.escapeHtml(patient.email || 'Not provided')}</span></div>
                <div class="detail-item" style="grid-column:1/-1;"><label>Residential Address</label><span>${ui.escapeHtml(patient.address)}</span></div>
                <div class="detail-item" style="grid-column:1/-1;"><label>Basic Medical History & Allergies</label><span>${ui.escapeHtml(patient.medical_history || 'None recorded')}</span></div>
            </div>

            <h4 style="font-size:0.88rem;color:var(--navy-900);margin:0 0 8px;">Recent Appointments (${patientAppointments.length})</h4>
            ${patientAppointments.length ? `
                <div class="table-responsive" style="margin-bottom:1rem;">
                    <table class="data-table">
                        <thead><tr><th>ID</th><th>Date & Time</th><th>Doctor</th><th>Status</th></tr></thead>
                        <tbody>
                            ${patientAppointments.map((a) => `
                                <tr>
                                    <td><span class="code-pill">${ui.escapeHtml(a.appointment_code)}</span></td>
                                    <td>${ui.formatDate(a.appointment_date)} • ${ui.formatTime(a.appointment_time)}</td>
                                    <td>${ui.escapeHtml(a.doctor ? a.doctor.full_name : 'Doctor')}</td>
                                    <td>${ui.getStatusBadge(a.status)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            ` : `<p style="font-size:0.84rem;color:var(--text-muted);margin-bottom:1rem;">No appointments recorded for this patient yet.</p>`}

            ${auth.can('viewMedicalRecords') ? `
                <h4 style="font-size:0.88rem;color:var(--navy-900);margin:0 0 8px;">Clinical History (${patientRecords.length})</h4>
                ${patientRecords.length ? patientRecords.map((r) => `
                    <div style="border:1px solid var(--border-color);border-radius:8px;padding:0.75rem;margin-bottom:8px;background:var(--bg-subtle);">
                        <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:4px;">
                            <strong>${ui.escapeHtml(r.diagnosis)}</strong>
                            <span style="color:var(--text-muted);">${ui.formatDate(r.visit_date)}</span>
                        </div>
                        <div style="font-size:0.82rem;color:var(--text-secondary);">${ui.escapeHtml(r.prescription)}</div>
                    </div>
                `).join('') : `<p style="font-size:0.84rem;color:var(--text-muted);margin:0;">No clinical records linked yet.</p>`}
            ` : ''}
        `;
    }

    async function handleDelete(id) {
        const patient = allPatients.find((p) => p.id === id);
        if (!patient) return;

        const ok = await ui.confirm({
            title: 'Delete Patient Record',
            message: `Are you sure you want to delete ${patient.full_name} (${patient.patient_code})? Associated appointments, bills, and records may also be removed.`,
            confirmText: 'Delete Patient',
            danger: true
        });
        if (!ok) return;

        try {
            await db.patients.remove(id);
            ui.toast('Patient Deleted', `${patient.full_name} has been removed.`, 'success');
            await loadPatients();
        } catch (err) {
            ui.toast('Delete Failed', err.message, 'error');
        }
    }

    async function handleFormSubmit(e) {
        e.preventDefault();
        const { submitBtn } = getElements();

        const payload = {
            full_name: document.getElementById('patient-name').value.trim(),
            date_of_birth: document.getElementById('patient-dob').value,
            age: document.getElementById('patient-age').value,
            gender: document.getElementById('patient-gender').value,
            blood_group: document.getElementById('patient-blood').value,
            phone: document.getElementById('patient-phone').value.trim(),
            email: document.getElementById('patient-email').value.trim(),
            address: document.getElementById('patient-address').value.trim(),
            medical_history: document.getElementById('patient-history').value.trim(),
            registration_date: document.getElementById('patient-reg-date').value
        };

        if (payload.full_name.length < 2) {
            ui.toast('Validation Error', 'Please enter a valid full name.', 'warning');
            return;
        }
        if (!payload.date_of_birth || !payload.phone || !payload.address) {
            ui.toast('Validation Error', 'Please fill in all required fields.', 'warning');
            return;
        }

        submitBtn.disabled = true;
        try {
            if (editingId) {
                await db.patients.update(editingId, payload);
                ui.toast('Patient Updated', `${payload.full_name}'s record has been updated.`, 'success');
            } else {
                await db.patients.create(payload);
                ui.toast('Patient Registered', `${payload.full_name} has been added to the system.`, 'success');
            }
            ui.closeModal('patient-modal');
            await loadPatients();
        } catch (err) {
            ui.toast('Save Failed', err.message, 'error');
        } finally {
            submitBtn.disabled = false;
        }
    }

    async function init() {
        const user = await ui.initShell({
            activePage: 'patients',
            title: 'Patient Management',
            subtitle: 'Register patients, search records, and review medical profiles'
        });
        if (!user) return;

        const { addBtn, searchInput, genderFilter, bloodFilter, form, dobInput, ageInput } = getElements();

        if (!auth.can('createEditPatients') && addBtn) {
            addBtn.style.display = 'none';
        }
        if (addBtn) addBtn.addEventListener('click', openAddModal);
        if (searchInput) searchInput.addEventListener('input', applyFilters);
        if (genderFilter) genderFilter.addEventListener('change', applyFilters);
        if (bloodFilter) bloodFilter.addEventListener('change', applyFilters);
        if (form) form.addEventListener('submit', handleFormSubmit);
        if (dobInput && ageInput) {
            dobInput.addEventListener('change', () => {
                ageInput.value = db.computeAgeFromDob(dobInput.value);
            });
        }

        await loadPatients();
    }

    document.addEventListener('DOMContentLoaded', init);
})();
