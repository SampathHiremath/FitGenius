# FitGenius – AI-Powered Gym Management System

Full-stack gym management and Generative AI coaching platform built with **React + Vite + Tailwind CSS**, **Django REST Framework + Simple JWT**, **MySQL 8.0**, and the **official Google Gemini Python SDK**.

> **Current Status:** Phase 1 Complete (Foundation: Django + MySQL-only config, DRF/SimpleJWT/CORS/Filter, Gemini SDK ready, React/Vite/Tailwind/Router/Axios/Recharts scaffold, live `/api/v1/health/` check).

---

## Project Structure

```text
gen_ai_gym/
├── backend/
│   ├── .venv/               # Python 3.13 virtual environment (local, gitignored)
│   ├── .env.example         # Backend environment variable template
│   ├── manage.py
│   ├── requirements.txt
│   └── fitgenius/           # Django configuration package
│       ├── __init__.py      # PyMySQL driver registration
│       ├── settings.py      # MySQL-only DB, DRF, SimpleJWT, CORS, Gemini config
│       ├── urls.py          # Versioned /api/v1/ root + health check
│       ├── asgi.py
│       └── wsgi.py
├── frontend/
│   ├── .env.example         # Frontend environment template (no secrets)
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js       # Vite + Tailwind CSS v4 + /api proxy
│   └── src/
│       ├── api/client.js    # Shared Axios instance
│       ├── pages/
│       │   ├── LandingPage.jsx
│       │   └── AboutPage.jsx
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
├── .gitignore
└── README.md
```

---

## Local Setup Instructions

### 1. MySQL Database Setup (Required — no SQLite fallback)

Ensure MySQL 8.0 is running on `127.0.0.1:3306`, then create the database:

```sql
CREATE DATABASE fitgenius_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend Setup (Windows PowerShell)

```powershell
cd backend
copy .env.example .env
# Edit backend/.env with your real DB_PASSWORD, SECRET_KEY, and GEMINI_API_KEY

.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py check
python manage.py runserver 127.0.0.1:8000
```

> Migrations (`python manage.py migrate`) will run cleanly once your `DB_PASSWORD` is configured in `backend/.env` and `fitgenius_db` exists.

### 3. Frontend Setup (New Terminal)

```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. The home page automatically checks `GET /api/v1/health/` and reports live API, MySQL, and Gemini key status.

---

## Phased Development Plan

1. **Phase 1:** Project setup, Django configuration, MySQL connection, React setup *(active)*
2. **Phase 2:** Custom User, JWT authentication, password reset, profiles, RBAC
3. **Phase 3:** Admin, Trainer, and Member management APIs & UI
4. **Phase 4:** Memberships, recorded payments, and attendance tracking
5. **Phase 5:** Workout plans, schedules, and Recharts progress tracking
6. **Phase 6:** Google Gemini SDK integration, AI chatbot, workout & nutrition generators
7. **Phase 7:** Analytics dashboards, testing, API documentation, and deployment polish
