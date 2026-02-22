# AYUSH Backend API

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env with your PostgreSQL credentials
```

### 3. Setup database
```bash
npm run setup-db
```

### 4. Create admin user
```bash
npm run create-admin
# Default: contact=9999999999, password=Admin@123
```

### 5. Run server
```bash
npm run dev   # development (with auto-reload)
npm start     # production
```

## API Endpoints

### Auth
- `POST /api/auth/login` - Login
- `GET  /api/auth/me` - Get current user
- `POST /api/auth/change-password` - Change password

### Admin
- `POST /api/admin/upload-users` - Upload Excel to create hospital users
- `GET  /api/admin/users` - List users (with filters)
- `POST /api/admin/users/:id/reset-password` - Reset user password
- `PATCH /api/admin/users/:id/toggle` - Enable/disable user
- `GET  /api/admin/districts` - List districts

### Reports
- `GET/POST /api/reports/report1` - Infrastructure report
- `GET/POST /api/reports/report2` - Daily yoga report
- `GET/POST /api/reports/report3` - Beneficiary report
- `GET /api/reports/admin/all?report_type=1&month=&year=&district=` - Admin view all
- `GET /api/reports/admin/download/report1?month=&year=&district=` - Download Excel

### Dashboard
- `GET /api/dashboard/admin?month=&year=&district=` - Admin analytics
- `GET /api/dashboard/hospital` - Hospital status

## Excel Upload Format
Column headers (exact or similar):
| Column | Description |
|--------|-------------|
| Name of District | District name |
| Name of Ayushman Arogya Mandir (Ayush) | Hospital name |
| Approval Year of AAM | Year (optional) |
| Name of CHO | CHO name |
| Contact No. | **Used as username** |
| Ayushman Arogya Mandir (Ayush) Govt. E-mail | Email (optional) |
| Password | If blank, auto-generated |

## PostgreSQL Setup (Local)
```sql
CREATE DATABASE ayush_db;
```

## Deployment (Vercel)
Set environment variables in Vercel dashboard.
Use `DATABASE_URL` for connection string (Supabase/Neon).
