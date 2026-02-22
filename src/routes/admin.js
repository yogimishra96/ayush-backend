const router = require('express').Router();
const multer = require('multer');
const { authenticate, requireAdmin } = require('../middlewares/auth');
const { uploadUsers, getUsers, resetPassword, toggleUser, getDistricts } = require('../controllers/adminController');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.use(authenticate, requireAdmin);

router.post('/upload-users', upload.single('file'), uploadUsers);
router.get('/users', getUsers);
router.post('/users/:id/reset-password', resetPassword);
router.patch('/users/:id/toggle', toggleUser);
router.get('/districts', getDistricts);

module.exports = router;
