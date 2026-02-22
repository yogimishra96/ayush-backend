require('dotenv').config();
const bcrypt = require('bcryptjs');
const { query } = require('../src/db');

const createAdmin = async () => {
  const contact = process.env.ADMIN_CONTACT || '9999999999';
  const password = process.env.ADMIN_PASSWORD || 'Admin@123';
  const name = process.env.ADMIN_NAME || 'System Administrator';
  const district = process.env.ADMIN_DISTRICT || 'Udaipur';
  const aam = process.env.ADMIN_AAM || 'AYUSH HQ Udaipur';

  const hash = await bcrypt.hash(password, 12);

  try {
    const result = await query(
      `INSERT INTO users (district, aam_name, cho_name, contact_no, password_hash, role)
       VALUES ($1, $2, $3, $4, $5, 'admin')
       ON CONFLICT (contact_no) DO UPDATE SET password_hash = $5, role = 'admin'
       RETURNING id, contact_no`,
      [district, aam, name, contact, hash]
    );
    console.log('✅ Admin created/updated:');
    console.log(`   Contact No: ${contact}`);
    console.log(`   Password: ${password}`);
    console.log(`   ID: ${result.rows[0].id}`);
  } catch (err) {
    console.error('❌ Error creating admin:', err.message);
  }
  process.exit(0);
};

createAdmin();
