require('dotenv').config();
const { query } = require('../src/db');

const setupDb = async () => {
  console.log('🔧 Setting up database tables...');

  // Users table
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      district VARCHAR(100) NOT NULL,
      aam_name VARCHAR(255) NOT NULL,
      approval_year INTEGER,
      cho_name VARCHAR(100),
      contact_no VARCHAR(20) UNIQUE NOT NULL,
      govt_email VARCHAR(150),
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(10) NOT NULL DEFAULT 'hospital' CHECK (role IN ('admin','hospital')),
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
  console.log('✅ users table ready');

  // Report 1 - Infrastructure
  await query(`
    CREATE TABLE IF NOT EXISTS report1_infrastructure (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
      year INTEGER NOT NULL,
      status VARCHAR(10) DEFAULT 'draft' CHECK (status IN ('draft','submitted')),
      dpmu_formed BOOLEAN DEFAULT false,
      mou_nhm BOOLEAN DEFAULT false,
      mou_private BOOLEAN DEFAULT false,
      mou_partner_name VARCHAR(255),
      inter_sectoral_convergence BOOLEAN DEFAULT false,
      branding_done BOOLEAN DEFAULT false,
      infrastructure_completed BOOLEAN DEFAULT false,
      herbal_garden_available BOOLEAN DEFAULT false,
      no_of_plants INTEGER DEFAULT 0,
      medicine_available BOOLEAN DEFAULT false,
      it_network_available BOOLEAN DEFAULT false,
      cho_posted BOOLEAN DEFAULT false,
      yoga_instructor_appointed BOOLEAN DEFAULT false,
      hwc_progressive_functional_count INTEGER DEFAULT 0,
      cho_training_completed BOOLEAN DEFAULT false,
      cho_trained_count INTEGER DEFAULT 0,
      yoga_training_completed BOOLEAN DEFAULT false,
      yoga_trained_count INTEGER DEFAULT 0,
      asha_anm_training_completed BOOLEAN DEFAULT false,
      asha_trained_count INTEGER DEFAULT 0,
      anm_trained_count INTEGER DEFAULT 0,
      opd_started BOOLEAN DEFAULT false,
      footfall_current_month INTEGER DEFAULT 0,
      footfall_cumulative INTEGER DEFAULT 0,
      beneficiaries_medicine_current_year INTEGER DEFAULT 0,
      lab_services_available BOOLEAN DEFAULT false,
      laptop_desktop_purchased BOOLEAN DEFAULT false,
      hwc_stage1_count INTEGER DEFAULT 0,
      family_empanelment_started BOOLEAN DEFAULT false,
      empanelment_count INTEGER DEFAULT 0,
      cbac_started BOOLEAN DEFAULT false,
      cbac_count INTEGER DEFAULT 0,
      cbac_cumulative INTEGER DEFAULT 0,
      screening_dm_started BOOLEAN DEFAULT false,
      dm_screened INTEGER DEFAULT 0,
      dm_cumulative INTEGER DEFAULT 0,
      dm_on_treatment INTEGER DEFAULT 0,
      screening_ht_started BOOLEAN DEFAULT false,
      ht_screened INTEGER DEFAULT 0,
      ht_cumulative INTEGER DEFAULT 0,
      ht_on_treatment INTEGER DEFAULT 0,
      screening_oral_cancer_started BOOLEAN DEFAULT false,
      oral_cancer_cumulative INTEGER DEFAULT 0,
      oral_referred INTEGER DEFAULT 0,
      breast_cancer_cumulative INTEGER DEFAULT 0,
      breast_referred INTEGER DEFAULT 0,
      cervix_cancer_cumulative INTEGER DEFAULT 0,
      cervix_referred INTEGER DEFAULT 0,
      prakruti_started BOOLEAN DEFAULT false,
      prakruti_count INTEGER DEFAULT 0,
      prakruti_cumulative INTEGER DEFAULT 0,
      lifestyle_counselled_count INTEGER DEFAULT 0,
      iec_activity_done BOOLEAN DEFAULT false,
      iec_activity_details TEXT,
      yoga_sessions_started BOOLEAN DEFAULT false,
      yoga_sessions_month INTEGER DEFAULT 0,
      yoga_sessions_cumulative INTEGER DEFAULT 0,
      brochure_distribution_started BOOLEAN DEFAULT false,
      brochure_family_count INTEGER DEFAULT 0,
      incentive_cho DECIMAL(10,2) DEFAULT 0,
      incentive_asha DECIMAL(10,2) DEFAULT 0,
      incentive_team DECIMAL(10,2) DEFAULT 0,
      hwc_stage2_count INTEGER DEFAULT 0,
      major_challenges TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(user_id, month, year)
    );
  `);
  console.log('✅ report1_infrastructure table ready');

  // Report 2 - Daily Yoga
  await query(`
    CREATE TABLE IF NOT EXISTS report2_daily_yoga (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
      year INTEGER NOT NULL,
      date DATE NOT NULL,
      male_count INTEGER DEFAULT 0,
      female_count INTEGER DEFAULT 0,
      total_count INTEGER GENERATED ALWAYS AS (male_count + female_count) STORED,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(user_id, date)
    );
  `);
  console.log('✅ report2_daily_yoga table ready');

  // Report 3 - Beneficiary
  await query(`
    CREATE TABLE IF NOT EXISTS report3_beneficiary (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
      year INTEGER NOT NULL,
      status VARCHAR(10) DEFAULT 'draft' CHECK (status IN ('draft','submitted')),
      beneficiaries_current_month INTEGER DEFAULT 0,
      opd_month1_male INTEGER DEFAULT 0,
      opd_month1_female INTEGER DEFAULT 0,
      opd_month1_total INTEGER DEFAULT 0,
      opd_month2_male INTEGER DEFAULT 0,
      opd_month2_female INTEGER DEFAULT 0,
      opd_month2_total INTEGER DEFAULT 0,
      cho_type VARCHAR(20),
      cho_contractual_count INTEGER DEFAULT 0,
      cho_regular_count INTEGER DEFAULT 0,
      yoga_instructor_male INTEGER DEFAULT 0,
      yoga_instructor_female INTEGER DEFAULT 0,
      asha_count INTEGER DEFAULT 0,
      other_staff_details TEXT,
      remarks TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(user_id, month, year)
    );
  `);
  console.log('✅ report3_beneficiary table ready');

  // Indexes for performance
  await query(`CREATE INDEX IF NOT EXISTS idx_r1_user_month_year ON report1_infrastructure(user_id, month, year);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_r2_user_date ON report2_daily_yoga(user_id, date);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_r3_user_month_year ON report3_beneficiary(user_id, month, year);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_users_district ON users(district);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_users_contact ON users(contact_no);`);

  console.log('✅ Indexes created');
  console.log('\n🎉 Database setup complete! Run "npm run create-admin" next.');
  process.exit(0);
};

setupDb().catch(err => {
  console.error('❌ Setup failed:', err.message);
  process.exit(1);
});
