const { query } = require('../db');
const { exportReport1, exportReport2, exportReport3 } = require('../utils/excelExporter');

// ═══════════════════════════════════════════════════════════════
// REPORT 1 - INFRASTRUCTURE
// ═══════════════════════════════════════════════════════════════
const getReport1 = async (req, res) => {
  try {
    const userId = req.user.role === 'hospital' ? req.user.id : (req.query.user_id || null);
    const { month, year } = req.query;
    const conditions = []; const params = [];

    if (userId) { params.push(userId); conditions.push(`r.user_id=$${params.length}`); }
    if (month) { params.push(month); conditions.push(`r.month=$${params.length}`); }
    if (year) { params.push(year); conditions.push(`r.year=$${params.length}`); }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const result = await query(`
      SELECT r.*, u.district, u.aam_name, u.cho_name, u.contact_no
      FROM report1_infrastructure r
      JOIN users u ON u.id = r.user_id
      ${where} ORDER BY r.created_at DESC LIMIT 1`, params);

    res.json(result.rows[0] || null);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

const saveReport1 = async (req, res) => {
  try {
    const { month, year, status = 'draft', ...data } = req.body;
    const user_id = req.user.id;
    if (!month || !year) return res.status(400).json({ error: 'Month and year are required' });

    const fields = Object.keys(data);
    const existing = await query('SELECT id FROM report1_infrastructure WHERE user_id=$1 AND month=$2 AND year=$3', [user_id, month, year]);

    if (!existing.rows.length) {
      // INSERT
      const cols = ['user_id','month','year','status', ...fields];
      const vals = [user_id, month, year, status, ...fields.map(f => data[f])];
      const placeholders = vals.map((_, i) => `$${i+1}`).join(',');
      await query(`INSERT INTO report1_infrastructure (${cols.join(',')}) VALUES (${placeholders})`, vals);
    } else {
      // UPDATE
      const sets = [...fields.map((f, i) => `${f}=$${i+1}`), `status=$${fields.length+1}`, `updated_at=NOW()`];
      const vals = [...fields.map(f => data[f]), status, existing.rows[0].id];
      await query(`UPDATE report1_infrastructure SET ${sets.join(',')} WHERE id=$${vals.length}`, vals);
    }

    const saved = await query('SELECT * FROM report1_infrastructure WHERE user_id=$1 AND month=$2 AND year=$3', [user_id, month, year]);
    res.json({ message: status === 'submitted' ? 'Report 1 submitted successfully' : 'Draft saved', report: saved.rows[0] });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// ═══════════════════════════════════════════════════════════════
// REPORT 2 - DAILY YOGA
// ═══════════════════════════════════════════════════════════════
const getReport2 = async (req, res) => {
  try {
    const userId = req.user.role === 'hospital' ? req.user.id : (req.query.user_id || null);
    const { month, year } = req.query;
    const conditions = []; const params = [];

    if (userId) { params.push(userId); conditions.push(`user_id=$${params.length}`); }
    if (month) { params.push(parseInt(month)); conditions.push(`month=$${params.length}`); }
    if (year) { params.push(parseInt(year)); conditions.push(`year=$${params.length}`); }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const result = await query(`SELECT * FROM report2_daily_yoga ${where} ORDER BY date`, params);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

const saveReport2 = async (req, res) => {
  try {
    const { entries } = req.body;
    if (!Array.isArray(entries) || !entries.length) return res.status(400).json({ error: 'Entries array required' });
    const user_id = req.user.id;

    for (const entry of entries) {
      const { date, male_count = 0, female_count = 0 } = entry;
      if (!date) continue;
      const d = new Date(date);
      const month = d.getMonth() + 1;
      const year = d.getFullYear();

      await query(
        `INSERT INTO report2_daily_yoga (user_id, month, year, date, male_count, female_count)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (user_id, date) DO UPDATE SET male_count=$5, female_count=$6, updated_at=NOW()`,
        [user_id, month, year, date, parseInt(male_count)||0, parseInt(female_count)||0]
      );
    }

    res.json({ message: 'Yoga data saved', count: entries.length });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// ═══════════════════════════════════════════════════════════════
// REPORT 3 - BENEFICIARY
// ═══════════════════════════════════════════════════════════════
const getReport3 = async (req, res) => {
  try {
    const userId = req.user.role === 'hospital' ? req.user.id : (req.query.user_id || null);
    const { month, year } = req.query;
    const conditions = []; const params = [];

    if (userId) { params.push(userId); conditions.push(`r.user_id=$${params.length}`); }
    if (month) { params.push(month); conditions.push(`r.month=$${params.length}`); }
    if (year) { params.push(year); conditions.push(`r.year=$${params.length}`); }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const result = await query(`
      SELECT r.*, u.district, u.aam_name, u.cho_name, u.contact_no
      FROM report3_beneficiary r JOIN users u ON u.id = r.user_id
      ${where} ORDER BY r.created_at DESC LIMIT 1`, params);

    res.json(result.rows[0] || null);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

const saveReport3 = async (req, res) => {
  try {
    const { month, year, status = 'draft', ...data } = req.body;
    const user_id = req.user.id;
    if (!month || !year) return res.status(400).json({ error: 'Month and year are required' });

    data.opd_month1_total = (parseInt(data.opd_month1_male)||0) + (parseInt(data.opd_month1_female)||0);
    data.opd_month2_total = (parseInt(data.opd_month2_male)||0) + (parseInt(data.opd_month2_female)||0);

    const fields = Object.keys(data);
    const existing = await query('SELECT id FROM report3_beneficiary WHERE user_id=$1 AND month=$2 AND year=$3', [user_id, month, year]);

    if (!existing.rows.length) {
      const cols = ['user_id','month','year','status',...fields];
      const vals = [user_id, month, year, status, ...fields.map(f => data[f])];
      const placeholders = vals.map((_, i) => `$${i+1}`).join(',');
      await query(`INSERT INTO report3_beneficiary (${cols.join(',')}) VALUES (${placeholders})`, vals);
    } else {
      const sets = [...fields.map((f, i) => `${f}=$${i+1}`), `status=$${fields.length+1}`, `updated_at=NOW()`];
      const vals = [...fields.map(f => data[f]), status, existing.rows[0].id];
      await query(`UPDATE report3_beneficiary SET ${sets.join(',')} WHERE id=$${vals.length}`, vals);
    }

    const saved = await query('SELECT * FROM report3_beneficiary WHERE user_id=$1 AND month=$2 AND year=$3', [user_id, month, year]);
    res.json({ message: status === 'submitted' ? 'Report 3 submitted' : 'Draft saved', report: saved.rows[0] });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// ═══════════════════════════════════════════════════════════════
// ADMIN: LIST ALL REPORTS
// ═══════════════════════════════════════════════════════════════
const getAdminReports = async (req, res) => {
  try {
    const { report_type = '1', month, year, district, user_id, status, page = 1, limit = 20 } = req.query;
    const conditions = ["u.role='hospital'"]; const params = [];

    if (district) { params.push(district); conditions.push(`u.district=$${params.length}`); }
    if (user_id) { params.push(user_id); conditions.push(`r.user_id=$${params.length}`); }

    let table = 'report1_infrastructure';
    if (report_type === '2') table = 'report2_daily_yoga';
    if (report_type === '3') table = 'report3_beneficiary';

    if (month) { params.push(month); conditions.push(`r.month=$${params.length}`); }
    if (year) { params.push(year); conditions.push(`r.year=$${params.length}`); }
    if (status && report_type !== '2') { params.push(status); conditions.push(`r.status=$${params.length}`); }

    const where = 'WHERE ' + conditions.join(' AND ');
    const offset = (parseInt(page)-1) * parseInt(limit);

    const countSql = `SELECT COUNT(*) FROM ${table} r JOIN users u ON u.id=r.user_id ${where}`;
    const dataSql = `SELECT r.*, u.district, u.aam_name, u.cho_name, u.contact_no
                     FROM ${table} r JOIN users u ON u.id=r.user_id
                     ${where} ORDER BY r.created_at DESC
                     LIMIT $${params.length+1} OFFSET $${params.length+2}`;

    const [countRes, dataRes] = await Promise.all([
      query(countSql, params),
      query(dataSql, [...params, parseInt(limit), offset])
    ]);

    res.json({ total: parseInt(countRes.rows[0].count), page: parseInt(page), data: dataRes.rows });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

// ═══════════════════════════════════════════════════════════════
// EXCEL DOWNLOADS
// ═══════════════════════════════════════════════════════════════
const downloadReport1 = async (req, res) => {
  try {
    const { month, year, district } = req.query;
    const conditions = ["u.role='hospital'"]; const params = [];
    if (district) { params.push(district); conditions.push(`u.district=$${params.length}`); }
    if (month) { params.push(month); conditions.push(`r.month=$${params.length}`); }
    if (year) { params.push(year); conditions.push(`r.year=$${params.length}`); }

    const result = await query(
      `SELECT r.*, u.district, u.aam_name, u.cho_name, u.contact_no
       FROM report1_infrastructure r JOIN users u ON u.id=r.user_id
       WHERE ${conditions.join(' AND ')} ORDER BY u.district, u.aam_name`, params);

    const buffer = exportReport1(result.rows);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=Report1_Infra_${month||'all'}_${year||'all'}.xlsx`);
    res.send(buffer);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

const downloadReport2 = async (req, res) => {
  try {
    const { month, year, district } = req.query;
    if (!month || !year) return res.status(400).json({ error: 'Month and year required' });
    const conditions = ["u.role='hospital'"]; const params = [];
    if (district) { params.push(district); conditions.push(`u.district=$${params.length}`); }
    params.push(month); conditions.push(`r.month=$${params.length}`);
    params.push(year); conditions.push(`r.year=$${params.length}`);

    const result = await query(
      `SELECT r.*, u.district, u.aam_name
       FROM report2_daily_yoga r JOIN users u ON u.id=r.user_id
       WHERE ${conditions.join(' AND ')} ORDER BY u.district, u.aam_name, r.date`, params);

    const buffer = exportReport2(result.rows, parseInt(month), parseInt(year));
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=Report2_Yoga_${month}_${year}.xlsx`);
    res.send(buffer);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

const downloadReport3 = async (req, res) => {
  try {
    const { month, year, district } = req.query;
    const conditions = ["u.role='hospital'"]; const params = [];
    if (district) { params.push(district); conditions.push(`u.district=$${params.length}`); }
    if (month) { params.push(month); conditions.push(`r.month=$${params.length}`); }
    if (year) { params.push(year); conditions.push(`r.year=$${params.length}`); }

    const result = await query(
      `SELECT r.*, u.district, u.aam_name, u.cho_name, u.contact_no
       FROM report3_beneficiary r JOIN users u ON u.id=r.user_id
       WHERE ${conditions.join(' AND ')} ORDER BY u.district, u.aam_name`, params);

    const buffer = exportReport3(result.rows);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=Report3_Beneficiary_${month||'all'}_${year||'all'}.xlsx`);
    res.send(buffer);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

module.exports = {
  getReport1, saveReport1,
  getReport2, saveReport2,
  getReport3, saveReport3,
  getAdminReports,
  downloadReport1, downloadReport2, downloadReport3
};
