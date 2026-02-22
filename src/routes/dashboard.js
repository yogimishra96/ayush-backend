const router = require('express').Router();
const { authenticate, requireAdmin } = require('../middlewares/auth');
const { getDashboard, getHospitalDashboard } = require('../controllers/dashboardController');

router.use(authenticate);
router.get('/admin', requireAdmin, getDashboard);
router.get('/hospital', getHospitalDashboard);

module.exports = router;
