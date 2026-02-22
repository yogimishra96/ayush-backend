const xlsx = require('xlsx');

const MONTHS = ['','January','February','March','April','May','June','July','August','September','October','November','December'];
const b = (v) => v ? 'Yes' : 'No';

// ── REPORT 1 EXPORT ──────────────────────────────────────────────────────────
const exportReport1 = (reports) => {
  const title = 'AYUSH AAM Monthly Report - Infrastructure & Services (Udaipur)';
  const headers = [
    'S.No','District','Hospital (AAM) Name','CHO Name','Contact No','Month','Year','Status',
    // Infrastructure
    'DPMU Formed','MOU with NHM','MOU with Private','MOU Partner Name',
    'Inter Sectoral Convergence','Branding Done','Infrastructure Completed',
    'Herbal Garden Available','No. of Plants','Medicine Available','IT Network Available',
    // HR
    'CHO Posted','Yoga Instructor Appointed','HWC Progressive Functional Count',
    // Training
    'CHO Training Completed','CHO Trained Count','Yoga Training Completed','Yoga Trained Count',
    'ASHA/ANM Training Completed','ASHA Trained Count','ANM Trained Count',
    // OPD & Footfall
    'OPD Started','Footfall Current Month','Footfall Cumulative',
    'Beneficiaries Medicine Current Year','Lab Services Available','Laptop/Desktop Purchased','HWC Stage 1 Count',
    // Empanelment
    'Family Empanelment Started','Empanelment Count',
    // CBAC
    'CBAC Started','CBAC Count','CBAC Cumulative',
    // Screening DM
    'Screening DM Started','DM Screened','DM Cumulative','DM On Treatment',
    // Screening HT
    'Screening HT Started','HT Screened','HT Cumulative','HT On Treatment',
    // Cancer Screening
    'Oral Cancer Screening Started','Oral Cancer Cumulative','Oral Referred',
    'Breast Cancer Cumulative','Breast Referred','Cervix Cancer Cumulative','Cervix Referred',
    // Prakruti
    'Prakruti Started','Prakruti Count','Prakruti Cumulative','Lifestyle Counselled',
    // IEC
    'IEC Activity Done','IEC Activity Details',
    // Yoga
    'Yoga Sessions Started','Yoga Sessions Month','Yoga Sessions Cumulative',
    // Brochure
    'Brochure Distribution Started','Brochure Family Count',
    // Incentive
    'Incentive CHO (Rs)','Incentive ASHA (Rs)','Incentive Team (Rs)',
    'HWC Stage 2 Count','Major Challenges'
  ];

  const data = reports.map((r, i) => [
    i+1, r.district, r.aam_name, r.cho_name, r.contact_no, MONTHS[r.month], r.year, r.status?.toUpperCase(),
    b(r.dpmu_formed), b(r.mou_nhm), b(r.mou_private), r.mou_partner_name||'',
    b(r.inter_sectoral_convergence), b(r.branding_done), b(r.infrastructure_completed),
    b(r.herbal_garden_available), r.no_of_plants, b(r.medicine_available), b(r.it_network_available),
    b(r.cho_posted), b(r.yoga_instructor_appointed), r.hwc_progressive_functional_count,
    b(r.cho_training_completed), r.cho_trained_count, b(r.yoga_training_completed), r.yoga_trained_count,
    b(r.asha_anm_training_completed), r.asha_trained_count, r.anm_trained_count,
    b(r.opd_started), r.footfall_current_month, r.footfall_cumulative,
    r.beneficiaries_medicine_current_year, b(r.lab_services_available), b(r.laptop_desktop_purchased), r.hwc_stage1_count,
    b(r.family_empanelment_started), r.empanelment_count,
    b(r.cbac_started), r.cbac_count, r.cbac_cumulative,
    b(r.screening_dm_started), r.dm_screened, r.dm_cumulative, r.dm_on_treatment,
    b(r.screening_ht_started), r.ht_screened, r.ht_cumulative, r.ht_on_treatment,
    b(r.screening_oral_cancer_started), r.oral_cancer_cumulative, r.oral_referred,
    r.breast_cancer_cumulative, r.breast_referred, r.cervix_cancer_cumulative, r.cervix_referred,
    b(r.prakruti_started), r.prakruti_count, r.prakruti_cumulative, r.lifestyle_counselled_count,
    b(r.iec_activity_done), r.iec_activity_details||'',
    b(r.yoga_sessions_started), r.yoga_sessions_month, r.yoga_sessions_cumulative,
    b(r.brochure_distribution_started), r.brochure_family_count,
    r.incentive_cho, r.incentive_asha, r.incentive_team,
    r.hwc_stage2_count, r.major_challenges||''
  ]);

  const aoa = [
    [title], [], headers, ...data
  ];
  const ws = xlsx.utils.aoa_to_sheet(aoa);
  ws['!merges'] = [{ s: { r:0, c:0 }, e: { r:0, c: headers.length-1 } }];
  ws['!cols'] = headers.map(() => ({ wch: 20 }));
  ws['!cols'][1] = { wch: 15 }; // district
  ws['!cols'][2] = { wch: 30 }; // hospital name

  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(wb, ws, 'Report 1 - Infrastructure');
  return xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
};

