# Daily Hours Tracking Backend

## Setup
1. python -m venv .venv
2. pip install -r requirements.txt
3. python manage.py migrate
4. python manage.py seed_data
5. python manage.py runserver

## API Notes
- JWT auth at /api/auth/login
- Timesheets at /api/timesheets
- Reports at /api/reports/daily, /api/reports/weekly, /api/reports/monthly
