/**
 * ============================================================================
 * Hospital Management System - Medical Records Module
 * ============================================================================
 * Fictional demo records only. Accessible to Admin and Doctor roles.
 * ============================================================================
 */
(function () {
    const ui = window.HMS.ui;
    const db = window.HMS.db;
    const auth = window.HMS.auth;

    let allRecords = [];
    let patientsCache = [];
    let doctorsCache = [];
    let editingId = null;

    function getElements() {
        return {
            mainContent: document.getElementById('main-content'), // 
            listWrap: document.getElementById('records-list-wrap'),
            searchInput: document.getElementById('record-search'),
            patientFilter: document.getElementById('record-patient-filter'),
            dateFilter: document.getElementById('record-date-filter'),
            clearDateBtn: document.getElementById('clear-rec-date-btn'),
            addBtn: document.getElementById('add-record-btn'),
            modalTitle: document.getElementById('record-modal-title'),
            submitBtn: document.getElementById('record-submit-btn'),
            form: document.getElementById('record-form'),
            patientSelect: document.getElementById('rec-patient'),
            doctorSelect: document.getElementById('rec-doctor')
        };
    }

    function populateDropdowns() {
        const { patientFilter, patientSelect, doctorSelect } = getElements();
        if (patientFilter) {
            const current = patientFilter.value;
            patientFilter.innerHTML = `<option value="">All Patients</option>` +
                patientsCache.map((p) =>
                    `<option value="${ui.escapeHtml(p.id)}">${ui.escapeHtml(p.patient_code)} — ${ui.escapeHtml(p.full_name)}</option>`
                ).join('');
            patientFilter.value = current;
        }
        if (patientSelect) {
            patientSelect.innerHTML = `<option value="">-- Select Patient --</option>` +
                patientsCache.map((p) =>
                    `<option value="${ui.escapeHtml(p.id)}">${ui.escapeHtml(p.patient_code)} — ${ui.escapeHtml(p.full_name)} (${ui.escapeHtml(p.blood_group)})</option>`
                ).join('');
        }
        if (doctorSelect) {
            doctorSelect.innerHTML = `<option value="">-- Select Attending Doctor --</option>` +
                doctorsCache.map((d) =>
                    `<option value="${ui.escapeHtml(d.id)}">${ui.escapeHtml(d.full_name)} (${ui.escapeHtml(d.specialization)})</option>`
                ).join('');
        }
    }

    function applyFilters() {
        const { searchInput, patientFilter, dateFilter } = getElements();
        const q = (searchInput.value || '').trim().toLowerCase();
        const patId = patientFilter.value;
        const dateVal = dateFilter.value;

        const filtered = allRecords.filter((r) => {
            const pName = (r.patient && r.patient.full_name ? r.patient.full_name : '').toLowerCase();
            const dName = (r.doctor && r.doctor.full_name ? r.doctor.full_name : '').toLowerCase();
            const matchesQuery = !q ||
                r.record_code.toLowerCase().includes(q) ||
                pName.includes(q) ||
                dName.includes(q) ||
                (r.diagnosis || '').toLowerCase().includes(q) ||
                (r.prescription || '').toLowerCase().includes(q);
            const matchesPatient = !patId || r.patient_id === patId;
            const matchesDate = !dateVal || r.visit_date === dateVal;
            return matchesQuery && matchesPatient && matchesDate;
        });

        renderRecords(filtered);
    }

    function renderRecords(list) {
        const { listWrap } = getElements();
        const canEdit = auth.can('createEditMedicalRecords');
        const canDelete = auth.can('deleteMedicalRecords');
        const user = auth.getCurrentUser();

        if (!list.length) {
            ui.renderEmpty(
                listWrap,
                'file-heart',
                'No Medical Records Found',
                'Add a new clinical diagnosis & prescription record or adjust your filters.'
            );
            return;
        }

        listWrap.innerHTML = `
            <div class="records-list">
                ${list.map((r) => {
                    const isOwnDoctorRecord = !user || user.role === 'admin' || !user.doctor_id || r.doctor_id === user.doctor_id;
                    return `
                        <article class="record-card">
                            <div class="record-card-header">
                                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                                    <span class="code-pill">${ui.escapeHtml(r.record_code)}</span>
                                    <strong style="font-size:1rem;color:var(--navy-900);">${ui.escapeHtml(r.patient ? r.patient.full_name : 'Patient')}</strong>
                                    ${r.patient ? `<span class="badge badge-info">${ui.escapeHtml(r.patient.blood_group)} • ${ui.escapeHtml(r.patient.age)} yrs</span>` : ''}
                                </div>
                                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                    <span class="badge badge-neutral">Visit: ${ui.formatDate(r.visit_date)}</span>
                                    ${r.follow_up_date ? `<span class="badge badge-success">Follow-up: ${ui.formatDate(r.follow_up_date)}</span>` : ''}
                                    ${canEdit && isOwnDoctorRecord ? `
                                        <button type="button" class="btn btn-secondary btn-sm" data-edit-record="${ui.escapeHtml(r.id)}">
                                            <i data-lucide="pencil" style="width:14px;height:14px;"></i>
                                            Edit
                                        </button>
                                    ` : ''}
                                    ${canDelete ? `
                                        <button type="button" class="btn btn-ghost btn-icon" title="Delete Record" style="color:var(--danger-text);" data-delete-record="${ui.escapeHtml(r.id)}">
                                            <i data-lucide="trash-2" style="width:16px;height:16px;"></i>
                                        </button>
                                    ` : ''}
                                </div>
                            </div>

                            <div class="record-body-grid">
                                <div class="record-block">
                                    <h4>Diagnosis</h4>
                                    <p style="font-weight:600;color:var(--navy-900);">${ui.escapeHtml(r.diagnosis)}</p>
                                </div>
                                <div class="record-block">
                                    <h4>Attending Physician & Vitals</h4>
                                    <p>
                                        <strong>${ui.escapeHtml(r.doctor ? r.doctor.full_name : 'Doctor')}</strong> (${ui.escapeHtml(r.doctor ? r.doctor.specialization : '')})
                                        ${r.vitals ? `\n${ui.escapeHtml(r.vitals)}` : ''}
                                    </p>
                                </div>
                                <div class="record-block">
                                    <h4>Prescription</h4>
                                    <p>${ui.escapeHtml(r.prescription)}</p>
                                </div>
                                <div class="record-block">
                                    <h4>Clinical Observations</h4>
                                    <p>${ui.escapeHtml(r.observations)}</p>
                                </div>
                            </div>
                        </article>
                    `;
                }).join('')}
            </div>
        `;

        listWrap.querySelectorAll('[data-edit-record]').forEach((btn) => {
            btn.addEventListener('click', () => openEditModal(btn.getAttribute('data-edit-record')));
        });
        listWrap.querySelectorAll('[data-delete-record]').forEach((btn) => {
            btn.addEventListener('click', () => handleDelete(btn.getAttribute('data-delete-record')));
        });

        ui.renderIcons();
    }

    function openAddModal() {
        const { form, modalTitle, submitBtn, doctorSelect } = getElements();
        editingId = null;
        form.reset();
        document.getElementById('rec-visit-date').value = window.HMS.demoData.offsetDate(0);

        const user = auth.getCurrentUser();
        if (user && user.role === 'doctor' && user.doctor_id && doctorSelect) {
            doctorSelect.value = user.doctor_id;
        }

        modalTitle.textContent = 'Add Clinical Medical Record';
        submitBtn.textContent = 'Save Medical Record';
        ui.openModal('record-modal');
    }

    function openEditModal(id) {
        const rec = allRecords.find((r) => r.id === id);
        if (!rec) return;
        const { modalTitle, submitBtn } = getElements();
        editingId = id;
        modalTitle.textContent = `Edit Medical Record (${rec.record_code})`;
        submitBtn.textContent = 'Update Record';

        document.getElementById('rec-patient').value = rec.patient_id;
        document.getElementById('rec-doctor').value = rec.doctor_id;
        document.getElementById('rec-visit-date').value = rec.visit_date || '';
        document.getElementById('rec-follow-up').value = rec.follow_up_date || '';
        document.getElementById('rec-vitals').value = rec.vitals || '';
        document.getElementById('rec-diagnosis').value = rec.diagnosis || '';
        document.getElementById('rec-prescription').value = rec.prescription || '';
        document.getElementById('rec-observations').value = rec.observations || '';

        ui.openModal('record-modal');
    }

    async function handleFormSubmit(e) {
        e.preventDefault();
        const { submitBtn } = getElements();

        const payload = {
            patient_id: document.getElementById('rec-patient').value,
            doctor_id: document.getElementById('rec-doctor').value,
            visit_date: document.getElementById('rec-visit-date').value,
            follow_up_date: document.getElementById('rec-follow-up').value || null,
            vitals: document.getElementById('rec-vitals').value.trim(),
            diagnosis: document.getElementById('rec-diagnosis').value.trim(),
            prescription: document.getElementById('rec-prescription').value.trim(),
            observations: document.getElementById('rec-observations').value.trim()
        };

        if (!payload.patient_id || !payload.doctor_id || !payload.diagnosis || !payload.prescription || !payload.observations) {
            ui.toast('Validation Error', 'Please complete patient, doctor, diagnosis, prescription and observations.', 'warning');
            return;
        }

        submitBtn.disabled = true;
        try {
            if (editingId) {
                await db.medicalRecords.update(editingId, payload);
                ui.toast('Record Updated', 'Clinical record has been updated.', 'success');
            } else {
                await db.medicalRecords.create(payload);
                ui.toast('Record Saved', 'New clinical record added to patient history.', 'success');
            }
            ui.closeModal('record-modal');
            await loadData();
        } catch (err) {
            ui.toast('Save Failed', err.message, 'error');
        } finally {
            submitBtn.disabled = false;
        }
    }

    async function handleDelete(id) {
        const rec = allRecords.find((r) => r.id === id);
        if (!rec) return;
        const ok = await ui.confirm({
            title: 'Delete Medical Record',
            message: `Delete clinical record ${rec.record_code} (${rec.diagnosis})?`,
            confirmText: 'Delete Record',
            danger: true
        });
        if (!ok) return;

        try {
            await db.medicalRecords.remove(id);
            ui.toast('Record Deleted', `${rec.record_code} removed.`, 'success');
            await loadData();
        } catch (err) {
            ui.toast('Delete Failed', err.message, 'error');
        }
    }

    async function loadData() {
        const { listWrap } = getElements();
        ui.renderLoading(listWrap, 'Loading medical records...');
        try {
            const [recs, pats, docs] = await Promise.all([
                db.medicalRecords.list(),
                db.patients.list(),
                db.doctors.list()
            ]);
            allRecords = recs;
            patientsCache = pats;
            doctorsCache = docs;
            populateDropdowns();
            applyFilters();
        } catch (err) {
            ui.renderError(listWrap, err.message, loadData);
        }
    }

    async function init() {
        const user = await ui.initShell({
            activePage: 'medical-records',
            title: 'Medical Records & Prescriptions',
            subtitle: 'Review patient clinical history, diagnoses, vitals and doctor observations'
        });
        if (!user) return;

        const {
            mainContent, searchInput, patientFilter, dateFilter,
            clearDateBtn, addBtn, form
        } = getElements();

        if (!auth.can('viewMedicalRecords')) {
            ui.renderAccessDenied(mainContent, 'Medical Records', 'Admin and Doctor roles');
            return;
        }

        if (searchInput) searchInput.addEventListener('input', applyFilters);
        if (patientFilter) patientFilter.addEventListener('change', applyFilters);
        if (dateFilter) dateFilter.addEventListener('change', applyFilters);
        if (clearDateBtn && dateFilter) {
            clearDateBtn.addEventListener('click', () => {
                dateFilter.value = '';
                applyFilters();
            });
        }
        if (addBtn) addBtn.addEventListener('click', openAddModal);
        if (form) form.addEventListener('submit', handleFormSubmit);

        await loadData();
    }

    document.addEventListener('DOMContentLoaded', init);
})();
