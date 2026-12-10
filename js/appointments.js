/**
 * ============================================================================
 * Hospital Management System - Appointment Management Module
 * ============================================================================
 */
(function () {
    const ui = window.HMS.ui;
    const db = window.HMS.db;
    const auth = window.HMS.auth;

    let allAppointments = [];
    let patientsCache = [];
    let doctorsCache = [];
    let editingId = null;

    function getElements() {
        return {
            tableWrap: document.getElementById('appointments-table-wrap'),
            searchInput: document.getElementById('appointment-search'),
            statusFilter: document.getElementById('appointment-status-filter'),
            dateFilter: document.getElementById('appointment-date-filter'),
            clearDateBtn: document.getElementById('clear-apt-date-btn'),
            addBtn: document.getElementById('book-appointment-btn'),
            modalTitle: document.getElementById('appointment-modal-title'),
            submitBtn: document.getElementById('appointment-submit-btn'),
            form: document.getElementById('appointment-form'),
            patientSelect: document.getElementById('apt-patient'),
            doctorSelect: document.getElementById('apt-doctor'),
            dateInput: document.getElementById('apt-date'),
            timeInput: document.getElementById('apt-time'),
            conflictHint: document.getElementById('apt-conflict-warning')
        };
    }

    function populateDropdowns() {
        const { patientSelect, doctorSelect } = getElements();
        if (patientSelect) {
            patientSelect.innerHTML = `<option value="">-- Select Patient --</option>` +
                patientsCache.map((p) =>
                    `<option value="${ui.escapeHtml(p.id)}">${ui.escapeHtml(p.patient_code)} — ${ui.escapeHtml(p.full_name)}</option>`
                ).join('');
        }
        if (doctorSelect) {
            doctorSelect.innerHTML = `<option value="">-- Select Doctor --</option>` +
                doctorsCache.map((d) =>
                    `<option value="${ui.escapeHtml(d.id)}">${ui.escapeHtml(d.full_name)} (${ui.escapeHtml(d.specialization)} • ${ui.escapeHtml(d.availability)})</option>`
                ).join('');
        }
    }

    async function checkSlotLiveWarning() {
        const { doctorSelect, dateInput, timeInput, conflictHint } = getElements();
        if (!conflictHint) return;

        const docId = doctorSelect.value;
        const dateVal = dateInput.value;
        const timeVal = timeInput.value;
        const statusVal = document.getElementById('apt-status').value;

        if (!docId || !dateVal || !timeVal || statusVal === 'Cancelled') {
            conflictHint.style.display = 'none';
            return;
        }

        try {
            const hasConflict = await db.appointments.checkDoubleBooking(docId, dateVal, timeVal, editingId);
            if (hasConflict) {
                conflictHint.style.display = 'flex';
                conflictHint.textContent = 'Slot unavailable: This doctor already has an active appointment at this date and time.';
            } else {
                conflictHint.style.display = 'none';
            }
        } catch (err) {
            conflictHint.style.display = 'none';
        }
    }

    function applyFilters() {
        const { searchInput, statusFilter, dateFilter } = getElements();
        const q = (searchInput.value || '').trim().toLowerCase();
        const status = statusFilter.value;
        const dateVal = dateFilter.value;

        const filtered = allAppointments.filter((a) => {
            const pName = (a.patient && a.patient.full_name ? a.patient.full_name : '').toLowerCase();
            const dName = (a.doctor && a.doctor.full_name ? a.doctor.full_name : '').toLowerCase();
            const matchesQuery = !q ||
                a.appointment_code.toLowerCase().includes(q) ||
                pName.includes(q) ||
                dName.includes(q) ||
                (a.reason || '').toLowerCase().includes(q);
            const matchesStatus = !status || a.status === status;
            const matchesDate = !dateVal || a.appointment_date === dateVal;
            return matchesQuery && matchesStatus && matchesDate;
        });

        renderTable(filtered);
    }

    function renderTable(list) {
        const { tableWrap } = getElements();
        const canEditAll = auth.can('createEditAppointments');
        const canUpdateStatus = auth.can('updateAppointmentStatus');
        const canDelete = auth.can('deleteAppointments');

        if (!list.length) {
            ui.renderEmpty(
                tableWrap,
                'calendar-x',
                'No Appointments Found',
                'No appointments match your current filter criteria.'
            );
            return;
        }

        tableWrap.innerHTML = `
            <div class="table-responsive">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Appt ID</th>
                            <th>Patient</th>
                            <th>Doctor</th>
                            <th>Date & Time</th>
                            <th>Reason</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${list.map((a) => `
                            <tr>
                                <td><span class="code-pill">${ui.escapeHtml(a.appointment_code)}</span></td>
                                <td>
                                    <div style="font-weight:600;color:var(--navy-900);">${ui.escapeHtml(a.patient ? a.patient.full_name : 'Patient')}</div>
                                    <div style="font-size:0.75rem;color:var(--text-muted);">${ui.escapeHtml(a.patient ? a.patient.patient_code : '')}</div>
                                </td>
                                <td>
                                    <div style="font-weight:600;">${ui.escapeHtml(a.doctor ? a.doctor.full_name : 'Doctor')}</div>
                                    <div style="font-size:0.75rem;color:var(--teal-700);">${ui.escapeHtml(a.doctor ? a.doctor.specialization : '')}</div>
                                </td>
                                <td>
                                    <div style="font-weight:600;">${ui.formatDate(a.appointment_date)}</div>
                                    <div style="font-size:0.78rem;color:var(--text-muted);">${ui.formatTime(a.appointment_time)}</div>
                                </td>
                                <td style="max-width:220px;">
                                    <div>${ui.escapeHtml(a.reason)}</div>
                                    ${a.notes ? `<div style="font-size:0.75rem;color:var(--text-muted);">${ui.escapeHtml(a.notes)}</div>` : ''}
                                </td>
                                <td>
                                    ${canUpdateStatus ? `
                                        <select class="form-control" style="padding:0.3rem 0.5rem;font-size:0.78rem;min-width:120px;" data-status-select="${ui.escapeHtml(a.id)}">
                                            ${['Scheduled', 'Pending', 'Completed', 'Cancelled'].map((st) =>
                                                `<option value="${st}" ${a.status === st ? 'selected' : ''}>${st}</option>`
                                            ).join('')}
                                        </select>
                                    ` : ui.getStatusBadge(a.status)}
                                </td>
                                <td>
                                    <div class="table-actions">
                                        ${canEditAll ? `
                                            <button type="button" class="btn btn-ghost btn-icon" title="Reschedule / Edit" data-edit-apt="${ui.escapeHtml(a.id)}">
                                                <i data-lucide="calendar-cog" style="width:16px;height:16px;"></i>
                                            </button>
                                        ` : ''}
                                        ${canEditAll && a.status !== 'Cancelled' ? `
                                            <button type="button" class="btn btn-ghost btn-icon" title="Cancel Appointment" style="color:var(--warning-text);" data-cancel-apt="${ui.escapeHtml(a.id)}">
                                                <i data-lucide="x-circle" style="width:16px;height:16px;"></i>
                                            </button>
                                        ` : ''}
                                        ${canDelete ? `
                                            <button type="button" class="btn btn-ghost btn-icon" title="Delete Appointment" style="color:var(--danger-text);" data-delete-apt="${ui.escapeHtml(a.id)}">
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

        tableWrap.querySelectorAll('[data-status-select]').forEach((sel) => {
            sel.addEventListener('change', () => handleStatusChange(sel.getAttribute('data-status-select'), sel.value));
        });
        tableWrap.querySelectorAll('[data-edit-apt]').forEach((btn) => {
            btn.addEventListener('click', () => openEditModal(btn.getAttribute('data-edit-apt')));
        });
        tableWrap.querySelectorAll('[data-cancel-apt]').forEach((btn) => {
            btn.addEventListener('click', () => handleCancel(btn.getAttribute('data-cancel-apt')));
        });
        tableWrap.querySelectorAll('[data-delete-apt]').forEach((btn) => {
            btn.addEventListener('click', () => handleDelete(btn.getAttribute('data-delete-apt')));
        });

        ui.renderIcons();
    }

    async function loadData() {
        const { tableWrap } = getElements();
        ui.renderLoading(tableWrap, 'Loading appointments schedule...');
        try {
            const [apts, pats, docs] = await Promise.all([
                db.appointments.list(),
                db.patients.list(),
                db.doctors.list()
            ]);
            allAppointments = apts;
            patientsCache = pats;
            doctorsCache = docs;
            populateDropdowns();
            applyFilters();
        } catch (err) {
            ui.renderError(tableWrap, err.message, loadData);
        }
    }

    function openAddModal() {
        const { form, modalTitle, submitBtn, conflictHint } = getElements();
        editingId = null;
        form.reset();
        document.getElementById('apt-date').value = window.HMS.demoData.offsetDate(0);
        document.getElementById('apt-time').value = '10:00';
        document.getElementById('apt-status').value = 'Scheduled';
        if (conflictHint) conflictHint.style.display = 'none';
        modalTitle.textContent = 'Book New Appointment';
        submitBtn.textContent = 'Confirm Booking';
        ui.openModal('appointment-modal');
    }

    function openEditModal(id) {
        const apt = allAppointments.find((a) => a.id === id);
        if (!apt) return;
        const { modalTitle, submitBtn, conflictHint } = getElements();
        editingId = id;
        if (conflictHint) conflictHint.style.display = 'none';
        modalTitle.textContent = `Reschedule / Edit (${apt.appointment_code})`;
        submitBtn.textContent = 'Update Appointment';

        document.getElementById('apt-patient').value = apt.patient_id;
        document.getElementById('apt-doctor').value = apt.doctor_id;
        document.getElementById('apt-date').value = apt.appointment_date;
        document.getElementById('apt-time').value = String(apt.appointment_time).slice(0, 5);
        document.getElementById('apt-status').value = apt.status;
        document.getElementById('apt-reason').value = apt.reason || '';
        document.getElementById('apt-notes').value = apt.notes || '';

        ui.openModal('appointment-modal');
    }

    async function handleStatusChange(id, newStatus) {
        const apt = allAppointments.find((a) => a.id === id);
        if (!apt) return;
        try {
            await db.appointments.update(id, {
                doctor_id: apt.doctor_id,
                appointment_date: apt.appointment_date,
                appointment_time: apt.appointment_time,
                status: newStatus
            });
            ui.toast('Status Updated', `${apt.appointment_code} marked as ${newStatus}.`, 'success');
            await loadData();
        } catch (err) {
            ui.toast('Update Failed', err.message, 'error');
            await loadData();
        }
    }

    async function handleCancel(id) {
        const apt = allAppointments.find((a) => a.id === id);
        if (!apt) return;
        const ok = await ui.confirm({
            title: 'Cancel Appointment',
            message: `Cancel appointment ${apt.appointment_code} for ${apt.patient ? apt.patient.full_name : 'this patient'}? This will free up the doctor's time slot.`,
            confirmText: 'Cancel Appointment',
            danger: true
        });
        if (!ok) return;

        try {
            await db.appointments.update(id, { status: 'Cancelled' });
            ui.toast('Appointment Cancelled', `${apt.appointment_code} has been cancelled.`, 'info');
            await loadData();
        } catch (err) {
            ui.toast('Action Failed', err.message, 'error');
        }
    }

    async function handleDelete(id) {
        const apt = allAppointments.find((a) => a.id === id);
        if (!apt) return;
        const ok = await ui.confirm({
            title: 'Delete Appointment',
            message: `Permanently delete appointment ${apt.appointment_code}?`,
            confirmText: 'Delete',
            danger: true
        });
        if (!ok) return;

        try {
            await db.appointments.remove(id);
            ui.toast('Appointment Deleted', `${apt.appointment_code} removed.`, 'success');
            await loadData();
        } catch (err) {
            ui.toast('Delete Failed', err.message, 'error');
        }
    }

    async function handleFormSubmit(e) {
        e.preventDefault();
        const { submitBtn } = getElements();

        const payload = {
            patient_id: document.getElementById('apt-patient').value,
            doctor_id: document.getElementById('apt-doctor').value,
            appointment_date: document.getElementById('apt-date').value,
            appointment_time: document.getElementById('apt-time').value,
            status: document.getElementById('apt-status').value,
            reason: document.getElementById('apt-reason').value.trim(),
            notes: document.getElementById('apt-notes').value.trim()
        };

        if (!payload.patient_id || !payload.doctor_id || !payload.appointment_date || !payload.appointment_time || !payload.reason) {
            ui.toast('Validation Error', 'Please select patient, doctor, date, time and reason.', 'warning');
            return;
        }

        submitBtn.disabled = true;
        try {
            if (editingId) {
                await db.appointments.update(editingId, payload);
                ui.toast('Appointment Updated', 'Schedule details have been saved.', 'success');
            } else {
                await db.appointments.create(payload);
                ui.toast('Appointment Booked', 'Slot reserved successfully.', 'success');
            }
            ui.closeModal('appointment-modal');
            await loadData();
        } catch (err) {
            ui.toast('Booking Blocked', err.message, 'error');
        } finally {
            submitBtn.disabled = false;
        }
    }

    async function init() {
        const user = await ui.initShell({
            activePage: 'appointments',
            title: 'Appointment Scheduling',
            subtitle: 'Book consultations, manage statuses and prevent doctor double-booking'
        });
        if (!user) return;

        const {
            addBtn, searchInput, statusFilter, dateFilter, clearDateBtn,
            form, doctorSelect, dateInput, timeInput
        } = getElements();

        if (!auth.can('createEditAppointments') && addBtn) {
            addBtn.style.display = 'none';
        }
        if (addBtn) addBtn.addEventListener('click', openAddModal);
        if (searchInput) searchInput.addEventListener('input', applyFilters);
        if (statusFilter) statusFilter.addEventListener('change', applyFilters);
        if (dateFilter) dateFilter.addEventListener('change', applyFilters);
        if (clearDateBtn && dateFilter) {
            clearDateBtn.addEventListener('click', () => {
                dateFilter.value = '';
                applyFilters();
            });
        }
        if (form) form.addEventListener('submit', handleFormSubmit);

        [doctorSelect, dateInput, timeInput].forEach((el) => {
            if (el) el.addEventListener('change', checkSlotLiveWarning);
        });
        const statusSel = document.getElementById('apt-status');
        if (statusSel) statusSel.addEventListener('change', checkSlotLiveWarning);

        await loadData();
    }

    document.addEventListener('DOMContentLoaded', init);
})();
