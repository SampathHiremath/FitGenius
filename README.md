# FitGenius – AI-Powered Gym Management System

Full-stack gym management platform combining traditional gym operations (members, trainers, memberships, recorded payments, attendance, workouts, progress analytics) with **Google Gemini Generative AI** coaching.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, React Router DOM 7, Axios, Lucide React, Recharts |
| **Backend** | Python 3.13, Django 5.2 LTS, Django REST Framework, Simple JWT, django-cors-headers, django-filter |
| **Database** | MySQL 8.0 (`PyMySQL` + `cryptography`, zero SQLite fallback) |
| **Generative AI** | Official Google Gemini Python SDK (`google-genai`) — server-side only |

---

## Core Modules

1. **Accounts & Auth (`accounts`)** – Email-based Custom `User`, JWT login/refresh rotation/logout blacklist, registration (forces `member` role & redirects to `/login`), forgot/reset password, profile & validated photo uploads (`Pillow`), RBAC permissions (`admin`, `trainer`, `member`).
2. **Trainers (`trainers`)** – Trainer CRUD, specializations, availability, self-service profile, auto-profile `post_save` signal.
3. **Members (`members`)** – Member CRUD, auto `FG-XXXXX` code, BMI calculation, trainer assignment, strict Trainer object-level isolation (`assigned_trainer`), coaching notes.
4. **Memberships (`memberships`)** – Monthly/Quarterly/Half-Yearly/Yearly plans, subscriptions, auto expiry sync, renewal workflow.
5. **Payments (`payments`)** – Manual payment record management (no online gateway), auto `PAY-XXXXX` receipts, activates pending subscriptions when completed, revenue summary.
6. **Attendance (`attendance`)** – Check-in/check-out with `select_for_update()` duplicate-session protection, duration tracking, 14-day reports.
7. **Workouts & Progress (`workouts`)** – Workout plans, exercises, weekly schedules, completed workout & body-weight logs, Recharts line/bar charts.
8. **AI Fitness Assistant (`ai_assistant`)** – Live Gemini AI chatbot (persisted conversation history), structured Workout Plan Generator, Nutrition Assistant, saved AI plans.
9. **Analytics (`analytics`)** – Admin-only unified KPIs, membership breakdown, 14-day attendance trend, and 6-month revenue charts.

---

## Project Structure

```text
FitGenius/
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   ├── manage.py
│   ├── fitgenius/        # Django settings, URLs, WSGI/ASGI
│   ├── accounts/
│   ├── trainers/
│   ├── members/
│   ├── memberships/
│   ├── payments/
│   ├── attendance/
│   ├── workouts/
│   ├── ai_assistant/
│   └── analytics/
├── frontend/
│   ├── .env.example
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── api/client.js
│       ├── components/
│       ├── context/
│       ├── layouts/
│       └── pages/        # Public, Admin, Trainer, Member, AI Studio
├── docs/
│   ├── API.md
│   └── DATABASE_ERD.md
└── README.md
```

---

## Local Setup (Windows PowerShell)

### 1. Create MySQL Database
Ensure MySQL 8.0 is running on `127.0.0.1:3306`:
```sql
CREATE DATABASE fitgenius_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend Setup
```powershell
cd backend
copy .env.example .env
# Edit backend/.env with DB_NAME, DB_PASSWORD, SECRET_KEY, and GEMINI_API_KEY

python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver 127.0.0.1:8000
```

### 3. Frontend Setup (New Terminal)
```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## Running Automated Tests

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python manage.py test accounts trainers members memberships payments attendance workouts ai_assistant analytics -v 2
```

*(AI tests mock the Gemini SDK so they never consume API quota.)*

---

## Documentation

- [API Endpoint Reference](docs/API.md)
- [Database Relationship Diagram (ERD)](docs/DATABASE_ERD.md)

---

## Disclaimer

AI-generated workout and nutrition suggestions are provided strictly for informational purposes and do **not** constitute medical advice. Users with health conditions or injuries should consult a qualified professional.
