const { query } = require('../db');

const getDashboard = async (req, res) => {
  try {
    const { month, year, district } = req.query;
    const m = parseInt(month) || new Date().getMonth() + 1;
    const y = parseInt(year) || new Date().getFullYear();

    const userFilter = district ? `AND u.district = '${district.replace(/'/g, "''")}'` : '';
    const pad = (n) => String(n).padStart(2, '0');
    const startDate = `${y}-${pad(m)}-01`;
    const endDate = `${y}-${pad(m)}-31`;

    // Total hospitals
    const totalHospitals = await query(`SELECT COUNT(*) FROM users WHERE role='hospital' AND is_active=true ${userFilter.replace('AND u.', 'AND ')}`);

    // Submitted reports count
    const r1Count = await query(`
      SELECT COUNT(*) FROM report1_infrastructure r JOIN users u ON u.id=r.user_id
      WHERE u.role='hospital' AND r.month=$1 AND r.year=$2 AND r.status='submitted' ${userFilter}`, [m, y]);

    const r3Count = await query(`
      SELECT COUNT(*) FROM report3_beneficiary r JOIN users u ON u.id=r.user_id
      WHERE u.role='hospital' AND r.month=$1 AND r.year=$2 AND r.status='submitted' ${userFilter}`, [m, y]);

    const r2Count = await query(`
      SELECT COUNT(DISTINCT r.user_id) FROM report2_daily_yoga r JOIN users u ON u.id=r.user_id
      WHERE u.role='hospital' AND r.month=$1 AND r.year=$2 ${userFilter}`, [m, y]);

    // Footfall summary
    const footfall = await query(`
      SELECT COALESCE(SUM(footfall_current_month),0) as current_month,
             COALESCE(SUM(footfall_cumulative),0) as cumulative
      FROM report1_infrastructure r JOIN users u ON u.id=r.user_id
      WHERE u.role='hospital' AND r.month=$1 AND r.year=$2 ${userFilter}`, [m, y]);

    // Screening stats
    const screening = await query(`
      SELECT
        COALESCE(SUM(dm_screened),0) as dm,
        COALESCE(SUM(dm_cumulative),0) as dm_cum,
        COALESCE(SUM(ht_screened),0) as ht,
        COALESCE(SUM(ht_cumulative),0) as ht_cum,
        COALESCE(SUM(oral_cancer_cumulative),0) as oral,
        COALESCE(SUM(breast_cancer_cumulative),0) as breast,
        COALESCE(SUM(cervix_cancer_cumulative),0) as cervix,
        COALESCE(SUM(prakruti_count),0) as prakruti,
        COALESCE(SUM(cbac_count),0) as cbac
      FROM report1_infrastructure r JOIN users u ON u.id=r.user_id
      WHERE u.role='hospital' AND r.month=$1 AND r.year=$2 ${userFilter}`, [m, y]);

    // Daily yoga totals
    const yogaDaily = await query(`
      SELECT date, SUM(male_count) as male, SUM(female_count) as female, SUM(total_count) as total
      FROM report2_daily_yoga r JOIN users u ON u.id=r.user_id
      WHERE u.role='hospital' AND r.month=$1 AND r.year=$2 ${userFilter}
      GROUP BY date ORDER BY date`, [m, y]);

    // District-wise footfall
    const districtWise = await query(`
      SELECT u.district,
        COALESCE(SUM(r.footfall_current_month),0) as footfall,
        COALESCE(SUM(r.dm_screened),0) as dm,
        COALESCE(SUM(r.ht_screened),0) as ht,
        COUNT(r.id) as reports_count
      FROM report1_infrastructure r JOIN users u ON u.id=r.user_id
      WHERE u.role='hospital' AND r.month=$1 AND r.year=$2
      GROUP BY u.district ORDER BY u.district`, [m, y]);

    // Hospital submission status
    const hospitalStatus = await query(`
      SELECT u.id, u.aam_name, u.district, u.cho_name,
        r1.status as r1_status,
        r3.status as r3_status,
        (SELECT COUNT(*) FROM report2_daily_yoga r2 WHERE r2.user_id=u.id AND r2.month=$1 AND r2.year=$2) as r2_entries
      FROM users u
      LEFT JOIN report1_infrastructure r1 ON r1.user_id=u.id AND r1.month=$1 AND r1.year=$2
      LEFT JOIN report3_beneficiary r3 ON r3.user_id=u.id AND r3.month=$1 AND r3.year=$2
      WHERE u.role='hospital' AND u.is_active=true ${userFilter.replace('AND u.', 'AND u.')}
      ORDER BY u.district, u.aam_name`, [m, y]);

    // Yoga total for month
    const yogaTotal = await query(`
      SELECT COALESCE(SUM(total_count),0) as total, COALESCE(SUM(male_count),0) as male, COALESCE(SUM(female_count),0) as female
      FROM report2_daily_yoga r JOIN users u ON u.id=r.user_id
      WHERE u.role='hospital' AND r.month=$1 AND r.year=$2 ${userFilter}`, [m, y]);

    res.json({
      filters: { month: m, year: y, district: district || 'All' },
      summary: {
        total_hospitals: parseInt(totalHospitals.rows[0].count),
        submitted_r1: parseInt(r1Count.rows[0].count),
        submitted_r2: parseInt(r2Count.rows[0].count),
        submitted_r3: parseInt(r3Count.rows[0].count),
        pending_r1: parseInt(totalHospitals.rows[0].count) - parseInt(r1Count.rows[0].count),
        pending_r3: parseInt(totalHospitals.rows[0].count) - parseInt(r3Count.rows[0].count)
      },
      footfall: footfall.rows[0],
      screening: screening.rows[0],
      yoga_total: yogaTotal.rows[0],
      yoga_daily: yogaDaily.rows,
      district_wise: districtWise.rows,
      hospital_status: hospitalStatus.rows
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: err.message });
  }
};

const getHospitalDashboard = async (req, res) => {
  try {
    const userId = req.user.id;
    const m = new Date().getMonth() + 1;
    const y = new Date().getFullYear();
    const pad = (n) => String(n).padStart(2, '0');

    const r1 = await query('SELECT status FROM report1_infrastructure WHERE user_id=$1 AND month=$2 AND year=$3', [userId, m, y]);
    const r3 = await query('SELECT status FROM report3_beneficiary WHERE user_id=$1 AND month=$2 AND year=$3', [userId, m, y]);
    const r2 = await query(
      `SELECT COUNT(*) as cnt, COALESCE(SUM(total_count),0) as total FROM report2_daily_yoga
       WHERE user_id=$1 AND month=$2 AND year=$3`, [userId, m, y]);

    // Past 6 months history
    const history = await query(
      `SELECT r1.month, r1.year, r1.status as r1_status, r3.status as r3_status
       FROM report1_infrastructure r1
       FULL OUTER JOIN report3_beneficiary r3 ON r3.user_id=r1.user_id AND r3.month=r1.month AND r3.year=r1.year
       WHERE r1.user_id=$1 OR r3.user_id=$1
       ORDER BY r1.year DESC, r1.month DESC LIMIT 6`, [userId]);

    res.json({
      current: { month: m, year: y },
      report1_status: r1.rows[0]?.status || 'not_filled',
      report2_entries: parseInt(r2.rows[0]?.cnt || 0),
      report2_total_yoga: parseInt(r2.rows[0]?.total || 0),
      report3_status: r3.rows[0]?.status || 'not_filled',
      history: history.rows
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

module.exports = { getDashboard, getHospitalDashboard };
