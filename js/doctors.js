/**
 * ============================================================================
 * Hospital Management System - Doctor Management Module
 * ============================================================================
 */
(function () {
    const ui = window.HMS.ui;
    const db = window.HMS.db;
    const auth = window.HMS.auth;

    let allDoctors = [];
    let editingId = null;

    function getElements() {
        return {
            gridWrap: document.getElementById('doctors-grid-wrap'),
            searchInput: document.getElementById('doctor-search'),
            availFilter: document.getElementById('doctor-availability-filter'),
            deptFilter: document.getElementById('doctor-department-filter'),
            addBtn: document.getElementById('add-doctor-btn'),
            modalTitle: document.getElementById('doctor-modal-title'),
            submitBtn: document.getElementById('doctor-submit-btn'),
            form: document.getElementById('doctor-form')
        };
    }

    function populateDepartmentFilter() {
        const { deptFilter } = getElements();
        if (!deptFilter) return;
        const current = deptFilter.value;
        const depts = [...new Set(allDoctors.map((d) => d.department).filter(Boolean))].sort();
        deptFilter.innerHTML = `<option value="">All Departments</option>` +
            depts.map((d) => `<option value="${ui.escapeHtml(d)}">${ui.escapeHtml(d)}</option>`).join('');
        deptFilter.value = current;
    }

    function applyFilters() {
        const { searchInput, availFilter, deptFilter } = getElements();
        const q = (searchInput.value || '').trim().toLowerCase();
        const avail = availFilter.value;
        const dept = deptFilter.value;

        const filtered = allDoctors.filter((d) => {
            const matchesQuery = !q ||
                d.full_name.toLowerCase().includes(q) ||
                d.specialization.toLowerCase().includes(q) ||
                d.department.toLowerCase().includes(q) ||
                d.doctor_code.toLowerCase().includes(q);
            const matchesAvail = !avail || d.availability === avail;
            const matchesDept = !dept || d.department === dept;
            return matchesQuery && matchesAvail && matchesDept;
        });

        renderDoctors(filtered);
    }

    function renderDoctors(list) {
        const { gridWrap } = getElements();
        const canManage = auth.can('manageDoctors');

        if (!list.length) {
            ui.renderEmpty(
                gridWrap,
                'stethoscope',
                'No Doctors Found',
                'Try another search term or availability filter.'
            );
            return;
        }

        gridWrap.innerHTML = `
            <div class="doctors-grid">
                ${list.map((d) => {
                    const initials = d.full_name.replace(/^Dr\.\s*/i, '').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
                    return `
                        <div class="doctor-card">
                            <div class="doctor-card-head">
                                <div style="display:flex;align-items:center;gap:12px;">
                                    <div class="doctor-avatar">${ui.escapeHtml(initials || 'DR')}</div>
                                    <div>
                                        <div style="font-weight:700;color:var(--navy-900);font-size:1rem;">${ui.escapeHtml(d.full_name)}</div>
                                        <div style="font-size:0.8rem;color:var(--teal-700);font-weight:600;">${ui.escapeHtml(d.specialization)}</div>
                                    </div>
                                </div>
                                ${ui.getStatusBadge(d.availability)}
                            </div>

                            <div class="doctor-meta-list">
                                <div class="doctor-meta-item">
                                    <i data-lucide="badge-info" style="width:15px;height:15px;color:var(--text-muted);"></i>
                                    <span class="code-pill">${ui.escapeHtml(d.doctor_code)}</span>
                                    <span>• ${ui.escapeHtml(d.department)}</span>
                                </div>
                                <div class="doctor-meta-item">
                                    <i data-lucide="phone" style="width:15px;height:15px;color:var(--text-muted);"></i>
                                    <span>${ui.escapeHtml(d.phone)}</span>
                                </div>
                                <div class="doctor-meta-item">
                                    <i data-lucide="mail" style="width:15px;height:15px;color:var(--text-muted);"></i>
                                    <span style="overflow:hidden;text-overflow:ellipsis;">${ui.escapeHtml(d.email)}</span>
                                </div>
                            </div>

                            <div class="doctor-card-foot">
                                <div>
                                    <div style="font-size:0.7rem;text-transform:uppercase;color:var(--text-muted);font-weight:600;">Consultation Fee</div>
                                    <div style="font-size:1rem;font-weight:800;color:var(--navy-900);">${ui.formatCurrency(d.consultation_fee)}</div>
                                </div>
                                ${canManage ? `
                                    <div class="table-actions">
                                        <button type="button" class="btn btn-secondary btn-sm" data-edit-doctor="${ui.escapeHtml(d.id)}">
                                            <i data-lucide="pencil" style="width:14px;height:14px;"></i>
                                            Edit
                                        </button>
                                        <button type="button" class="btn btn-ghost btn-icon" title="Remove Doctor" style="color:var(--danger-text);" data-delete-doctor="${ui.escapeHtml(d.id)}">
                                            <i data-lucide="trash-2" style="width:16px;height:16px;"></i>
                                        </button>
                                    </div>
                                ` : `<span class="badge badge-neutral">Read-Only</span>`}
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;

        gridWrap.querySelectorAll('[data-edit-doctor]').forEach((btn) => {
            btn.addEventListener('click', () => openEditModal(btn.getAttribute('data-edit-doctor')));
        });
        gridWrap.querySelectorAll('[data-delete-doctor]').forEach((btn) => {
            btn.addEventListener('click', () => handleDelete(btn.getAttribute('data-delete-doctor')));
        });

        ui.renderIcons();
    }

    async function loadDoctors() {
        const { gridWrap } = getElements();
        ui.renderLoading(gridWrap, 'Loading medical staff directory...');
        try {
            allDoctors = await db.doctors.list();
            populateDepartmentFilter();
            applyFilters();
        } catch (err) {
            ui.renderError(gridWrap, err.message, loadDoctors);
        }
    }

    function openAddModal() {
        const { form, modalTitle, submitBtn } = getElements();
        editingId = null;
        form.reset();
        document.getElementById('doctor-fee').value = '500';
        modalTitle.textContent = 'Add New Doctor';
        submitBtn.textContent = 'Add Doctor';
        ui.openModal('doctor-modal');
    }

    function openEditModal(id) {
        const doc = allDoctors.find((d) => d.id === id);
        if (!doc) return;
        const { modalTitle, submitBtn } = getElements();
        editingId = id;
        modalTitle.textContent = `Edit Doctor (${doc.doctor_code})`;
        submitBtn.textContent = 'Save Changes';

        document.getElementById('doctor-name').value = doc.full_name || '';
        document.getElementById('doctor-specialization').value = doc.specialization || '';
        document.getElementById('doctor-department').value = doc.department || '';
        document.getElementById('doctor-phone').value = doc.phone || '';
        document.getElementById('doctor-email').value = doc.email || '';
        document.getElementById('doctor-availability').value = doc.availability || 'Available';
        document.getElementById('doctor-fee').value = doc.consultation_fee ?? 500;

        ui.openModal('doctor-modal');
    }

    async function handleDelete(id) {
        const doc = allDoctors.find((d) => d.id === id);
        if (!doc) return;

        const ok = await ui.confirm({
            title: 'Remove Doctor',
            message: `Remove ${doc.full_name} (${doc.doctor_code}) from the hospital directory? Doctors linked to active appointments or records cannot be deleted.`,
            confirmText: 'Remove Doctor',
            danger: true
        });
        if (!ok) return;

        try {
            await db.doctors.remove(id);
            ui.toast('Doctor Removed', `${doc.full_name} has been removed.`, 'success');
            await loadDoctors();
        } catch (err) {
            ui.toast('Cannot Remove Doctor', err.message, 'error');
        }
    }

    async function handleFormSubmit(e) {
        e.preventDefault();
        const { submitBtn } = getElements();
        const payload = {
            full_name: document.getElementById('doctor-name').value.trim(),
            specialization: document.getElementById('doctor-specialization').value.trim(),
            department: document.getElementById('doctor-department').value.trim(),
            phone: document.getElementById('doctor-phone').value.trim(),
            email: document.getElementById('doctor-email').value.trim(),
            availability: document.getElementById('doctor-availability').value,
            consultation_fee: Number(document.getElementById('doctor-fee').value)
        };

        if (!payload.full_name || !payload.specialization || !payload.department || !payload.email) {
            ui.toast('Validation Error', 'Please complete all required doctor details.', 'warning');
            return;
        }
        if (Number.isNaN(payload.consultation_fee) || payload.consultation_fee < 0) {
            ui.toast('Validation Error', 'Consultation fee must be zero or positive.', 'warning');
            return;
        }

        submitBtn.disabled = true;
        try {
            if (editingId) {
                await db.doctors.update(editingId, payload);
                ui.toast('Doctor Updated', `${payload.full_name}'s details were saved.`, 'success');
            } else {
                await db.doctors.create(payload);
                ui.toast('Doctor Added', `${payload.full_name} added to medical staff.`, 'success');
            }
            ui.closeModal('doctor-modal');
            await loadDoctors();
        } catch (err) {
            ui.toast('Save Failed', err.message, 'error');
        } finally {
            submitBtn.disabled = false;
        }
    }

    async function init() {
        const user = await ui.initShell({
            activePage: 'doctors',
            title: 'Doctor Directory & Availability',
            subtitle: 'Manage specialists, departments, consultation fees and duty status'
        });
        if (!user) return;

        const { addBtn, searchInput, availFilter, deptFilter, form } = getElements();
        if (!auth.can('manageDoctors') && addBtn) {
            addBtn.style.display = 'none';
        }
        if (addBtn) addBtn.addEventListener('click', openAddModal);
        if (searchInput) searchInput.addEventListener('input', applyFilters);
        if (availFilter) availFilter.addEventListener('change', applyFilters);
        if (deptFilter) deptFilter.addEventListener('change', applyFilters);
        if (form) form.addEventListener('submit', handleFormSubmit);

        await loadDoctors();
    }

    document.addEventListener('DOMContentLoaded', init);
})();
