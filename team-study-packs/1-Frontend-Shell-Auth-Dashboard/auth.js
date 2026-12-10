/**
 * ============================================================================
 * Hospital Management System - Authentication & Role-Based Access Control
 * ============================================================================
 * Supports:
 * 1. Live Supabase Auth (Email + Password, Session Management, Logout)
 * 2. Local Demo Mode Role Switching (Admin, Doctor, Receptionist)
 *
 * Role permissions mirror PostgreSQL Row Level Security policies in
 * database/rls-policies.sql so the UI stays consistent with backend enforcement.
 * ============================================================================
 */
window.HMS = window.HMS || {};

(function () {
    let currentUser = null;

    const DEMO_PROFILES = {
        admin: {
            id: 'demo-admin-001',
            full_name: 'Insha Ahmed',
            email: 'admin@revahealth.demo',
            role: 'admin',
            doctor_id: null
        },
        doctor: {
            id: 'demo-doctor-101',
            full_name: 'Dr. Aarav Sharma',
            email: 'aarav.sharma@revahealth.demo',
            role: 'doctor',
            doctor_id: 'doc-101'
        },
        receptionist: {
            id: 'demo-reception-001',
            full_name: 'Anjali Verma',
            email: 'frontdesk@revahealth.demo',
            role: 'receptionist',
            doctor_id: null
        }
    };

    function getBasePath() {
        return window.location.pathname.replace(/\\/g, '/').includes('/pages/') ? '../' : '';
    }

    function getCurrentUser() {
        if (currentUser) return currentUser;
        try {
            const raw = localStorage.getItem(window.HMS.DEMO_SESSION_KEY);
            if (raw) {
                currentUser = JSON.parse(raw);
                return currentUser;
            }
        } catch (err) {
            console.warn('Invalid demo session in localStorage.', err);
        }
        return null;
    }

    async function fetchSupabaseProfile(authUser) {
        const client = window.HMS.getClient();
        if (!client || !authUser) return null;

        try {
            const { data, error } = await client
                .from('profiles')
                .select('*')
                .eq('id', authUser.id)
                .single();

            if (!error && data) {
                return data;
            }
        } catch (err) {
            console.warn('Profile lookup fallback to auth metadata:', err);
        }

        const meta = authUser.user_metadata || {};
        const fallbackProfile = {
            id: authUser.id,
            full_name: meta.full_name || (authUser.email ? authUser.email.split('@')[0] : 'Hospital Staff'),
            email: authUser.email,
            role: meta.role || 'receptionist',
            doctor_id: meta.doctor_id || null
        };

        // Self-heal: if user existed in auth.users before schema.sql ran, create their profiles row
        try {
            const { data: created } = await client
                .from('profiles')
                .insert([{
                    id: fallbackProfile.id,
                    full_name: fallbackProfile.full_name,
                    email: fallbackProfile.email,
                    role: fallbackProfile.role
                }])
                .select()
                .single();
            if (created) return created;
        } catch (insertErr) {
            console.warn('Could not auto-create missing profile row:', insertErr);
        }

        return fallbackProfile;
    }

    async function initSession() {
        // 1. Check explicit local Demo Mode session first
        try {
            const rawDemo = localStorage.getItem(window.HMS.DEMO_SESSION_KEY);
            if (rawDemo) {
                currentUser = JSON.parse(rawDemo);
                return currentUser;
            }
        } catch (err) {
            localStorage.removeItem(window.HMS.DEMO_SESSION_KEY);
        }

        // 2. Check live Supabase Auth session
        const client = window.HMS.getClient();
        if (!client) {
            currentUser = null;
            return null;
        }

        const { data, error } = await client.auth.getSession();
        if (error || !data || !data.session || !data.session.user) {
            currentUser = null;
            return null;
        }

        currentUser = await fetchSupabaseProfile(data.session.user);
        return currentUser;
    }

    async function requireAuth() {
        const user = await initSession();
        if (!user) {
            window.location.href = `${getBasePath()}login.html`;
            return null;
        }
        return user;
    }

    async function loginWithEmail(email, password) {
        const client = window.HMS.getClient();
        if (!client) {
            throw new Error('Supabase is not configured. Please use Demo Mode or configure js/config.js.');
        }

        // Exit demo mode when authenticating via live Supabase
        localStorage.removeItem(window.HMS.DEMO_SESSION_KEY);
        currentUser = null;

        const { data, error } = await client.auth.signInWithPassword({
            email: email.trim(),
            password
        });

        if (error) {
            throw new Error(error.message || 'Invalid email or password.');
        }

        currentUser = await fetchSupabaseProfile(data.user);
        return currentUser;
    }

    async function signUpStaff({ full_name, email, password, role }) {
        const client = window.HMS.getClient();
        if (!client) {
            throw new Error('Supabase is not configured.');
        }

        localStorage.removeItem(window.HMS.DEMO_SESSION_KEY);
        currentUser = null;

        const { data, error } = await client.auth.signUp({
            email: email.trim(),
            password,
            options: {
                data: {
                    full_name: full_name.trim(),
                    role: role || 'receptionist'
                }
            }
        });

        if (error) {
            throw new Error(error.message || 'Could not create staff account.');
        }

        if (data.session && data.user) {
            currentUser = await fetchSupabaseProfile(data.user);
        }

        return {
            user: data.user,
            sessionCreated: Boolean(data.session),
            profile: currentUser
        };
    }

    function loginAsDemo(role = 'admin') {
        const profile = DEMO_PROFILES[role] || DEMO_PROFILES.admin;
        currentUser = { ...profile };
        localStorage.setItem(window.HMS.DEMO_SESSION_KEY, JSON.stringify(currentUser));
        return currentUser;
    }

    async function logout() {
        const wasDemo = Boolean(localStorage.getItem(window.HMS.DEMO_SESSION_KEY));
        localStorage.removeItem(window.HMS.DEMO_SESSION_KEY);
        currentUser = null;

        const client = window.HMS.getClient();
        if (client && !wasDemo) {
            try {
                await client.auth.signOut();
            } catch (err) {
                console.warn('Supabase signOut warning:', err);
            }
        }

        window.location.href = `${getBasePath()}login.html`;
    }

    function can(permission) {
        const user = getCurrentUser();
        const role = user ? user.role : 'receptionist';

        const matrix = {
            manageDoctors: ['admin'],
            createEditPatients: ['admin', 'receptionist'],
            deletePatients: ['admin'],
            createEditAppointments: ['admin', 'receptionist'],
            updateAppointmentStatus: ['admin', 'receptionist', 'doctor'],
            deleteAppointments: ['admin'],
            viewBilling: ['admin', 'receptionist'],
            createEditBilling: ['admin', 'receptionist'],
            deleteBilling: ['admin'],
            viewMedicalRecords: ['admin', 'doctor'],
            createEditMedicalRecords: ['admin', 'doctor'],
            deleteMedicalRecords: ['admin']
        };

        const allowed = matrix[permission] || [];
        return allowed.includes(role);
    }

    window.HMS.auth = {
        getBasePath,
        getCurrentUser,
        initSession,
        requireAuth,
        loginWithEmail,
        signUpStaff,
        loginAsDemo,
        logout,
        can
    };
})();
