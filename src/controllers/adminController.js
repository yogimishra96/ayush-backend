const bcrypt = require('bcryptjs');
const { query, withTransaction } = require('../db');
const { parseAdminExcel } = require('../utils/excelParser');

const generatePassword = () => {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#$';
  return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
};

// POST /api/admin/upload-users
const uploadUsers = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No Excel file uploaded' });
    const rows = parseAdminExcel(req.file.buffer);
    if (!rows.length) return res.status(400).json({ error: 'No valid rows found in Excel. Check column headers.' });

    const results = { created: [], updated: [], errors: [] };

    await withTransaction(async (client) => {
      for (const row of rows) {
        try {
          const plainPassword = row.password || generatePassword();
          const hash = await bcrypt.hash(plainPassword, 12);

          const existing = await client.query('SELECT id FROM users WHERE contact_no = $1', [row.contact_no]);

          if (!existing.rows.length) {
            await client.query(
              `INSERT INTO users (district, aam_name, approval_year, cho_name, contact_no, govt_email, password_hash, role)
               VALUES ($1,$2,$3,$4,$5,$6,$7,'hospital')`,
              [row.district, row.aam_name, row.approval_year, row.cho_name, row.contact_no, row.govt_email, hash]
            );
            results.created.push({ contact_no: row.contact_no, aam_name: row.aam_name, password: plainPassword });
          } else {
            const updates = ['district=$1','aam_name=$2','approval_year=$3','cho_name=$4','govt_email=$5','updated_at=NOW()'];
            const vals = [row.district, row.aam_name, row.approval_year, row.cho_name, row.govt_email];
            if (row.password) { updates.push(`password_hash=$${vals.length+1}`); vals.push(hash); }
            vals.push(existing.rows[0].id);
            await client.query(`UPDATE users SET ${updates.join(',')} WHERE id=$${vals.length}`, vals);
            results.updated.push({ contact_no: row.contact_no, aam_name: row.aam_name });
          }
        } catch (err) {
          results.errors.push({ contact_no: row.contact_no, reason: err.message });
        }
      }
    });

    res.json({ message: 'Excel processed', summary: { created: results.created.length, updated: results.updated.length, errors: results.errors.length }, results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/admin/users
const getUsers = async (req, res) => {
  try {
    const { district, search, page = 1, limit = 20, is_active } = req.query;
    const conditions = ["role = 'hospital'"];
    const params = [];

    if (district) { params.push(district); conditions.push(`district = $${params.length}`); }
    if (is_active !== undefined) { params.push(is_active === 'true'); conditions.push(`is_active = $${params.length}`); }
    if (search) {
      params.push(`%${search}%`);
      const n = params.length;
      conditions.push(`(aam_name ILIKE $${n} OR cho_name ILIKE $${n} OR contact_no ILIKE $${n} OR district ILIKE $${n})`);
    }

    const where = conditions.join(' AND ');
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const countResult = await query(`SELECT COUNT(*) FROM users WHERE ${where}`, params);
    const dataResult = await query(
      `SELECT id, district, aam_name, approval_year, cho_name, contact_no, govt_email, is_active, created_at
       FROM users WHERE ${where} ORDER BY district, aam_name LIMIT $${params.length+1} OFFSET $${params.length+2}`,
      [...params, parseInt(limit), offset]
    );

    res.json({ total: parseInt(countResult.rows[0].count), page: parseInt(page), data: dataResult.rows });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// POST /api/admin/users/:id/reset-password
const resetPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await query('SELECT contact_no, aam_name FROM users WHERE id=$1 AND role=\'hospital\'', [id]);
    if (!result.rows.length) return res.status(404).json({ error: 'User not found' });

    const newPassword = generatePassword();
    const hash = await bcrypt.hash(newPassword, 12);
    await query('UPDATE users SET password_hash=$1, updated_at=NOW() WHERE id=$2', [hash, id]);
    res.json({ message: 'Password reset successfully', new_password: newPassword, contact_no: result.rows[0].contact_no, aam_name: result.rows[0].aam_name });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// PATCH /api/admin/users/:id/toggle
const toggleUser = async (req, res) => {
  try {
    const result = await query('UPDATE users SET is_active = NOT is_active, updated_at=NOW() WHERE id=$1 AND role=\'hospital\' RETURNING is_active, aam_name', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'User not found' });
    res.json({ message: `User ${result.rows[0].is_active ? 'activated' : 'deactivated'}`, is_active: result.rows[0].is_active });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// GET /api/admin/districts
const getDistricts = async (req, res) => {
  try {
    const result = await query("SELECT DISTINCT district FROM users WHERE role='hospital' ORDER BY district");
    res.json(result.rows.map(r => r.district));
  } catch (err) { res.status(500).json({ error: err.message }); }
};

module.exports = { uploadUsers, getUsers, resetPassword, toggleUser, getDistricts };
