# Daily Hours Tracking Web Application

This workspace contains:
- Django REST backend in /backend
- React frontend in /frontend
- Oracle SQL schema in /oracle_schema.sql

## Quick start
1. Backend: cd backend && python -m venv .venv && pip install -r requirements.txt && python manage.py migrate && python manage.py seed_data
2. Frontend: cd frontend && npm install && npm run dev
3. Open http://localhost:3000

## API overview
- POST /api/auth/register
- POST /api/auth/login
- GET /api/timesheets
- POST /api/timesheets
- GET /api/reports/daily
- GET /api/reports/weekly
- GET /api/reports/monthly
- GET /api/notifications
