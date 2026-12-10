/**
 * ============================================================================
 * Hospital Management System - Supabase Configuration
 * ============================================================================
 * Keep ONLY public, client-safe credentials here (Project URL & Anon/Publishable Key).
 * NEVER place your Supabase `service_role` secret key in frontend code.
 *
 * To connect your live Supabase project:
 * 1. Create a project at https://supabase.com
 * 2. Run database/schema.sql, database/rls-policies.sql, and database/seed.sql
 * 3. Paste your Project URL and Anon Key below.
 * ============================================================================
 */
window.HMS = window.HMS || {};

window.HMS.CONFIG = {
    APP_NAME: 'REVA Care HMS',
    HOSPITAL_NAME: 'REVA Care Multi-Specialty Hospital',
    HOSPITAL_ADDRESS: 'Rukmini Knowledge Park, Kattigenahalli, Yelahanka, Bengaluru - 560064',
    HOSPITAL_PHONE: '+91 80 4696 6966',
    CURRENCY_SYMBOL: '₹',
    TAX_PERCENT: 5,

    // Connected Supabase Project URL and Client-Safe Publishable Key
    // (Never place your secret / service_role key in frontend code!)
    SUPABASE_URL: 'https://apjvapngiudeilkjahmw.supabase.co',
    SUPABASE_ANON_KEY: 'sb_publishable__3Fq7aiXZ32QYcZShj22-A_XKMAefcf'
};

window.HMS.isSupabaseConfigured = function () {
    const url = (window.HMS.CONFIG.SUPABASE_URL || '').trim();
    const key = (window.HMS.CONFIG.SUPABASE_ANON_KEY || '').trim();
    return Boolean(
        url &&
        key &&
        url.startsWith('https://') &&
        !url.includes('YOUR_PROJECT_ID') &&
        !key.includes('YOUR_SUPABASE_ANON_KEY')
    );
};
