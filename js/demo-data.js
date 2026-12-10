/**
 * ============================================================================
 * Hospital Management System - Fictional Demo Dataset
 * Used ONLY when running in Local Demo Mode (localStorage).
 * All records are 100% fictional for academic evaluation and demonstration.
 * ============================================================================
 */
window.HMS = window.HMS || {};

(function () {
    function offsetDate(daysOffset) {
        const d = new Date();
        d.setDate(d.getDate() + daysOffset);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    function createInitialDemoDatabase() {
        const today = offsetDate(0);

        const doctors = [
            {
                id: 'doc-101',
                doctor_code: 'DOC-101',
                full_name: 'Dr. Aarav Sharma',
                specialization: 'Cardiology',
                department: 'Heart & Vascular',
                phone: '+91 98450 11001',
                email: 'aarav.sharma@revahealth.demo',
                availability: 'Available',
                consultation_fee: 900
            },
            {
                id: 'doc-102',
                doctor_code: 'DOC-102',
                full_name: 'Dr. Priya Nair',
                specialization: 'Pediatrics',
                department: 'Child Care',
                phone: '+91 98450 11002',
                email: 'priya.nair@revahealth.demo',
                availability: 'Available',
                consultation_fee: 650
            },
            {
                id: 'doc-103',
                doctor_code: 'DOC-103',
                full_name: 'Dr. Rohan Kulkarni',
                specialization: 'Orthopedics',
                department: 'Bone & Joint',
                phone: '+91 98450 11003',
                email: 'rohan.kulkarni@revahealth.demo',
                availability: 'In Consultation',
                consultation_fee: 800
            },
            {
                id: 'doc-104',
                doctor_code: 'DOC-104',
                full_name: 'Dr. Meera Iyer',
                specialization: 'Neurology',
                department: 'Neurosciences',
                phone: '+91 98450 11004',
                email: 'meera.iyer@revahealth.demo',
                availability: 'Available',
                consultation_fee: 1100
            },
            {
                id: 'doc-105',
                doctor_code: 'DOC-105',
                full_name: 'Dr. Vikram Menon',
                specialization: 'General Medicine',
                department: 'Outpatient Care',
                phone: '+91 98450 11005',
                email: 'vikram.menon@revahealth.demo',
                availability: 'Available',
                consultation_fee: 500
            },
            {
                id: 'doc-106',
                doctor_code: 'DOC-106',
                full_name: 'Dr. Ananya Deshmukh',
                specialization: 'Dermatology',
                department: 'Skin & Aesthetics',
                phone: '+91 98450 11006',
                email: 'ananya.deshmukh@revahealth.demo',
                availability: 'On Leave',
                consultation_fee: 700
            }
        ];

        const patients = [
            {
                id: 'pat-1001',
                patient_code: 'PAT-1001',
                full_name: 'Siddharth Verma',
                date_of_birth: '1991-04-14',
                age: 35,
                gender: 'Male',
                phone: '+91 99001 22001',
                email: 'siddharth.v@example.demo',
                address: '42 Yelahanka New Town, Bengaluru',
                blood_group: 'O+',
                medical_history: 'Mild seasonal rhinitis; no known drug allergies.',
                registration_date: offsetDate(-18)
            },
            {
                id: 'pat-1002',
                patient_code: 'PAT-1002',
                full_name: 'Kavya Reddy',
                date_of_birth: '1997-08-23',
                age: 29,
                gender: 'Female',
                phone: '+91 99001 22002',
                email: 'kavya.r@example.demo',
                address: '19 Hebbal Ring Road, Bengaluru',
                blood_group: 'A+',
                medical_history: 'Allergic to penicillin. Occasional migraine.',
                registration_date: offsetDate(-14)
            },
            {
                id: 'pat-1003',
                patient_code: 'PAT-1003',
                full_name: 'Raghavendra Rao',
                date_of_birth: '1968-11-05',
                age: 58,
                gender: 'Male',
                phone: '+91 99001 22003',
                email: 'raghav.rao@example.demo',
                address: '78 Malleshwaram 8th Cross, Bengaluru',
                blood_group: 'B+',
                medical_history: 'Controlled Stage-1 hypertension; on regular checkups.',
                registration_date: offsetDate(-10)
            },
            {
                id: 'pat-1004',
                patient_code: 'PAT-1004',
                full_name: 'Neha Kapoor',
                date_of_birth: '2001-02-19',
                age: 25,
                gender: 'Female',
                phone: '+91 99001 22004',
                email: 'neha.k@example.demo',
                address: '114 Indiranagar 100ft Rd, Bengaluru',
                blood_group: 'AB+',
                medical_history: 'No chronic conditions. Lactose intolerant.',
                registration_date: offsetDate(-6)
            },
            {
                id: 'pat-1005',
                patient_code: 'PAT-1005',
                full_name: 'Aryan Joshi',
                date_of_birth: '2018-06-11',
                age: 8,
                gender: 'Male',
                phone: '+91 99001 22005',
                email: 'parent.joshi@example.demo',
                address: '25 Sahakar Nagar, Bengaluru',
                blood_group: 'O-',
                medical_history: 'Up to date on pediatric immunizations.',
                registration_date: offsetDate(-3)
            },
            {
                id: 'pat-1006',
                patient_code: 'PAT-1006',
                full_name: 'Lakshmi Narayanan',
                date_of_birth: '1979-09-30',
                age: 47,
                gender: 'Female',
                phone: '+91 99001 22006',
                email: 'lakshmi.n@example.demo',
                address: '9 Jayanagar 4th Block, Bengaluru',
                blood_group: 'B-',
                medical_history: 'Type 2 diabetes managed with diet and Metformin.',
                registration_date: offsetDate(-1)
            },
            {
                id: 'pat-1007',
                patient_code: 'PAT-1007',
                full_name: 'Devansh Malhotra',
                date_of_birth: '1986-01-22',
                age: 40,
                gender: 'Male',
                phone: '+91 99001 22007',
                email: 'devansh.m@example.demo',
                address: '61 Jakkur Plantation Rd, Bengaluru',
                blood_group: 'A-',
                medical_history: 'Previous right ankle sprain (2024); recovered.',
                registration_date: today
            }
        ];

        const appointments = [
            {
                id: 'apt-1001',
                appointment_code: 'APT-1001',
                patient_id: 'pat-1003',
                doctor_id: 'doc-101',
                appointment_date: today,
                appointment_time: '09:30',
                reason: 'Routine cardiac & blood pressure follow-up',
                status: 'Scheduled',
                notes: 'Bring previous ECG report'
            },
            {
                id: 'apt-1002',
                appointment_code: 'APT-1002',
                patient_id: 'pat-1005',
                doctor_id: 'doc-102',
                appointment_date: today,
                appointment_time: '11:00',
                reason: 'Annual pediatric wellness checkup',
                status: 'Pending',
                notes: 'Guardian accompanied'
            },
            {
                id: 'apt-1003',
                appointment_code: 'APT-1003',
                patient_id: 'pat-1007',
                doctor_id: 'doc-103',
                appointment_date: today,
                appointment_time: '14:30',
                reason: 'Post-exercise knee stiffness consultation',
                status: 'Scheduled',
                notes: ''
            },
            {
                id: 'apt-1004',
                appointment_code: 'APT-1004',
                patient_id: 'pat-1002',
                doctor_id: 'doc-104',
                appointment_date: offsetDate(1),
                appointment_time: '10:30',
                reason: 'Recurring migraine evaluation',
                status: 'Scheduled',
                notes: 'Track headache frequency'
            },
            {
                id: 'apt-1005',
                appointment_code: 'APT-1005',
                patient_id: 'pat-1001',
                doctor_id: 'doc-105',
                appointment_date: offsetDate(-3),
                appointment_time: '10:00',
                reason: 'Seasonal cold and sore throat',
                status: 'Completed',
                notes: 'Prescription issued'
            },
            {
                id: 'apt-1006',
                appointment_code: 'APT-1006',
                patient_id: 'pat-1006',
                doctor_id: 'doc-105',
                appointment_date: offsetDate(-1),
                appointment_time: '16:00',
                reason: 'Fasting glucose review',
                status: 'Completed',
                notes: 'HbA1c improved'
            },
            {
                id: 'apt-1007',
                appointment_code: 'APT-1007',
                patient_id: 'pat-1004',
                doctor_id: 'doc-106',
                appointment_date: offsetDate(2),
                appointment_time: '15:00',
                reason: 'Skin allergy rash review',
                status: 'Cancelled',
                notes: 'Rescheduled due to doctor leave'
            }
        ];

        const bills = [
            {
                id: 'bill-1001',
                bill_code: 'INV-1001',
                patient_id: 'pat-1001',
                appointment_id: 'apt-1005',
                bill_date: offsetDate(-4),
                subtotal: 850,
                tax_percent: 5,
                tax_amount: 42.5,
                discount_amount: 0,
                total_amount: 892.5,
                paid_amount: 892.5,
                payment_status: 'Paid',
                payment_mode: 'Simulated - UPI',
                notes: 'Outpatient visit settled',
                bill_items: [
                    { id: 'bi-1', service_name: 'General Consultation (Dr. Vikram Menon)', category: 'Consultation', quantity: 1, unit_price: 500, line_total: 500 },
                    { id: 'bi-2', service_name: 'Pharmacy Prescription Pack', category: 'Pharmacy', quantity: 1, unit_price: 350, line_total: 350 }
                ]
            },
            {
                id: 'bill-1002',
                bill_code: 'INV-1002',
                patient_id: 'pat-1006',
                appointment_id: 'apt-1006',
                bill_date: offsetDate(-2),
                subtotal: 1450,
                tax_percent: 5,
                tax_amount: 72.5,
                discount_amount: 50,
                total_amount: 1472.5,
                paid_amount: 800,
                payment_status: 'Partially Paid',
                payment_mode: 'Simulated - Card',
                notes: 'Balance due on next visit',
                bill_items: [
                    { id: 'bi-3', service_name: 'General Consultation (Dr. Vikram Menon)', category: 'Consultation', quantity: 1, unit_price: 500, line_total: 500 },
                    { id: 'bi-4', service_name: 'HbA1c & Lipid Profile Panel', category: 'Diagnostics', quantity: 1, unit_price: 950, line_total: 950 }
                ]
            },
            {
                id: 'bill-1003',
                bill_code: 'INV-1003',
                patient_id: 'pat-1003',
                appointment_id: 'apt-1001',
                bill_date: today,
                subtotal: 2100,
                tax_percent: 5,
                tax_amount: 105,
                discount_amount: 0,
                total_amount: 2205,
                paid_amount: 0,
                payment_status: 'Unpaid',
                payment_mode: 'Simulated - Counter',
                notes: 'Cardiology consultation + ECG diagnostics',
                bill_items: [
                    { id: 'bi-5', service_name: 'Cardiology Consultation (Dr. Aarav Sharma)', category: 'Consultation', quantity: 1, unit_price: 900, line_total: 900 },
                    { id: 'bi-6', service_name: '12-Lead ECG & BP Monitoring', category: 'Diagnostics', quantity: 1, unit_price: 1200, line_total: 1200 }
                ]
            },
            {
                id: 'bill-1004',
                bill_code: 'INV-1004',
                patient_id: 'pat-1002',
                appointment_id: null,
                bill_date: offsetDate(-5),
                subtotal: 1600,
                tax_percent: 5,
                tax_amount: 80,
                discount_amount: 0,
                total_amount: 1680,
                paid_amount: 1680,
                payment_status: 'Paid',
                payment_mode: 'Simulated - Counter',
                notes: 'Neurology screening package',
                bill_items: [
                    { id: 'bi-7', service_name: 'Neurology Consultation (Dr. Meera Iyer)', category: 'Consultation', quantity: 1, unit_price: 1100, line_total: 1100 },
                    { id: 'bi-8', service_name: 'Migraine Relief Infusion', category: 'Procedure', quantity: 1, unit_price: 500, line_total: 500 }
                ]
            }
        ];

        const medical_records = [
            {
                id: 'rec-1001',
                record_code: 'REC-1001',
                patient_id: 'pat-1001',
                doctor_id: 'doc-105',
                visit_date: offsetDate(-3),
                diagnosis: 'Acute Viral Nasopharyngitis',
                prescription: 'Tab. Paracetamol 500mg SOS (for fever)\nTab. Cetirizine 10mg OD x 5 days\nWarm saline gargles twice daily',
                observations: 'Mild pharyngeal erythema noted; lungs clear on auscultation. Advised hydration and rest.',
                vitals: 'BP: 118/76 mmHg | Temp: 99.4°F | SpO2: 99%',
                follow_up_date: offsetDate(7)
            },
            {
                id: 'rec-1002',
                record_code: 'REC-1002',
                patient_id: 'pat-1006',
                doctor_id: 'doc-105',
                visit_date: offsetDate(-1),
                diagnosis: 'Type 2 Diabetes Mellitus (Well Controlled)',
                prescription: 'Continue Tab. Metformin 500mg BD after meals\nLow-glycemic balanced diet plan',
                observations: 'HbA1c improved from 7.2% to 6.6%. Advised daily 30-minute brisk walk.',
                vitals: 'BP: 124/80 mmHg | FBS: 108 mg/dL | BMI: 24.8',
                follow_up_date: offsetDate(90)
            },
            {
                id: 'rec-1003',
                record_code: 'REC-1003',
                patient_id: 'pat-1003',
                doctor_id: 'doc-101',
                visit_date: offsetDate(-10),
                diagnosis: 'Essential Hypertension - Stage 1',
                prescription: 'Tab. Amlodipine 5mg OD morning\nDietary sodium restriction (<2g/day)',
                observations: 'Heart sounds S1 S2 normal, no murmur detected. Home BP log reviewed.',
                vitals: 'BP: 134/84 mmHg | HR: 74 bpm | SpO2: 98%',
                follow_up_date: today
            }
        ];

        return {
            counters: {
                patient: 1007,
                doctor: 106,
                appointment: 1007,
                bill: 1004,
                record: 1003
            },
            doctors,
            patients,
            appointments,
            bills,
            medical_records
        };
    }

    window.HMS.demoData = {
        createInitialDemoDatabase,
        offsetDate
    };
})();
