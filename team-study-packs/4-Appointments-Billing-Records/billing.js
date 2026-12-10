/**
 * ============================================================================
 * Hospital Management System - Billing & Invoice Management Module
 * ============================================================================
 * Note: Payment updates in this academic project are SIMULATED (no real
 * payment gateway integration) and explicitly labelled as such.
 * ============================================================================
 */
(function () {
    const ui = window.HMS.ui;
    const db = window.HMS.db;
    const auth = window.HMS.auth;

    let allBills = [];
    let patientsCache = [];
    let appointmentsCache = [];
    let doctorsCache = [];
    let lineItems = [];
    let activePaymentBillId = null;

    const SERVICE_PRESETS = [
        { label: 'General Consultation', category: 'Consultation', price: 500 },
        { label: 'Specialist Consultation', category: 'Consultation', price: 900 },
        { label: 'Complete Blood Count (CBC)', category: 'Diagnostics', price: 450 },
        { label: '12-Lead ECG & Monitoring', category: 'Diagnostics', price: 1200 },
        { label: 'Pharmacy Prescription Pack', category: 'Pharmacy', price: 350 },
        { label: 'Daycare Procedure / Dressing', category: 'Procedure', price: 650 }
    ];

    function getElements() {
        return {
            mainContent: document.getElementById('main-content'),
            tableWrap: document.getElementById('billing-table-wrap'),
            summaryStrip: document.getElementById('billing-summary-strip'),
            searchInput: document.getElementById('billing-search'),
            statusFilter: document.getElementById('billing-status-filter'),
            addBtn: document.getElementById('new-bill-btn'),
            form: document.getElementById('bill-form'),
            patientSelect: document.getElementById('bill-patient'),
            appointmentSelect: document.getElementById('bill-appointment'),
            itemsListEl: document.getElementById('bill-items-container'),
            addItemBtn: document.getElementById('add-bill-item-btn'),
            presetSelect: document.getElementById('bill-preset-select'),
            taxInput: document.getElementById('bill-tax-percent'),
            discountInput: document.getElementById('bill-discount'),
            paidInput: document.getElementById('bill-paid-amount'),
            submitBtn: document.getElementById('bill-submit-btn'),
            paymentForm: document.getElementById('payment-update-form'),
            invoiceContent: document.getElementById('invoice-print-area')
        };
    }

    function calculateTotals() {
        const { taxInput, discountInput, paidInput } = getElements();
        const subtotal = lineItems.reduce((sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unit_price) || 0), 0);
        const taxPercent = Math.max(0, Number(taxInput.value || 0));
        const taxAmount = Number(((subtotal * taxPercent) / 100).toFixed(2));
        const discount = Math.max(0, Number(discountInput.value || 0));
        const netTotal = Math.max(0, Number((subtotal + taxAmount - discount).toFixed(2)));
        const paid = Math.min(netTotal, Math.max(0, Number(paidInput.value || 0)));
        const balance = Math.max(0, Number((netTotal - paid).toFixed(2)));

        document.getElementById('calc-subtotal').textContent = ui.formatCurrency(subtotal);
        document.getElementById('calc-tax').textContent = ui.formatCurrency(taxAmount);
        document.getElementById('calc-discount').textContent = `- ${ui.formatCurrency(discount)}`;
        document.getElementById('calc-total').textContent = ui.formatCurrency(netTotal);
        document.getElementById('calc-balance').textContent = ui.formatCurrency(balance);

        let statusText = 'Unpaid';
        if (netTotal > 0 && paid >= netTotal) statusText = 'Paid';
        else if (paid > 0 && paid < netTotal) statusText = 'Partially Paid';
        document.getElementById('calc-status-preview').innerHTML = ui.getStatusBadge(statusText);

        return { subtotal, taxPercent, taxAmount, discount, netTotal, paid, statusText };
    }

    function renderLineItemsEditor() {
        const { itemsListEl } = getElements();
        if (!itemsListEl) return;

        itemsListEl.innerHTML = lineItems.map((item, idx) => `
            <div class="bill-item-row" data-item-index="${idx}">
                <input type="text" class="form-control" placeholder="Service / Charge description" value="${ui.escapeHtml(item.service_name)}" data-field="service_name" required>
                <select class="form-control" data-field="category">
                    ${['Consultation', 'Diagnostics', 'Pharmacy', 'Procedure', 'Room & Care'].map((c) =>
                        `<option value="${c}" ${item.category === c ? 'selected' : ''}>${c}</option>`
                    ).join('')}
                </select>
                <input type="number" class="form-control" min="1" step="1" value="${ui.escapeHtml(item.quantity)}" data-field="quantity" required>
                <input type="number" class="form-control" min="0" step="0.01" placeholder="Price" value="${ui.escapeHtml(item.unit_price)}" data-field="unit_price" required>
                <button type="button" class="btn btn-ghost btn-icon" title="Remove Item" style="color:var(--danger-text);" data-remove-item="${idx}">
                    <i data-lucide="trash-2" style="width:15px;height:15px;"></i>
                </button>
            </div>
        `).join('');

        itemsListEl.querySelectorAll('.bill-item-row').forEach((row) => {
            const idx = Number(row.getAttribute('data-item-index'));
            row.querySelectorAll('[data-field]').forEach((input) => {
                input.addEventListener('input', () => {
                    const field = input.getAttribute('data-field');
                    lineItems[idx][field] = (field === 'quantity' || field === 'unit_price')
                        ? Number(input.value || 0)
                        : input.value;
                    calculateTotals();
                });
            });
        });

        itemsListEl.querySelectorAll('[data-remove-item]').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (lineItems.length <= 1) {
                    ui.toast('Minimum Item Required', 'A bill must contain at least one service item.', 'warning');
                    return;
                }
                const idx = Number(btn.getAttribute('data-remove-item'));
                lineItems.splice(idx, 1);
                renderLineItemsEditor();
                calculateTotals();
            });
        });

        ui.renderIcons();
        calculateTotals();
    }

    function renderSummaryStrip() {
        const { summaryStrip } = getElements();
        if (!summaryStrip) return;
        const totalBilled = allBills.reduce((s, b) => s + Number(b.total_amount || 0), 0);
        const totalCollected = allBills.reduce((s, b) => s + Number(b.paid_amount || 0), 0);
        const totalOutstanding = Math.max(0, totalBilled - totalCollected);

        summaryStrip.innerHTML = `
            <div class="kpi-card">
                <div class="kpi-top"><span class="kpi-label">Total Billed</span><div class="kpi-icon navy"><i data-lucide="file-text"></i></div></div>
                <div class="kpi-value">${ui.formatCurrency(totalBilled)}</div>
                <div class="kpi-sub">${allBills.length} invoices generated</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-top"><span class="kpi-label">Total Collected</span><div class="kpi-icon green"><i data-lucide="check-circle-2"></i></div></div>
                <div class="kpi-value">${ui.formatCurrency(totalCollected)}</div>
                <div class="kpi-sub">Simulated payments settled</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-top"><span class="kpi-label">Outstanding Balance</span><div class="kpi-icon amber"><i data-lucide="wallet"></i></div></div>
                <div class="kpi-value">${ui.formatCurrency(totalOutstanding)}</div>
                <div class="kpi-sub">Pending / partially paid</div>
            </div>
        `;
        ui.renderIcons();
    }

    function applyFilters() {
        const { searchInput, statusFilter } = getElements();
        const q = (searchInput.value || '').trim().toLowerCase();
        const status = statusFilter.value;

        const filtered = allBills.filter((b) => {
            const pName = (b.patient && b.patient.full_name ? b.patient.full_name : '').toLowerCase();
            const pCode = (b.patient && b.patient.patient_code ? b.patient.patient_code : '').toLowerCase();
            const matchesQuery = !q ||
                b.bill_code.toLowerCase().includes(q) ||
                pName.includes(q) ||
                pCode.includes(q);
            const matchesStatus = !status || b.payment_status === status;
            return matchesQuery && matchesStatus;
        });

        renderBillsTable(filtered);
    }

    function renderBillsTable(list) {
        const { tableWrap } = getElements();
        const canDelete = auth.can('deleteBilling');

        if (!list.length) {
            ui.renderEmpty(
                tableWrap,
                'receipt',
                'No Billing Records Found',
                'Generate a new patient bill or clear your search filters.'
            );
            return;
        }

        tableWrap.innerHTML = `
            <div class="table-responsive">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Invoice ID</th>
                            <th>Patient</th>
                            <th>Bill Date</th>
                            <th>Total</th>
                            <th>Paid</th>
                            <th>Status (Simulated)</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${list.map((b) => {
                            const balance = Math.max(0, Number(b.total_amount || 0) - Number(b.paid_amount || 0));
                            return `
                                <tr>
                                    <td><span class="code-pill">${ui.escapeHtml(b.bill_code)}</span></td>
                                    <td>
                                        <div style="font-weight:600;color:var(--navy-900);">${ui.escapeHtml(b.patient ? b.patient.full_name : 'Patient')}</div>
                                        <div style="font-size:0.75rem;color:var(--text-muted);">${ui.escapeHtml(b.patient ? b.patient.patient_code : '')}</div>
                                    </td>
                                    <td>${ui.formatDate(b.bill_date)}</td>
                                    <td style="font-weight:700;">${ui.formatCurrency(b.total_amount)}</td>
                                    <td>
                                        <div>${ui.formatCurrency(b.paid_amount)}</div>
                                        ${balance > 0 ? `<div style="font-size:0.73rem;color:var(--danger-text);">Due: ${ui.formatCurrency(balance)}</div>` : ''}
                                    </td>
                                    <td>
                                        ${ui.getStatusBadge(b.payment_status)}
                                        <div style="font-size:0.72rem;color:var(--text-muted);margin-top:2px;">${ui.escapeHtml(b.payment_mode || 'Simulated')}</div>
                                    </td>
                                    <td>
                                        <div class="table-actions">
                                            <button type="button" class="btn btn-secondary btn-sm" data-view-invoice="${ui.escapeHtml(b.id)}">
                                                <i data-lucide="printer" style="width:14px;height:14px;"></i>
                                                Invoice
                                            </button>
                                            <button type="button" class="btn btn-teal btn-sm" data-update-payment="${ui.escapeHtml(b.id)}">
                                                Update Pay
                                            </button>
                                            ${canDelete ? `
                                                <button type="button" class="btn btn-ghost btn-icon" title="Delete Bill" style="color:var(--danger-text);" data-delete-bill="${ui.escapeHtml(b.id)}">
                                                    <i data-lucide="trash-2" style="width:16px;height:16px;"></i>
                                                </button>
                                            ` : ''}
                                        </div>
                                    </td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `;

        tableWrap.querySelectorAll('[data-view-invoice]').forEach((btn) => {
            btn.addEventListener('click', () => openInvoiceModal(btn.getAttribute('data-view-invoice')));
        });
        tableWrap.querySelectorAll('[data-update-payment]').forEach((btn) => {
            btn.addEventListener('click', () => openPaymentModal(btn.getAttribute('data-update-payment')));
        });
        tableWrap.querySelectorAll('[data-delete-bill]').forEach((btn) => {
            btn.addEventListener('click', () => handleDelete(btn.getAttribute('data-delete-bill')));
        });

        ui.renderIcons();
    }

    function populateDropdowns() {
        const { patientSelect, appointmentSelect, presetSelect } = getElements();
        if (patientSelect) {
            patientSelect.innerHTML = `<option value="">-- Select Patient --</option>` +
                patientsCache.map((p) =>
                    `<option value="${ui.escapeHtml(p.id)}">${ui.escapeHtml(p.patient_code)} — ${ui.escapeHtml(p.full_name)}</option>`
                ).join('');
        }
        if (appointmentSelect) {
            appointmentSelect.innerHTML = `<option value="">-- Optional: Link Appointment --</option>` +
                appointmentsCache.map((a) =>
                    `<option value="${ui.escapeHtml(a.id)}">${ui.escapeHtml(a.appointment_code)} — ${ui.escapeHtml(a.patient ? a.patient.full_name : '')} (${ui.escapeHtml(a.doctor ? a.doctor.full_name : '')})</option>`
                ).join('');
        }
        if (presetSelect) {
            presetSelect.innerHTML = `<option value="">+ Quick Add Hospital Service...</option>` +
                SERVICE_PRESETS.map((p, idx) =>
                    `<option value="${idx}">${ui.escapeHtml(p.label)} (${ui.formatCurrency(p.price)})</option>`
                ).join('');
        }
    }

    function openNewBillModal() {
        const { form } = getElements();
        form.reset();
        document.getElementById('bill-date').value = window.HMS.demoData.offsetDate(0);
        document.getElementById('bill-tax-percent').value = window.HMS.CONFIG.TAX_PERCENT || 5;
        document.getElementById('bill-discount').value = 0;
        document.getElementById('bill-paid-amount').value = 0;
        lineItems = [
            { service_name: 'General Consultation', category: 'Consultation', quantity: 1, unit_price: 500 }
        ];
        renderLineItemsEditor();
        ui.openModal('bill-modal');
    }

    function openPaymentModal(billId) {
        const bill = allBills.find((b) => b.id === billId);
        if (!bill) return;
        activePaymentBillId = billId;

        document.getElementById('pay-modal-invoice-label').textContent =
            `${bill.bill_code} • ${bill.patient ? bill.patient.full_name : ''} (Total: ${ui.formatCurrency(bill.total_amount)})`;
        document.getElementById('pay-status-select').value = bill.payment_status;
        document.getElementById('pay-amount-input').value = bill.paid_amount;
        document.getElementById('pay-mode-select').value = bill.payment_mode || 'Simulated - Counter';

        ui.openModal('payment-modal');
    }

    function openInvoiceModal(billId) {
        const bill = allBills.find((b) => b.id === billId);
        if (!bill) return;
        const { invoiceContent } = getElements();
        const cfg = window.HMS.CONFIG;
        const items = bill.bill_items || [];
        const balance = Math.max(0, Number(bill.total_amount || 0) - Number(bill.paid_amount || 0));

        invoiceContent.innerHTML = `
            <div class="invoice-sheet">
                <div class="invoice-header">
                    <div>
                        <h2 style="margin:0;color:var(--navy-900);font-size:1.35rem;">${ui.escapeHtml(cfg.HOSPITAL_NAME)}</h2>
                        <div style="font-size:0.82rem;color:var(--text-secondary);max-width:340px;">${ui.escapeHtml(cfg.HOSPITAL_ADDRESS)}</div>
                        <div style="font-size:0.82rem;color:var(--text-secondary);">Tel: ${ui.escapeHtml(cfg.HOSPITAL_PHONE)}</div>
                    </div>
                    <div style="text-align:right;">
                        <div style="font-size:0.75rem;text-transform:uppercase;color:var(--text-muted);font-weight:700;">Tax Invoice (Demo)</div>
                        <div style="font-size:1.2rem;font-weight:800;color:var(--navy-900);">${ui.escapeHtml(bill.bill_code)}</div>
                        <div style="font-size:0.82rem;color:var(--text-secondary);">Date: ${ui.formatDate(bill.bill_date)}</div>
                        <div style="margin-top:6px;">${ui.getStatusBadge(bill.payment_status)}</div>
                    </div>
                </div>

                <div class="profile-detail-grid" style="margin-bottom:1.25rem;">
                    <div class="detail-item"><label>Billed To</label><span>${ui.escapeHtml(bill.patient ? bill.patient.full_name : 'Patient')}</span></div>
                    <div class="detail-item"><label>Patient ID</label><span>${ui.escapeHtml(bill.patient ? bill.patient.patient_code : '—')}</span></div>
                    <div class="detail-item"><label>Phone</label><span>${ui.escapeHtml(bill.patient ? bill.patient.phone : '—')}</span></div>
                    <div class="detail-item"><label>Payment Mode (Simulated)</label><span>${ui.escapeHtml(bill.payment_mode || 'Simulated - Counter')}</span></div>
                </div>

                <table class="data-table" style="border:1px solid var(--border-color);margin-bottom:1.25rem;">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Service Description</th>
                            <th>Category</th>
                            <th style="text-align:right;">Qty</th>
                            <th style="text-align:right;">Unit Price</th>
                            <th style="text-align:right;">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${items.map((it, i) => `
                            <tr>
                                <td>${i + 1}</td>
                                <td style="font-weight:600;">${ui.escapeHtml(it.service_name)}</td>
                                <td>${ui.escapeHtml(it.category)}</td>
                                <td style="text-align:right;">${ui.escapeHtml(it.quantity)}</td>
                                <td style="text-align:right;">${ui.formatCurrency(it.unit_price)}</td>
                                <td style="text-align:right;font-weight:600;">${ui.formatCurrency(it.line_total)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>

                <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:16px;">
                    <div style="font-size:0.78rem;color:var(--text-muted);max-width:340px;">
                        <strong>Notes:</strong> ${ui.escapeHtml(bill.notes || 'Thank you for choosing REVA Care Multi-Specialty Hospital.')}<br>
                        <em>Simulated billing receipt generated for academic project demonstration.</em>
                    </div>
                    <div class="bill-summary-box" style="min-width:260px;">
                        <div class="bill-summary-row"><span>Subtotal</span><span>${ui.formatCurrency(bill.subtotal)}</span></div>
                        <div class="bill-summary-row"><span>Tax (${ui.escapeHtml(bill.tax_percent)}%)</span><span>${ui.formatCurrency(bill.tax_amount)}</span></div>
                        <div class="bill-summary-row"><span>Discount</span><span>- ${ui.formatCurrency(bill.discount_amount)}</span></div>
                        <div class="bill-summary-row total"><span>Grand Total</span><span>${ui.formatCurrency(bill.total_amount)}</span></div>
                        <div class="bill-summary-row"><span>Amount Paid</span><span style="color:var(--success-text);font-weight:700;">${ui.formatCurrency(bill.paid_amount)}</span></div>
                        <div class="bill-summary-row"><span>Balance Due</span><span style="font-weight:700;">${ui.formatCurrency(balance)}</span></div>
                    </div>
                </div>
            </div>
        `;

        ui.openModal('invoice-modal');
    }

    async function handleCreateBill(e) {
        e.preventDefault();
        const { submitBtn } = getElements();
        const patientId = document.getElementById('bill-patient').value;
        if (!patientId) {
            ui.toast('Validation Error', 'Please select a patient.', 'warning');
            return;
        }
        const validItems = lineItems.filter((it) => it.service_name.trim() && Number(it.quantity) > 0);
        if (!validItems.length) {
            ui.toast('Validation Error', 'Please add at least one valid service charge.', 'warning');
            return;
        }

        const payload = {
            patient_id: patientId,
            appointment_id: document.getElementById('bill-appointment').value || null,
            bill_date: document.getElementById('bill-date').value,
            tax_percent: Number(document.getElementById('bill-tax-percent').value || 0),
            discount_amount: Number(document.getElementById('bill-discount').value || 0),
            paid_amount: Number(document.getElementById('bill-paid-amount').value || 0),
            payment_mode: document.getElementById('bill-payment-mode').value,
            notes: document.getElementById('bill-notes').value.trim()
        };

        submitBtn.disabled = true;
        try {
            const created = await db.bills.create(payload, validItems);
            ui.toast('Invoice Generated', `${created.bill_code} created successfully.`, 'success');
            ui.closeModal('bill-modal');
            await loadData();
        } catch (err) {
            ui.toast('Billing Error', err.message, 'error');
        } finally {
            submitBtn.disabled = false;
        }
    }

    async function handleUpdatePayment(e) {
        e.preventDefault();
        const bill = allBills.find((b) => b.id === activePaymentBillId);
        if (!bill) return;

        let status = document.getElementById('pay-status-select').value;
        let paidAmount = Math.max(0, Number(document.getElementById('pay-amount-input').value || 0));
        const mode = document.getElementById('pay-mode-select').value;

        if (status === 'Paid') {
            paidAmount = Number(bill.total_amount);
        } else if (status === 'Unpaid') {
            paidAmount = 0;
        } else {
            paidAmount = Math.min(Number(bill.total_amount), paidAmount);
        }

        try {
            await db.bills.updatePayment(bill.id, {
                payment_status: status,
                paid_amount: paidAmount,
                payment_mode: mode
            });
            ui.toast('Simulated Payment Updated', `${bill.bill_code} marked as ${status}.`, 'success');
            ui.closeModal('payment-modal');
            await loadData();
        } catch (err) {
            ui.toast('Update Failed', err.message, 'error');
        }
    }

    async function handleDelete(id) {
        const bill = allBills.find((b) => b.id === id);
        if (!bill) return;
        const ok = await ui.confirm({
            title: 'Delete Invoice',
            message: `Delete invoice ${bill.bill_code}? This action cannot be undone.`,
            confirmText: 'Delete Invoice',
            danger: true
        });
        if (!ok) return;

        try {
            await db.bills.remove(id);
            ui.toast('Invoice Deleted', `${bill.bill_code} removed.`, 'success');
            await loadData();
        } catch (err) {
            ui.toast('Delete Failed', err.message, 'error');
        }
    }

    async function loadData() {
        const { tableWrap } = getElements();
        ui.renderLoading(tableWrap, 'Loading billing records...');
        try {
            const [billList, patList, aptList, docList] = await Promise.all([
                db.bills.list(),
                db.patients.list(),
                db.appointments.list(),
                db.doctors.list()
            ]);
            allBills = billList;
            patientsCache = patList;
            appointmentsCache = aptList;
            doctorsCache = docList;
            populateDropdowns();
            renderSummaryStrip();
            applyFilters();
        } catch (err) {
            ui.renderError(tableWrap, err.message, loadData);
        }
    }

    async function init() {
        const user = await ui.initShell({
            activePage: 'billing',
            title: 'Billing & Invoicing',
            subtitle: 'Generate itemized hospital bills, track simulated payments and print invoices'
        });
        if (!user) return;

        const {
            mainContent, searchInput, statusFilter, addBtn, form,
            appointmentSelect, addItemBtn, presetSelect, taxInput,
            discountInput, paidInput, paymentForm
        } = getElements();

        if (!auth.can('viewBilling')) {
            ui.renderAccessDenied(mainContent, 'Billing & Invoicing', 'Admin and Receptionist roles');
            return;
        }

        if (searchInput) searchInput.addEventListener('input', applyFilters);
        if (statusFilter) statusFilter.addEventListener('change', applyFilters);
        if (addBtn) addBtn.addEventListener('click', openNewBillModal);
        if (form) form.addEventListener('submit', handleCreateBill);
        if (paymentForm) paymentForm.addEventListener('submit', handleUpdatePayment);

        if (addItemBtn) {
            addItemBtn.addEventListener('click', () => {
                lineItems.push({ service_name: '', category: 'Diagnostics', quantity: 1, unit_price: 0 });
                renderLineItemsEditor();
            });
        }

        if (presetSelect) {
            presetSelect.addEventListener('change', () => {
                if (presetSelect.value === '') return;
                const preset = SERVICE_PRESETS[Number(presetSelect.value)];
                if (preset) {
                    lineItems.push({
                        service_name: preset.label,
                        category: preset.category,
                        quantity: 1,
                        unit_price: preset.price
                    });
                    renderLineItemsEditor();
                }
                presetSelect.value = '';
            });
        }

        if (appointmentSelect) {
            appointmentSelect.addEventListener('change', () => {
                const apt = appointmentsCache.find((a) => a.id === appointmentSelect.value);
                if (!apt) return;
                document.getElementById('bill-patient').value = apt.patient_id;
                const doc = doctorsCache.find((d) => d.id === apt.doctor_id);
                if (doc) {
                    lineItems[0] = {
                        service_name: `${doc.specialization} Consultation (${doc.full_name})`,
                        category: 'Consultation',
                        quantity: 1,
                        unit_price: Number(doc.consultation_fee || 500)
                    };
                    renderLineItemsEditor();
                }
            });
        }

        [taxInput, discountInput, paidInput].forEach((el) => {
            if (el) el.addEventListener('input', calculateTotals);
        });

        const payStatusSel = document.getElementById('pay-status-select');
        if (payStatusSel) {
            payStatusSel.addEventListener('change', () => {
                const bill = allBills.find((b) => b.id === activePaymentBillId);
                if (!bill) return;
                const amtInput = document.getElementById('pay-amount-input');
                if (payStatusSel.value === 'Paid') amtInput.value = bill.total_amount;
                else if (payStatusSel.value === 'Unpaid') amtInput.value = 0;
            });
        }

        const printBtn = document.getElementById('print-invoice-btn');
        if (printBtn) {
            printBtn.addEventListener('click', () => {
                document.body.classList.add('printing-invoice');
                window.print();
                setTimeout(() => document.body.classList.remove('printing-invoice'), 500);
            });
        }

        await loadData();
    }

    document.addEventListener('DOMContentLoaded', init);
})();
