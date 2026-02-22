require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { getPool } = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ──────────────────────────────────────────
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:4200',
    'http://localhost:4200',
    'http://localhost:3000',
      'https://ayush-frontend.web.app',
    'https://ayush-frontend.firebaseapp.com'
  ],
  credentials: true
}));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 300 });
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: { error: 'Too many login attempts' } });

app.use('/api/', apiLimiter);
app.use('/api/auth/login', loginLimiter);

// ── Routes ──────────────────────────────────────────────
app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/dashboard', require('./routes/dashboard'));

// Health check
app.get('/', (req, res) => res.json({
  message: 'AYUSH Reporting System API',
  version: '1.0.0',
  status: 'running'
}));

// 404
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

// ── Start ────────────────────────────────────────────────
const start = async () => {
  try {
    // Test DB connection
    await getPool().query('SELECT 1');
    console.log('✅ Database connected');
    app.listen(PORT, () => {
      console.log(`🚀 AYUSH API running on http://localhost:${PORT}`);
      console.log(`📋 Run "npm run setup-db" if first time`);
      console.log(`👤 Run "npm run create-admin" to create admin user`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err.message);
    console.error('Make sure PostgreSQL is running and .env is configured');
    process.exit(1);
  }
};

start();
