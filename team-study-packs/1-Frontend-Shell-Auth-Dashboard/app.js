/**
 * ============================================================================
 * Hospital Management System - Shared Application Shell, UI Utilities & Dashboard
 * ============================================================================
 */
window.HMS = window.HMS || {};

(function () {
    let appointmentChartInstance = null;
    let revenueChartInstance = null;

    function escapeHtml(value) {
        if (value === null || value === undefined) return '';
        return String(value)
            .replace(/&/g, '&amp;') 
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatCurrency(amount) {
        const num = Number(amount || 0);
        const symbol = (window.HMS.CONFIG && window.HMS.CONFIG.CURRENCY_SYMBOL) || '₹';
        return `${symbol}${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }

    function formatDate(dateStr) {
        if (!dateStr) return '—';
        const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
        if (Number.isNaN(parsed.getTime())) return dateStr;
        return parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    }

    function formatTime(timeStr) {
        if (!timeStr) return '—';
        const parts = String(timeStr).split(':');
        if (parts.length < 2) return timeStr;
        const h = parseInt(parts[0], 10);
        const m = parts[1];
        const ampm = h >= 12 ? 'PM' : 'AM';
        const h12 = h % 12 || 12;
        return `${h12}:${m} ${ampm}`;
    }

    function getStatusBadge(status) {
        const map = {
            'Available': 'badge-success',
            'In Consultation': 'badge-info',
            'On Leave': 'badge-warning',
            'Off Duty': 'badge-neutral',
            'Scheduled': 'badge-info',
            'Pending': 'badge-warning',
            'Completed': 'badge-success',
            'Cancelled': 'badge-danger',
            'Paid': 'badge-success',
            'Unpaid': 'badge-danger',
            'Partially Paid': 'badge-warning'
        };
        const cls = map[status] || 'badge-neutral';
        return `<span class="badge ${cls}">${escapeHtml(status)}</span>`;
    }

    function renderIcons() {
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    }

    function ensureToastContainer() {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.className = 'toast-container';
            document.body.appendChild(container);
        }
        return container;
    }

    function toast(title, message = '', type = 'success') {
        const container = ensureToastContainer();
        const iconMap = {
            success: 'check-circle-2',
            error: 'alert-circle',
            warning: 'alert-triangle',
            info: 'info'
        };
        const el = document.createElement('div');
        el.className = `toast toast-${type}`;
        el.innerHTML = `
            <i data-lucide="${iconMap[type] || 'info'}" style="width:20px;height:20px;flex-shrink:0;margin-top:2px;"></i>
            <div class="toast-content">
                <div class="toast-title">${escapeHtml(title)}</div>
                ${message ? `<div class="toast-message">${escapeHtml(message)}</div>` : ''}
            </div>
        `;
        container.appendChild(el);
        renderIcons();

        setTimeout(() => {
            el.style.opacity = '0';
            el.style.transform = 'translateX(16px)';
            el.style.transition = 'all 0.2s ease';
            setTimeout(() => el.remove(), 220);
        }, 3800);
    }

    function ensureConfirmModal() {
        let modal = document.getElementById('hms-confirm-modal');
        if (modal) return modal;

        modal = document.createElement('div');
        modal.id = 'hms-confirm-modal';
        modal.className = 'modal-backdrop';
        modal.innerHTML = `
            <div class="modal-dialog modal-sm" role="dialog" aria-modal="true" aria-labelledby="hms-confirm-title">
                <div class="modal-header">
                    <h3 class="modal-title" id="hms-confirm-title">Confirm Action</h3>
                    <button type="button" class="modal-close" data-confirm-cancel aria-label="Close">
                        <i data-lucide="x" style="width:18px;height:18px;"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <p id="hms-confirm-message" style="margin:0;color:var(--text-secondary);font-size:0.92rem;"></p>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-confirm-cancel>Cancel</button>
                    <button type="button" class="btn btn-danger" id="hms-confirm-ok">Confirm</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        renderIcons();
        return modal;
    }

    function confirm({ title = 'Confirm Action', message = 'Are you sure?', confirmText = 'Confirm', danger = true }) {
        return new Promise((resolve) => {
            const modal = ensureConfirmModal();
            const titleEl = modal.querySelector('#hms-confirm-title');
            const msgEl = modal.querySelector('#hms-confirm-message');
            const okBtn = modal.querySelector('#hms-confirm-ok');
            const cancelBtns = modal.querySelectorAll('[data-confirm-cancel]');

            titleEl.textContent = title;
            msgEl.textContent = message;
            okBtn.textContent = confirmText;
            okBtn.className = `btn ${danger ? 'btn-danger' : 'btn-primary'}`;

            const cleanup = (result) => {
                modal.classList.remove('open');
                okBtn.onclick = null;
                cancelBtns.forEach((b) => { b.onclick = null; });
                modal.onclick = null;
                resolve(result);
            };

            okBtn.onclick = () => cleanup(true);
            cancelBtns.forEach((b) => { b.onclick = () => cleanup(false); });
            modal.onclick = (e) => {
                if (e.target === modal) cleanup(false);
            };

            modal.classList.add('open');
        });
    }

    function openModal(id) {
        const el = document.getElementById(id);
        if (el) {
            el.classList.add('open');
            renderIcons();
        }
    }

    function closeModal(id) {
        const el = document.getElementById(id);
        if (el) el.classList.remove('open');
    }

    function renderLoading(container, message = 'Loading records...') {
        if (!container) return;
        container.innerHTML = `
            <div class="state-box">
                <div class="spinner"></div>
                <div style="font-weight:600;color:var(--text-secondary);">${escapeHtml(message)}</div>
            </div>
        `;
    }

    function renderEmpty(container, icon, title, subtitle) {
        if (!container) return;
        container.innerHTML = `
            <div class="state-box">
                <div class="state-icon">
                    <i data-lucide="${escapeHtml(icon)}" style="width:24px;height:24px;"></i>
                </div>
                <div style="font-weight:700;color:var(--navy-900);">${escapeHtml(title)}</div>
                <div style="font-size:0.84rem;max-width:360px;">${escapeHtml(subtitle)}</div>
            </div>
        `;
        renderIcons();
    }

    function renderError(container, message, retryFn) {
        if (!container) return;
        const btnId = `retry-btn-${Date.now()}`;
        container.innerHTML = `
            <div class="state-box">
                <div class="state-icon" style="background:var(--danger-bg);color:var(--danger-text);">
                    <i data-lucide="alert-triangle" style="width:24px;height:24px;"></i>
                </div>
                <div style="font-weight:700;color:var(--danger-text);">Unable to Load Data</div>
                <div style="font-size:0.85rem;max-width:460px;color:var(--text-secondary);">${escapeHtml(message)}</div>
                ${retryFn ? `<button type="button" class="btn btn-secondary btn-sm" id="${btnId}">Try Again</button>` : ''}
            </div>
        `;
        renderIcons();
        if (retryFn) {
            const btn = document.getElementById(btnId);
            if (btn) btn.addEventListener('click', retryFn);
        }
    }

    function renderAccessDenied(container, moduleName, allowedText) {
        if (!container) return;
        const base = window.HMS.auth.getBasePath();
        container.innerHTML = `
            <div class="card">
                <div class="card-body">
                    <div class="state-box">
                        <div class="state-icon" style="background:var(--warning-bg);color:var(--warning-text);">
                            <i data-lucide="shield-alert" style="width:26px;height:26px;"></i>
                        </div>
                        <div style="font-weight:700;font-size:1.05rem;color:var(--navy-900);">Access Restricted by Role Policy</div>
                        <div style="font-size:0.88rem;max-width:480px;color:var(--text-secondary);">
                            The <strong>${escapeHtml(moduleName)}</strong> module is restricted to ${escapeHtml(allowedText)}.
                            This rule is enforced both in the UI and in PostgreSQL via Supabase Row Level Security (RLS).
                        </div>
                        <a href="${base}dashboard.html" class="btn btn-primary btn-sm" style="margin-top:6px;">
                            <i data-lucide="arrow-left" style="width:15px;height:15px;"></i>
                            Return to Dashboard
                        </a>
                    </div>
                </div>
            </div>
        `;
        renderIcons();
    }

    function buildNavItems(base, userRole) {
        const items = [
            { id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard', href: `${base}dashboard.html`, visible: true },
            { id: 'patients', label: 'Patients', icon: 'users', href: `${base}pages/patients.html`, visible: true },
            { id: 'doctors', label: 'Doctors', icon: 'stethoscope', href: `${base}pages/doctors.html`, visible: true },
            { id: 'appointments', label: 'Appointments', icon: 'calendar-clock', href: `${base}pages/appointments.html`, visible: true },
            { id: 'billing', label: 'Billing & Invoices', icon: 'receipt', href: `${base}pages/billing.html`, visible: userRole === 'admin' || userRole === 'receptionist' },
            { id: 'medical-records', label: 'Medical Records', icon: 'file-heart', href: `${base}pages/medical-records.html`, visible: userRole === 'admin' || userRole === 'doctor' }
        ];
        return items.filter((i) => i.visible);
    }

    async function initShell({ activePage, title, subtitle }) {
        const user = await window.HMS.auth.requireAuth();
        if (!user) return null;

        const base = window.HMS.auth.getBasePath();
        const isDemo = window.HMS.isDemoMode();
        const initials = (user.full_name || 'U')
            .split(/\s+/)
            .map((p) => p[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();

        const navHtml = buildNavItems(base, user.role)
            .map((item) => `
                <a href="${item.href}" class="nav-link ${item.id === activePage ? 'active' : ''}">
                    <i data-lucide="${item.icon}"></i>
                    <span>${escapeHtml(item.label)}</span>
                </a>
            `)
            .join('');

        const sidebarEl = document.getElementById('app-sidebar');
        if (sidebarEl) {
            sidebarEl.innerHTML = `
                <div class="sidebar-brand">
                    <img src="${base}assets/hospital-logo.svg" alt="REVA Care HMS Logo">
                    <div class="brand-text">
                        <h1>${escapeHtml(window.HMS.CONFIG.APP_NAME)}</h1>
                        <span>CSIT A6 • Hospital Suite</span>
                    </div>
                </div>
                <nav class="sidebar-nav" aria-label="Main Navigation">
                    <div class="nav-section-label">Hospital Modules</div>
                    ${navHtml}
                </nav>
                <div class="sidebar-footer">
                    <div class="user-card">
                        <div class="user-avatar">${escapeHtml(initials)}</div>
                        <div class="user-meta">
                            <div class="user-name" title="${escapeHtml(user.full_name)}">${escapeHtml(user.full_name)}</div>
                            <div class="user-role">${escapeHtml(user.role)}</div>
                        </div>
                    </div>
                    <button type="button" id="logout-btn" class="btn btn-secondary btn-sm" style="width:100%;justify-content:center;">
                        <i data-lucide="log-out" style="width:15px;height:15px;"></i>
                        Sign Out
                    </button>
                </div>
            `;
        }

        const topbarEl = document.getElementById('app-topbar');
        if (topbarEl) {
            const modeClass = isDemo ? 'mode-demo' : 'mode-live';
            const modeText = isDemo ? 'Demo Mode (Local)' : 'Live Supabase';
            topbarEl.innerHTML = `
                <div class="topbar-left">
                    <button type="button" class="menu-toggle" id="sidebar-toggle-btn" aria-label="Toggle Menu">
                        <i data-lucide="menu" style="width:20px;height:20px;"></i>
                    </button>
                    <div>
                        <h2 class="page-heading">${escapeHtml(title)}</h2>
                        <p class="page-subheading">${escapeHtml(subtitle)}</p>
                    </div>
                </div>
                <div class="topbar-right">
                    <span class="mode-pill ${modeClass}" title="${isDemo ? 'Changes are stored locally in browser localStorage' : 'Connected to Supabase PostgreSQL'}">
                        <span class="mode-dot"></span>
                        <span class="mode-text-full">${modeText}</span>
                    </span>
                </div>
            `;
        }

        const demoBannerEl = document.getElementById('demo-banner-slot');
        if (demoBannerEl) {
            if (isDemo) {
                demoBannerEl.innerHTML = `
                    <div class="demo-banner no-print">
                        <div class="demo-banner-left">
                            <i data-lucide="flask-conical" style="width:16px;height:16px;flex-shrink:0;"></i>
                            <span>
                                <strong>Demo Mode Active:</strong> Using fictional sample records stored in browser <code>localStorage</code> (not saved to cloud Supabase).
                            </span>
                        </div>
                        <div class="demo-banner-actions">
                            <button type="button" id="reset-demo-btn" class="btn btn-secondary btn-sm">Reset Sample Data</button>
                            <a href="${base}login.html" class="btn btn-primary btn-sm">Switch Role / Live Login</a>
                        </div>
                    </div>
                `;
            } else {
                demoBannerEl.innerHTML = '';
            }
        }

        // Bind shell interactions
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => window.HMS.auth.logout());
        }

        const resetDemoBtn = document.getElementById('reset-demo-btn');
        if (resetDemoBtn) {
            resetDemoBtn.addEventListener('click', async () => {
                const ok = await confirm({
                    title: 'Reset Demo Database?',
                    message: 'This will restore all sample patients, doctors, appointments, bills, and medical records to their original demo values.',
                    confirmText: 'Reset Data',
                    danger: false
                });
                if (!ok) return;
                window.HMS.resetDemoStore();
                toast('Demo Data Reset', 'Sample hospital records have been restored.', 'info');
                setTimeout(() => window.location.reload(), 500);
            });
        }

        const toggleBtn = document.getElementById('sidebar-toggle-btn');
        const overlay = document.getElementById('sidebar-overlay');
        if (toggleBtn && sidebarEl && overlay) {
            const closeNav = () => {
                sidebarEl.classList.remove('open');
                overlay.classList.remove('open');
            };
            toggleBtn.addEventListener('click', () => {
                sidebarEl.classList.toggle('open');
                overlay.classList.toggle('open');
            });
            overlay.addEventListener('click', closeNav);
        }

        // Bind generic modal close buttons
        document.querySelectorAll('[data-close-modal]').forEach((btn) => {
            btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
        });

        renderIcons();
        return user;
    }

    // ========================================================================
    // DASHBOARD CONTROLLER (dashboard.html)
    // ========================================================================
    function renderCharts(overview) {
        if (typeof window.Chart === 'undefined') return;

        const aptCtx = document.getElementById('appointments-chart');
        if (aptCtx) {
            if (appointmentChartInstance) appointmentChartInstance.destroy();
            const counts = overview.statusCounts || {};
            appointmentChartInstance = new window.Chart(aptCtx, {
                type: 'doughnut',
                data: {
                    labels: ['Scheduled', 'Pending', 'Completed', 'Cancelled'],
                    datasets: [{
                        data: [
                            counts.Scheduled || 0,
                            counts.Pending || 0,
                            counts.Completed || 0,
                            counts.Cancelled || 0
                        ],
                        backgroundColor: ['#0284c7', '#f59e0b', '#10b981', '#ef4444'],
                        borderWidth: 2,
                        borderColor: '#ffffff'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '64%',
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { padding: 16, usePointStyle: true }
                        }
                    }
                }
            });
        }

        const revCtx = document.getElementById('revenue-chart');
        if (revCtx) {
            if (revenueChartInstance) revenueChartInstance.destroy();
            const series = overview.revenueSeries || [];
            revenueChartInstance = new window.Chart(revCtx, {
                type: 'bar',
                data: {
                    labels: series.map((s) => s.label),
                    datasets: [
                        {
                            label: 'Billed (₹)',
                            data: series.map((s) => s.billed),
                            backgroundColor: 'rgba(15, 41, 74, 0.22)',
                            borderColor: '#0f294a',
                            borderWidth: 1.5,
                            borderRadius: 6
                        },
                        {
                            label: 'Collected (₹)',
                            data: series.map((s) => s.collected),
                            backgroundColor: 'rgba(13, 148, 136, 0.85)',
                            borderColor: '#0f766e',
                            borderWidth: 1,
                            borderRadius: 6
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                callback: (val) => `₹${val}`
                            }
                        }
                    },
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { usePointStyle: true, padding: 14 }
                        }
                    }
                }
            });
        }
    }

    async function loadDashboard() {
        const kpiContainer = document.getElementById('dashboard-kpis');
        const recentBody = document.getElementById('recent-patients-body');
        const upcomingBody = document.getElementById('upcoming-appointments-body');
        const revenueCard = document.getElementById('revenue-chart-card');

        try {
            const overview = await window.HMS.db.dashboard.getOverview();

            if (kpiContainer) {
                kpiContainer.innerHTML = `
                    <div class="kpi-card">
                        <div class="kpi-top">
                            <span class="kpi-label">Total Patients</span>
                            <div class="kpi-icon navy"><i data-lucide="users"></i></div>
                        </div>
                        <div class="kpi-value">${overview.totalPatients}</div>
                        <div class="kpi-sub">Registered in system</div>
                    </div>
                    <div class="kpi-card">
                        <div class="kpi-top">
                            <span class="kpi-label">Total Doctors</span>
                            <div class="kpi-icon teal"><i data-lucide="stethoscope"></i></div>
                        </div>
                        <div class="kpi-value">${overview.totalDoctors}</div>
                        <div class="kpi-sub">Active specialists</div>
                    </div>
                    <div class="kpi-card">
                        <div class="kpi-top">
                            <span class="kpi-label">Today's Appointments</span>
                            <div class="kpi-icon info"><i data-lucide="calendar-check"></i></div>
                        </div>
                        <div class="kpi-value">${overview.todaysAppointmentsCount}</div>
                        <div class="kpi-sub">Scheduled for today</div>
                    </div>
                    <div class="kpi-card">
                        <div class="kpi-top">
                            <span class="kpi-label">Pending Appointments</span>
                            <div class="kpi-icon amber"><i data-lucide="clock-alert"></i></div>
                        </div>
                        <div class="kpi-value">${overview.pendingAppointmentsCount}</div>
                        <div class="kpi-sub">Awaiting confirmation</div>
                    </div>
                    <div class="kpi-card">
                        <div class="kpi-top">
                            <span class="kpi-label">Total Revenue</span>
                            <div class="kpi-icon green"><i data-lucide="indian-rupee"></i></div>
                        </div>
                        <div class="kpi-value">${overview.canViewBilling ? formatCurrency(overview.totalRevenue) : 'Restricted'}</div>
                        <div class="kpi-sub">${overview.canViewBilling ? `Out of ${formatCurrency(overview.billedTotal)} billed` : 'Billing hidden for doctor role'}</div>
                    </div>
                `;
            }

            if (revenueCard && !overview.canViewBilling) {
                const box = revenueCard.querySelector('.chart-box');
                if (box) {
                    box.innerHTML = `
                        <div class="state-box" style="padding:2rem 1rem;">
                            <div class="state-icon"><i data-lucide="lock"></i></div>
                            <div style="font-weight:600;color:var(--navy-900);">Revenue Data Restricted</div>
                            <div style="font-size:0.82rem;">Billing metrics are accessible only to Admin and Receptionist roles.</div>
                        </div>
                    `;
                }
            }

            renderCharts(overview);

            if (recentBody) {
                if (!overview.recentPatients.length) {
                    recentBody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:1.5rem;">No patient registrations found.</td></tr>`;
                } else {
                    recentBody.innerHTML = overview.recentPatients.map((p) => `
                        <tr>
                            <td><span class="code-pill">${escapeHtml(p.patient_code)}</span></td>
                            <td>
                                <div style="font-weight:600;">${escapeHtml(p.full_name)}</div>
                                <div style="font-size:0.76rem;color:var(--text-muted);">${escapeHtml(p.age)} yrs • ${escapeHtml(p.gender)}</div>
                            </td>
                            <td><span class="badge badge-info">${escapeHtml(p.blood_group)}</span></td>
                            <td>${formatDate(p.registration_date)}</td>
                        </tr>
                    `).join('');
                }
            }

            if (upcomingBody) {
                if (!overview.upcomingAppointments.length) {
                    upcomingBody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:1.5rem;">No upcoming appointments scheduled.</td></tr>`;
                } else {
                    upcomingBody.innerHTML = overview.upcomingAppointments.map((a) => `
                        <tr>
                            <td><span class="code-pill">${escapeHtml(a.appointment_code)}</span></td>
                            <td>
                                <div style="font-weight:600;">${escapeHtml(a.patient ? a.patient.full_name : 'Unknown Patient')}</div>
                                <div style="font-size:0.76rem;color:var(--text-muted);">${escapeHtml(a.reason)}</div>
                            </td>
                            <td>
                                <div style="font-weight:500;">${escapeHtml(a.doctor ? a.doctor.full_name : 'Assigned Doctor')}</div>
                                <div style="font-size:0.76rem;color:var(--text-muted);">${formatDate(a.appointment_date)} • ${formatTime(a.appointment_time)}</div>
                            </td>
                            <td>${getStatusBadge(a.status)}</td>
                        </tr>
                    `).join('');
                }
            }

            renderIcons();
        } catch (err) {
            console.error('Dashboard load error:', err);
            toast('Dashboard Error', err.message, 'error');
            if (kpiContainer) {
                kpiContainer.innerHTML = `<div class="alert-banner alert-error" style="grid-column:1/-1;">${escapeHtml(err.message)}</div>`;
            }
        }
    }

    async function initDashboardPage() {
        const user = await initShell({
            activePage: 'dashboard',
            title: 'Hospital Operations Dashboard',
            subtitle: 'Real-time overview of patients, doctors, appointments and billing'
        });
        if (!user) return;
        await loadDashboard();
    }

    window.HMS.ui = {
        escapeHtml,
        formatCurrency,
        formatDate,
        formatTime,
        getStatusBadge,
        renderIcons,
        toast,
        confirm,
        openModal,
        closeModal,
        renderLoading,
        renderEmpty,
        renderError,
        renderAccessDenied,
        initShell,
        initDashboardPage
    };
})();