// ── REPORT 2 EXPORT ──────────────────────────────────────────────────────────
const exportReport2 = (allEntries, month, year) => {
  const wb = xlsx.utils.book_new();

  // Group by user
  const grouped = {};
  for (const e of allEntries) {
    const key = e.user_id;
    if (!grouped[key]) grouped[key] = { name: e.aam_name, district: e.district, entries: {} };
    grouped[key].entries[e.date] = e;
  }

  const daysInMonth = new Date(year, month, 0).getDate();
  const pad = (n) => String(n).padStart(2, '0');

  // Summary sheet first
  const summaryHeaders = ['S.No','District','Hospital Name'];
  for (let d = 1; d <= daysInMonth; d++) summaryHeaders.push(`${d} Male`, `${d} Female`, `${d} Total`);
  summaryHeaders.push('Month Total Male', 'Month Total Female', 'Month Grand Total');

  const summaryData = Object.entries(grouped).map(([uid, info], i) => {
    const row = [i+1, info.district, info.name];
    let tMale = 0, tFemale = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${pad(month)}-${pad(d)}`;
      const entry = info.entries[dateStr];
      const male = entry?.male_count || 0;
      const female = entry?.female_count || 0;
      row.push(male, female, male + female);
      tMale += male; tFemale += female;
    }
    row.push(tMale, tFemale, tMale + tFemale);
    return row;
  });

  const summaryAoa = [
    [`Daily Yoga Report Summary - ${MONTHS[month]} ${year}`], [],
    summaryHeaders, ...summaryData
  ];
  const ws = xlsx.utils.aoa_to_sheet(summaryAoa);
  ws['!merges'] = [{ s: { r:0, c:0 }, e: { r:0, c: summaryHeaders.length-1 } }];
  xlsx.utils.book_append_sheet(wb, ws, 'Yoga Summary');

  return xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
};

// ── REPORT 3 EXPORT ──────────────────────────────────────────────────────────
const exportReport3 = (reports) => {
  const headers = [
    'S.No','District','Hospital (AAM) Name','CHO Name','Contact No','Month','Year','Status',
    'Beneficiaries Current Month',
    'OPD Current Month Male','OPD Current Month Female','OPD Current Month Total',
    'OPD Previous Month Male','OPD Previous Month Female','OPD Previous Month Total',
    'CHO Type','CHO Contractual Count','CHO Regular Count',
    'Yoga Instructor Male','Yoga Instructor Female','ASHA Count',
    'Other Staff Details','Remarks'
  ];

  const data = reports.map((r, i) => [
    i+1, r.district, r.aam_name, r.cho_name, r.contact_no, MONTHS[r.month], r.year, r.status?.toUpperCase(),
    r.beneficiaries_current_month,
    r.opd_month1_male, r.opd_month1_female, r.opd_month1_total,
    r.opd_month2_male, r.opd_month2_female, r.opd_month2_total,
    r.cho_type, r.cho_contractual_count, r.cho_regular_count,
    r.yoga_instructor_male, r.yoga_instructor_female, r.asha_count,
    r.other_staff_details||'', r.remarks||''
  ]);

  const aoa = [
    ['AYUSH AAM Monthly Report - CHO Beneficiary Details (Udaipur)'], [],
    headers, ...data
  ];
  const ws = xlsx.utils.aoa_to_sheet(aoa);
  ws['!merges'] = [{ s: { r:0, c:0 }, e: { r:0, c: headers.length-1 } }];
  ws['!cols'] = headers.map(() => ({ wch: 18 }));

  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(wb, ws, 'Report 3 - Beneficiary');
  return xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
};

module.exports = { exportReport1, exportReport2, exportReport3 };
