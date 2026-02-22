const xlsx = require('xlsx');

const parseAdminExcel = (buffer) => {
  const workbook = xlsx.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = xlsx.utils.sheet_to_json(sheet, { defval: '' });

  const get = (row, ...keys) => {
    for (const k of keys) {
      const val = row[k];
      if (val !== undefined && val !== null && String(val).trim() !== '') return String(val).trim();
    }
    return '';
  };

  return rows.map((row) => ({
    district: get(row, 'Name of District', 'District', 'district', 'DISTRICT'),
    aam_name: get(row, 'Name of Ayushman Arogya Mandir (Ayush)', 'AAM Name', 'Hospital Name', 'aam_name', 'Center Name'),
    approval_year: parseInt(get(row, 'Approval Year of AAM', 'Approval Year', 'Year')) || null,
    cho_name: get(row, 'Name of CHO', 'CHO Name', 'cho_name', 'CHO'),
    contact_no: get(row, 'Contact No.', 'Contact No', 'Mobile', 'Phone', 'contact_no', 'CONTACT'),
    govt_email: get(row, 'Ayushman Arogya Mandir (Ayush) Govt. E-mail', 'Email', 'E-mail', 'govt_email', 'EMAIL'),
    password: get(row, 'Password', 'password', 'Pass') || null
  })).filter(r => r.contact_no && r.district);
};

module.exports = { parseAdminExcel };
