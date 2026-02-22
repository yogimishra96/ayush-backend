const router = require('express').Router();
const { authenticate, requireAdmin } = require('../middlewares/auth');
const {
  getReport1, saveReport1,
  getReport2, saveReport2,
  getReport3, saveReport3,
  getAdminReports,
  downloadReport1, downloadReport2, downloadReport3
} = require('../controllers/reportsController');

router.use(authenticate);

// Hospital & Admin can GET
router.get('/report1', getReport1);
router.post('/report1', saveReport1);

router.get('/report2', getReport2);
router.post('/report2', saveReport2);

router.get('/report3', getReport3);
router.post('/report3', saveReport3);

// Admin only
router.get('/admin/all', requireAdmin, getAdminReports);
router.get('/admin/download/report1', requireAdmin, downloadReport1);
router.get('/admin/download/report2', requireAdmin, downloadReport2);
router.get('/admin/download/report3', requireAdmin, downloadReport3);

module.exports = router;
