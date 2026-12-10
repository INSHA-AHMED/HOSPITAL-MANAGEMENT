/**
 * ============================================================================
 * Hospital Management System - Data Layer (Supabase + Local Demo Mode)
 * ============================================================================
 * Abstracts database CRUD operations cleanly.
 * - Live Mode: Queries Supabase PostgreSQL with Row Level Security active.
 * - Demo Mode: Uses browser localStorage with realistic sample records and
 *   clearly signals demo mode status so local saves are never misrepresented
 *   as cloud database persistence.
 * ============================================================================
 */
window.HMS = window.HMS || {};

(function () {
    const DEMO_DB_KEY = 'hms_demo_db_v1';
    const DEMO_SESSION_KEY = 'hms_demo_session_v1';
    let supabaseClient = null;

    function getClient() {
        if (!window.HMS.isSupabaseConfigured()) return null;
        if (!supabaseClient && window.supabase && typeof window.supabase.createClient === 'function') {
            supabaseClient = window.supabase.createClient(
                window.HMS.CONFIG.SUPABASE_URL,
                window.HMS.CONFIG.SUPABASE_ANON_KEY
            );
        }
        return supabaseClient;
    }

    function isDemoMode() {
        if (!window.HMS.isSupabaseConfigured()) return true;
        const demoSession = localStorage.getItem(DEMO_SESSION_KEY);
        return Boolean(demoSession);
    }

    function readDemoStore() {
        try {
            const raw = localStorage.getItem(DEMO_DB_KEY);
            if (raw) {
                return JSON.parse(raw);
            }
        } catch (err) {
            console.warn('Could not parse demo store, resetting.', err);
        }
        const fresh = window.HMS.demoData.createInitialDemoDatabase();
        writeDemoStore(fresh);
        return fresh;
    }

    function writeDemoStore(store) {
        localStorage.setItem(DEMO_DB_KEY, JSON.stringify(store));
    }

    function resetDemoStore() {
        const fresh = window.HMS.demoData.createInitialDemoDatabase();
        writeDemoStore(fresh);
        return fresh;
    }

    function nextDemoId(store, key, prefix) {
        store.counters[key] = (store.counters[key] || 1000) + 1;
        return {
            id: `${key.slice(0, 3)}-${store.counters[key]}-${Date.now().toString(36)}`,
            code: `${prefix}-${store.counters[key]}`
        };
    }

    function computeAgeFromDob(dobStr) {
        if (!dobStr) return 0;
        const dob = new Date(dobStr);
        if (Number.isNaN(dob.getTime())) return 0;
        const today = new Date();
        let age = today.getFullYear() - dob.getFullYear();
        const m = today.getMonth() - dob.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
            age--;
        }
        return Math.max(0, age);
    }

    function normalizeTime(timeStr) {
        if (!timeStr) return '';
        return String(timeStr).slice(0, 5); // HH:MM
    }

    function handleSupabaseError(error, fallbackMessage) {
        if (!error) return new Error(fallbackMessage);
        if (error.code === '23505') {
            if (error.message && error.message.includes('idx_appointments_no_double_booking')) {
                return new Error('This doctor already has an active appointment at the selected date and time.');
            }
            return new Error('A duplicate record already exists with these unique details.');
        }
        if (error.code === '23503') {
            return new Error('Cannot complete action because this record is referenced by existing appointments or medical records.');
        }
        if (error.code === '42501') {
            return new Error(`Permission denied by database policy (${error.message || '42501'}).`);
        }
        if (error.code === 'PGRST205' || error.code === '42P01' || (error.message && error.message.includes('Could not find the table'))) {
            return new Error('Database tables are not initialized yet in Supabase. Please run database/setup-all.sql in your Supabase SQL Editor.');
        }
        return new Error(error.message || fallbackMessage);
    }

    // ========================================================================
    // PATIENTS REPOSITORY
    // ========================================================================
    const patients = {
        async list() {
            if (isDemoMode()) {
                const store = readDemoStore();
                return [...store.patients].sort((a, b) => b.registration_date.localeCompare(a.registration_date));
            }
            const { data, error } = await getClient()
                .from('patients')
                .select('*')
                .order('registration_date', { ascending: false });
            if (error) throw handleSupabaseError(error, 'Failed to load patients.');
            return data || [];
        },

        async getById(id) {
            if (isDemoMode()) {
                const store = readDemoStore();
                return store.patients.find((p) => p.id === id) || null;
            }
            const { data, error } = await getClient()
                .from('patients')
                .select('*')
                .eq('id', id)
                .single();
            if (error) throw handleSupabaseError(error, 'Failed to load patient details.');
            return data;
        },

        async create(payload) {
            const age = payload.age !== undefined && payload.age !== ''
                ? Number(payload.age)
                : computeAgeFromDob(payload.date_of_birth);

            const record = {
                full_name: payload.full_name.trim(),
                date_of_birth: payload.date_of_birth,
                age,
                gender: payload.gender,
                phone: payload.phone.trim(),
                email: (payload.email || '').trim() || null,
                address: payload.address.trim(),
                blood_group: payload.blood_group,
                medical_history: (payload.medical_history || '').trim() || 'No known allergies or chronic conditions recorded.',
                registration_date: payload.registration_date || window.HMS.demoData.offsetDate(0)
            };

            if (isDemoMode()) {
                const store = readDemoStore();
                const ids = nextDemoId(store, 'patient', 'PAT');
                const created = { id: ids.id, patient_code: ids.code, ...record };
                store.patients.unshift(created);
                writeDemoStore(store);
                return created;
            }

            const { data, error } = await getClient()
                .from('patients')
                .insert([record])
                .select()
                .single();
            if (error) throw handleSupabaseError(error, 'Failed to register patient.');
            return data;
        },

        async update(id, payload) {
            const age = payload.age !== undefined && payload.age !== ''
                ? Number(payload.age)
                : computeAgeFromDob(payload.date_of_birth);

            const updates = {
                full_name: payload.full_name.trim(),
                date_of_birth: payload.date_of_birth,
                age,
                gender: payload.gender,
                phone: payload.phone.trim(),
                email: (payload.email || '').trim() || null,
                address: payload.address.trim(),
                blood_group: payload.blood_group,
                medical_history: (payload.medical_history || '').trim() || 'No known allergies or chronic conditions recorded.'
            };

            if (isDemoMode()) {
                const store = readDemoStore();
                const idx = store.patients.findIndex((p) => p.id === id);
                if (idx === -1) throw new Error('Patient record not found.');
                store.patients[idx] = { ...store.patients[idx], ...updates };
                writeDemoStore(store);
                return store.patients[idx];
            }

            const { data, error } = await getClient()
                .from('patients')
                .update(updates)
                .eq('id', id)
                .select()
                .single();
            if (error) throw handleSupabaseError(error, 'Failed to update patient.');
            return data;
        },

        async remove(id) {
            if (isDemoMode()) {
                const store = readDemoStore();
                store.patients = store.patients.filter((p) => p.id !== id);
                store.appointments = store.appointments.filter((a) => a.patient_id !== id);
                store.bills = store.bills.filter((b) => b.patient_id !== id);
                store.medical_records = store.medical_records.filter((r) => r.patient_id !== id);
                writeDemoStore(store);
                return true;
            }
            const { error } = await getClient().from('patients').delete().eq('id', id);
            if (error) throw handleSupabaseError(error, 'Failed to delete patient.');
            return true;
        }
    };

    // ========================================================================
    // DOCTORS REPOSITORY
    // ========================================================================
    const doctors = {
        async list() {
            if (isDemoMode()) {
                const store = readDemoStore();
                return [...store.doctors];
            }
            const { data, error } = await getClient()
                .from('doctors')
                .select('*')
                .order('doctor_code', { ascending: true });
            if (error) throw handleSupabaseError(error, 'Failed to load doctors.');
            return data || [];
        },

        async create(payload) {
            const record = {
                full_name: payload.full_name.trim(),
                specialization: payload.specialization.trim(),
                department: payload.department.trim(),
                phone: payload.phone.trim(),
                email: payload.email.trim(),
                availability: payload.availability,
                consultation_fee: Number(payload.consultation_fee)
            };

            if (isDemoMode()) {
                const store = readDemoStore();
                if (store.doctors.some((d) => d.email.toLowerCase() === record.email.toLowerCase())) {
                    throw new Error('A doctor with this email already exists.');
                }
                const ids = nextDemoId(store, 'doctor', 'DOC');
                const created = { id: ids.id, doctor_code: ids.code, ...record };
                store.doctors.push(created);
                writeDemoStore(store);
                return created;
            }

            const { data, error } = await getClient()
                .from('doctors')
                .insert([record])
                .select()
                .single();
            if (error) throw handleSupabaseError(error, 'Failed to add doctor.');
            return data;
        },

        async update(id, payload) {
            const updates = {
                full_name: payload.full_name.trim(),
                specialization: payload.specialization.trim(),
                department: payload.department.trim(),
                phone: payload.phone.trim(),
                email: payload.email.trim(),
                availability: payload.availability,
                consultation_fee: Number(payload.consultation_fee)
            };

            if (isDemoMode()) {
                const store = readDemoStore();
                const idx = store.doctors.findIndex((d) => d.id === id);
                if (idx === -1) throw new Error('Doctor record not found.');
                store.doctors[idx] = { ...store.doctors[idx], ...updates };
                writeDemoStore(store);
                return store.doctors[idx];
            }

            const { data, error } = await getClient()
                .from('doctors')
                .update(updates)
                .eq('id', id)
                .select()
                .single();
            if (error) throw handleSupabaseError(error, 'Failed to update doctor.');
            return data;
        },

        async remove(id) {
            if (isDemoMode()) {
                const store = readDemoStore();
                const hasRefs = store.appointments.some((a) => a.doctor_id === id && a.status !== 'Cancelled') ||
                    store.medical_records.some((r) => r.doctor_id === id);
                if (hasRefs) {
                    throw new Error('Cannot remove doctor because active appointments or medical records reference them.');
                }
                store.doctors = store.doctors.filter((d) => d.id !== id);
                writeDemoStore(store);
                return true;
            }
            const { error } = await getClient().from('doctors').delete().eq('id', id);
            if (error) throw handleSupabaseError(error, 'Failed to remove doctor.');
            return true;
        }
    };

    // ========================================================================
    // APPOINTMENTS REPOSITORY (with Double-Booking Prevention)
    // ========================================================================
    function hydrateDemoAppointment(store, apt) {
        const patient = store.patients.find((p) => p.id === apt.patient_id) || null;
        const doctor = store.doctors.find((d) => d.id === apt.doctor_id) || null;
        return {
            ...apt,
            patient: patient ? { id: patient.id, patient_code: patient.patient_code, full_name: patient.full_name, phone: patient.phone } : null,
            doctor: doctor ? { id: doctor.id, doctor_code: doctor.doctor_code, full_name: doctor.full_name, specialization: doctor.specialization, department: doctor.department } : null
        };
    }

    const appointments = {
        async list() {
            if (isDemoMode()) {
                const store = readDemoStore();
                const session = window.HMS.auth.getCurrentUser();
                let list = store.appointments.map((a) => hydrateDemoAppointment(store, a));
                if (session && session.role === 'doctor' && session.doctor_id) {
                    list = list.filter((a) => a.doctor_id === session.doctor_id);
                }
                return list.sort((a, b) => {
                    const da = `${a.appointment_date} ${normalizeTime(a.appointment_time)}`;
                    const db = `${b.appointment_date} ${normalizeTime(b.appointment_time)}`;
                    return db.localeCompare(da);
                });
            }

            const { data, error } = await getClient()
                .from('appointments')
                .select('*, patient:patients(id, patient_code, full_name, phone), doctor:doctors(id, doctor_code, full_name, specialization, department)')
                .order('appointment_date', { ascending: false })
                .order('appointment_time', { ascending: true });
            if (error) throw handleSupabaseError(error, 'Failed to load appointments.');
            return data || [];
        },

        async checkDoubleBooking(doctorId, date, time, excludeId = null) {
            const targetTime = normalizeTime(time);
            if (isDemoMode()) {
                const store = readDemoStore();
                return store.appointments.some((a) =>
                    a.id !== excludeId &&
                    a.doctor_id === doctorId &&
                    a.appointment_date === date &&
                    normalizeTime(a.appointment_time) === targetTime &&
                    a.status !== 'Cancelled'
                );
            }

            let query = getClient()
                .from('appointments')
                .select('id')
                .eq('doctor_id', doctorId)
                .eq('appointment_date', date)
                .eq('appointment_time', `${targetTime}:00`)
                .neq('status', 'Cancelled');

            if (excludeId) {
                query = query.neq('id', excludeId);
            }

            const { data, error } = await query;
            if (error) throw handleSupabaseError(error, 'Could not verify doctor availability.');
            return (data || []).length > 0;
        },

        async create(payload) {
            const timeNorm = normalizeTime(payload.appointment_time);
            const conflict = await this.checkDoubleBooking(payload.doctor_id, payload.appointment_date, timeNorm);
            if (conflict) {
                throw new Error('Double-booking prevented: This doctor already has an active appointment at that date and time.');
            }

            const record = {
                patient_id: payload.patient_id,
                doctor_id: payload.doctor_id,
                appointment_date: payload.appointment_date,
                appointment_time: timeNorm,
                reason: payload.reason.trim(),
                status: payload.status || 'Scheduled',
                notes: (payload.notes || '').trim()
            };

            if (isDemoMode()) {
                const store = readDemoStore();
                const ids = nextDemoId(store, 'appointment', 'APT');
                const created = { id: ids.id, appointment_code: ids.code, ...record };
                store.appointments.unshift(created);
                writeDemoStore(store);
                return hydrateDemoAppointment(store, created);
            }

            const { data, error } = await getClient()
                .from('appointments')
                .insert([{ ...record, appointment_time: `${timeNorm}:00` }])
                .select('*, patient:patients(id, patient_code, full_name, phone), doctor:doctors(id, doctor_code, full_name, specialization, department)')
                .single();
            if (error) throw handleSupabaseError(error, 'Failed to book appointment.');
            return data;
        },

        async update(id, payload) {
            const updates = { ...payload };
            if (updates.appointment_time) {
                updates.appointment_time = normalizeTime(updates.appointment_time);
            }

            if (updates.doctor_id && updates.appointment_date && updates.appointment_time && updates.status !== 'Cancelled') {
                const conflict = await this.checkDoubleBooking(
                    updates.doctor_id,
                    updates.appointment_date,
                    updates.appointment_time,
                    id
                );
                if (conflict) {
                    throw new Error('Double-booking prevented: This doctor already has an active appointment at the new date and time.');
                }
            }

            if (isDemoMode()) {
                const store = readDemoStore();
                const idx = store.appointments.findIndex((a) => a.id === id);
                if (idx === -1) throw new Error('Appointment not found.');
                store.appointments[idx] = { ...store.appointments[idx], ...updates };
                writeDemoStore(store);
                return hydrateDemoAppointment(store, store.appointments[idx]);
            }

            if (updates.appointment_time && updates.appointment_time.length === 5) {
                updates.appointment_time = `${updates.appointment_time}:00`;
            }

            const { data, error } = await getClient()
                .from('appointments')
                .update(updates)
                .eq('id', id)
                .select('*, patient:patients(id, patient_code, full_name, phone), doctor:doctors(id, doctor_code, full_name, specialization, department)')
                .single();
            if (error) throw handleSupabaseError(error, 'Failed to update appointment.');
            return data;
        },

        async remove(id) {
            if (isDemoMode()) {
                const store = readDemoStore();
                store.appointments = store.appointments.filter((a) => a.id !== id);
                writeDemoStore(store);
                return true;
            }
            const { error } = await getClient().from('appointments').delete().eq('id', id);
            if (error) throw handleSupabaseError(error, 'Failed to delete appointment.');
            return true;
        }
    };

    // ========================================================================
    // BILLING REPOSITORY
    // ========================================================================
    function hydrateDemoBill(store, bill) {
        const patient = store.patients.find((p) => p.id === bill.patient_id) || null;
        return {
            ...bill,
            patient: patient ? { id: patient.id, patient_code: patient.patient_code, full_name: patient.full_name, phone: patient.phone, address: patient.address } : null
        };
    }

    const bills = {
        async list() {
            if (isDemoMode()) {
                const store = readDemoStore();
                return store.bills
                    .map((b) => hydrateDemoBill(store, b))
                    .sort((a, b) => b.bill_date.localeCompare(a.bill_date));
            }

            const { data, error } = await getClient()
                .from('bills')
                .select('*, patient:patients(id, patient_code, full_name, phone, address), bill_items(*)')
                .order('bill_date', { ascending: false });
            if (error) throw handleSupabaseError(error, 'Failed to load billing records.');
            return data || [];
        },

        async create(billPayload, items) {
            const subtotal = items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unit_price), 0);
            const taxPercent = Number(billPayload.tax_percent ?? window.HMS.CONFIG.TAX_PERCENT);
            const taxAmount = Number(((subtotal * taxPercent) / 100).toFixed(2));
            const discountAmount = Math.max(0, Number(billPayload.discount_amount || 0));
            const totalAmount = Math.max(0, Number((subtotal + taxAmount - discountAmount).toFixed(2)));
            const paidAmount = Math.min(totalAmount, Math.max(0, Number(billPayload.paid_amount || 0)));

            let paymentStatus = billPayload.payment_status || 'Unpaid';
            if (paidAmount >= totalAmount && totalAmount > 0) paymentStatus = 'Paid';
            else if (paidAmount > 0 && paidAmount < totalAmount) paymentStatus = 'Partially Paid';

            const billRecord = {
                patient_id: billPayload.patient_id,
                appointment_id: billPayload.appointment_id || null,
                bill_date: billPayload.bill_date || window.HMS.demoData.offsetDate(0),
                subtotal,
                tax_percent: taxPercent,
                tax_amount: taxAmount,
                discount_amount: discountAmount,
                total_amount: totalAmount,
                paid_amount: paidAmount,
                payment_status: paymentStatus,
                payment_mode: billPayload.payment_mode || 'Simulated - Counter',
                notes: (billPayload.notes || '').trim()
            };

            const normalizedItems = items.map((item) => ({
                service_name: item.service_name.trim(),
                category: item.category,
                quantity: Number(item.quantity),
                unit_price: Number(item.unit_price),
                line_total: Number((Number(item.quantity) * Number(item.unit_price)).toFixed(2))
            }));

            if (isDemoMode()) {
                const store = readDemoStore();
                const ids = nextDemoId(store, 'bill', 'INV');
                const created = {
                    id: ids.id,
                    bill_code: ids.code,
                    ...billRecord,
                    bill_items: normalizedItems.map((it, i) => ({ id: `bi-${Date.now()}-${i}`, ...it }))
                };
                store.bills.unshift(created);
                writeDemoStore(store);
                return hydrateDemoBill(store, created);
            }

            const client = getClient();
            const { data: createdBill, error: billErr } = await client
                .from('bills')
                .insert([billRecord])
                .select()
                .single();
            if (billErr) throw handleSupabaseError(billErr, 'Failed to generate bill.');

            const itemsWithBillId = normalizedItems.map((it) => ({ ...it, bill_id: createdBill.id }));
            const { error: itemsErr } = await client.from('bill_items').insert(itemsWithBillId);
            if (itemsErr) throw handleSupabaseError(itemsErr, 'Bill header created, but failed to save line items.');

            const { data: fullBill, error: fetchErr } = await client
                .from('bills')
                .select('*, patient:patients(id, patient_code, full_name, phone, address), bill_items(*)')
                .eq('id', createdBill.id)
                .single();
            if (fetchErr) throw handleSupabaseError(fetchErr, 'Failed to fetch created bill.');
            return fullBill;
        },

        async updatePayment(id, { payment_status, paid_amount, payment_mode }) {
            const updates = { payment_status, paid_amount: Number(paid_amount), payment_mode };

            if (isDemoMode()) {
                const store = readDemoStore();
                const idx = store.bills.findIndex((b) => b.id === id);
                if (idx === -1) throw new Error('Bill not found.');
                store.bills[idx] = { ...store.bills[idx], ...updates };
                writeDemoStore(store);
                return hydrateDemoBill(store, store.bills[idx]);
            }

            const { data, error } = await getClient()
                .from('bills')
                .update(updates)
                .eq('id', id)
                .select('*, patient:patients(id, patient_code, full_name, phone, address), bill_items(*)')
                .single();
            if (error) throw handleSupabaseError(error, 'Failed to update simulated payment status.');
            return data;
        },

        async remove(id) {
            if (isDemoMode()) {
                const store = readDemoStore();
                store.bills = store.bills.filter((b) => b.id !== id);
                writeDemoStore(store);
                return true;
            }
            const { error } = await getClient().from('bills').delete().eq('id', id);
            if (error) throw handleSupabaseError(error, 'Failed to delete bill.');
            return true;
        }
    };

    // ========================================================================
    // MEDICAL RECORDS REPOSITORY
    // ========================================================================
    function hydrateDemoRecord(store, rec) {
        const patient = store.patients.find((p) => p.id === rec.patient_id) || null;
        const doctor = store.doctors.find((d) => d.id === rec.doctor_id) || null;
        return {
            ...rec,
            patient: patient ? { id: patient.id, patient_code: patient.patient_code, full_name: patient.full_name, blood_group: patient.blood_group, age: patient.age, gender: patient.gender } : null,
            doctor: doctor ? { id: doctor.id, doctor_code: doctor.doctor_code, full_name: doctor.full_name, specialization: doctor.specialization } : null
        };
    }

    const medicalRecords = {
        async list() {
            if (isDemoMode()) {
                const store = readDemoStore();
                return store.medical_records
                    .map((r) => hydrateDemoRecord(store, r))
                    .sort((a, b) => b.visit_date.localeCompare(a.visit_date));
            }
            const { data, error } = await getClient()
                .from('medical_records')
                .select('*, patient:patients(id, patient_code, full_name, blood_group, age, gender), doctor:doctors(id, doctor_code, full_name, specialization)')
                .order('visit_date', { ascending: false });
            if (error) throw handleSupabaseError(error, 'Failed to load medical records.');
            return data || [];
        },

        async create(payload) {
            const record = {
                patient_id: payload.patient_id,
                doctor_id: payload.doctor_id,
                visit_date: payload.visit_date || window.HMS.demoData.offsetDate(0),
                diagnosis: payload.diagnosis.trim(),
                prescription: payload.prescription.trim(),
                observations: payload.observations.trim(),
                vitals: (payload.vitals || '').trim(),
                follow_up_date: payload.follow_up_date || null
            };

            if (isDemoMode()) {
                const store = readDemoStore();
                const ids = nextDemoId(store, 'record', 'REC');
                const created = { id: ids.id, record_code: ids.code, ...record };
                store.medical_records.unshift(created);
                writeDemoStore(store);
                return hydrateDemoRecord(store, created);
            }

            const { data, error } = await getClient()
                .from('medical_records')
                .insert([record])
                .select('*, patient:patients(id, patient_code, full_name, blood_group, age, gender), doctor:doctors(id, doctor_code, full_name, specialization)')
                .single();
            if (error) throw handleSupabaseError(error, 'Failed to create medical record.');
            return data;
        },

        async update(id, payload) {
            const updates = {
                patient_id: payload.patient_id,
                doctor_id: payload.doctor_id,
                visit_date: payload.visit_date,
                diagnosis: payload.diagnosis.trim(),
                prescription: payload.prescription.trim(),
                observations: payload.observations.trim(),
                vitals: (payload.vitals || '').trim(),
                follow_up_date: payload.follow_up_date || null
            };

            if (isDemoMode()) {
                const store = readDemoStore();
                const idx = store.medical_records.findIndex((r) => r.id === id);
                if (idx === -1) throw new Error('Medical record not found.');
                store.medical_records[idx] = { ...store.medical_records[idx], ...updates };
                writeDemoStore(store);
                return hydrateDemoRecord(store, store.medical_records[idx]);
            }

            const { data, error } = await getClient()
                .from('medical_records')
                .update(updates)
                .eq('id', id)
                .select('*, patient:patients(id, patient_code, full_name, blood_group, age, gender), doctor:doctors(id, doctor_code, full_name, specialization)')
                .single();
            if (error) throw handleSupabaseError(error, 'Failed to update medical record.');
            return data;
        },

        async remove(id) {
            if (isDemoMode()) {
                const store = readDemoStore();
                store.medical_records = store.medical_records.filter((r) => r.id !== id);
                writeDemoStore(store);
                return true;
            }
            const { error } = await getClient().from('medical_records').delete().eq('id', id);
            if (error) throw handleSupabaseError(error, 'Failed to delete medical record.');
            return true;
        }
    };

    // ========================================================================
    // DASHBOARD AGGREGATION (Calculated purely from active DB records)
    // ========================================================================
    const dashboard = {
        async getOverview() {
            const today = window.HMS.demoData.offsetDate(0);
            const session = window.HMS.auth.getCurrentUser();
            const canViewBilling = !session || session.role === 'admin' || session.role === 'receptionist';

            const [patientList, doctorList, appointmentList, billList] = await Promise.all([
                patients.list(),
                doctors.list(),
                appointments.list(),
                canViewBilling ? bills.list().catch(() => []) : Promise.resolve([])
            ]);

            const todaysAppointments = appointmentList.filter((a) => a.appointment_date === today && a.status !== 'Cancelled');
            const pendingAppointments = appointmentList.filter((a) => a.status === 'Pending');
            const totalRevenue = billList.reduce((sum, b) => sum + Number(b.paid_amount || 0), 0);
            const billedTotal = billList.reduce((sum, b) => sum + Number(b.total_amount || 0), 0);

            const statusCounts = {
                Scheduled: appointmentList.filter((a) => a.status === 'Scheduled').length,
                Pending: appointmentList.filter((a) => a.status === 'Pending').length,
                Completed: appointmentList.filter((a) => a.status === 'Completed').length,
                Cancelled: appointmentList.filter((a) => a.status === 'Cancelled').length
            };

            // Group revenue over the last 7 days dynamically from bills
            const revenueSeries = [];
            for (let offset = -6; offset <= 0; offset++) {
                const dStr = window.HMS.demoData.offsetDate(offset);
                const dayTotal = billList
                    .filter((b) => b.bill_date === dStr)
                    .reduce((sum, b) => sum + Number(b.total_amount || 0), 0);
                const dayPaid = billList
                    .filter((b) => b.bill_date === dStr)
                    .reduce((sum, b) => sum + Number(b.paid_amount || 0), 0);
                revenueSeries.push({
                    date: dStr,
                    label: new Date(dStr + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
                    billed: dayTotal,
                    collected: dayPaid
                });
            }

            const upcomingAppointments = [...appointmentList]
                .filter((a) => a.appointment_date >= today && a.status !== 'Cancelled')
                .sort((a, b) => `${a.appointment_date} ${a.appointment_time}`.localeCompare(`${b.appointment_date} ${b.appointment_time}`))
                .slice(0, 6);

            return {
                totalPatients: patientList.length,
                totalDoctors: doctorList.length,
                todaysAppointmentsCount: todaysAppointments.length,
                pendingAppointmentsCount: pendingAppointments.length,
                totalRevenue,
                billedTotal,
                statusCounts,
                revenueSeries,
                recentPatients: patientList.slice(0, 5),
                upcomingAppointments,
                canViewBilling
            };
        }
    };

    window.HMS.getClient = getClient;
    window.HMS.isDemoMode = isDemoMode;
    window.HMS.resetDemoStore = resetDemoStore;
    window.HMS.DEMO_SESSION_KEY = DEMO_SESSION_KEY;
    window.HMS.db = {
        patients,
        doctors,
        appointments,
        bills,
        medicalRecords,
        dashboard,
        computeAgeFromDob
    };
})();
