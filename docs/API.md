# FitGenius REST API Documentation

Base URL: `http://127.0.0.1:8000/api/v1/`

Authentication: `Authorization: Bearer <access_token>` (except public auth & health endpoints).

---

## Health Check
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/health/` | Public | Service status, live MySQL check, Gemini configuration flag |

## Authentication & Profiles (`/auth/`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register/` | Public | Register a Gym Member (forces `role=member`) |
| POST | `/auth/login/` | Public | Obtain JWT `access`, `refresh`, and user metadata |
| POST | `/auth/token/refresh/` | Public | Rotate refresh token & issue new access token |
| POST | `/auth/logout/` | Authenticated | Blacklist submitted refresh token |
| GET/PUT/PATCH | `/auth/profile/` | Authenticated | View/update own profile & upload photo (`multipart/form-data`) |
| DELETE | `/auth/profile/photo/` | Authenticated | Remove current profile photo |
| POST | `/auth/change-password/` | Authenticated | Update password while logged in |
| POST | `/auth/forgot-password/` | Public | Send password reset email (non-enumerating) |
| POST | `/auth/reset-password/` | Public | Confirm reset with `uid` + one-time `token` |

## Trainers (`/trainers/`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET/POST | `/trainers/` | Admin | List/search trainers or create Trainer + User |
| GET/PATCH/DELETE | `/trainers/<id>/` | Admin | Retrieve, update, or delete trainer |
| GET/PATCH | `/trainers/me/` | Trainer | View or update own specialization/availability |

## Members (`/members/`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/members/` | Admin, Trainer | Admin: all; Trainer: assigned members only |
| POST | `/members/` | Admin | Create Member + User atomically |
| GET/PATCH | `/members/<id>/` | Admin, Assigned Trainer | Trainer can update `trainer_notes` only |
| DELETE | `/members/<id>/` | Admin | Delete member account & profile |
| POST | `/members/<id>/assign-trainer/` | Admin | Assign or unassign (`trainer_id: null`) |
| GET/PATCH | `/members/me/` | Member | View or update own fitness profile |
| GET | `/members/my-trainer/` | Member | View assigned trainer public info |
| GET | `/members/overview/` | Admin | Directory counts & recent registrations |

## Memberships (`/memberships/`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET/POST | `/memberships/plans/` | Auth (read), Admin (write) | Membership plans |
| GET/PATCH/DELETE | `/memberships/plans/<id>/` | Auth (read), Admin (write) | Manage specific plan |
| GET/POST | `/memberships/subscriptions/` | Scoped read, Admin write | Member subscriptions |
| GET/PATCH/DELETE | `/memberships/subscriptions/<id>/` | Scoped read, Admin write | Subscription detail |
| POST | `/memberships/subscriptions/<id>/renew/` | Admin | Renew subscription |
| GET | `/memberships/my-membership/` | Member | Current plan & subscription history |

## Payments (`/payments/`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET/POST | `/payments/` | Admin (all/write), Member (own read) | Recorded payments (Trainers receive `403`) |
| GET/PATCH/DELETE | `/payments/<id>/` | Admin (write), Owner Member (read) | Payment receipt detail |
| GET | `/payments/my-payments/` | Member | Own payment history & total paid |
| GET | `/payments/revenue-summary/` | Admin | Monthly/total revenue & 6-month series |

## Attendance (`/attendance/`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/attendance/` | Role-scoped | Admin: all; Trainer: assigned; Member: own |
| POST | `/attendance/check-in/` | Member, Admin | Start session (blocks duplicate active session) |
| POST | `/attendance/check-out/` | Member, Admin | End active session & compute duration |
| GET | `/attendance/my-attendance/` | Member | Active status, monthly visits & history |
| GET | `/attendance/reports/` | Admin | Daily counts & 14-day trend |

## Workouts & Progress (`/workouts/`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET/POST | `/workouts/plans/` | Role-scoped read, Admin/Trainer write | Workout plans |
| GET/PATCH/DELETE | `/workouts/plans/<id>/` | Role-scoped | Plan detail, update, delete |
| POST | `/workouts/plans/<plan_id>/exercises/` | Admin, Owning Trainer | Add exercise |
| DELETE | `/workouts/exercises/<id>/` | Admin, Owning Trainer | Delete exercise |
| POST | `/workouts/plans/<plan_id>/schedules/` | Admin, Owning Trainer | Add weekly schedule entry |
| DELETE | `/workouts/schedules/<id>/` | Admin, Owning Trainer | Delete schedule entry |
| GET/POST | `/workouts/progress/` | Role-scoped | Log completed workout / body weight |
| GET | `/workouts/progress/summary/` | Role-scoped | KPIs + Recharts weight & weekly workout series |

## AI Fitness Assistant (`/ai/`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/ai/chat/` | Authenticated | Live Gemini reply; persists history in MySQL |
| GET | `/ai/conversations/` | Authenticated | List own chat conversations |
| GET/DELETE | `/ai/conversations/<id>/` | Authenticated (owner) | Read messages or delete conversation |
| POST | `/ai/generate-workout/` | Authenticated | Generate structured weekly plan JSON via Gemini |
| POST | `/ai/generate-nutrition/` | Authenticated | Generate general meal suggestions JSON via Gemini |
| GET/POST | `/ai/saved-workouts/` | Authenticated (owner) | List or save AI workout plan |
| GET/DELETE | `/ai/saved-workouts/<id>/` | Authenticated (owner) | Inspect or delete saved AI workout plan |
| GET/POST | `/ai/saved-nutrition/` | Authenticated (owner) | List or save AI nutrition plan |
| GET/DELETE | `/ai/saved-nutrition/<id>/` | Authenticated (owner) | Inspect or delete saved AI nutrition plan |

## Analytics (`/analytics/`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/analytics/dashboard/` | Admin | Unified KPIs across all modules |
| GET | `/analytics/memberships/` | Admin | Counts by status & plan |
| GET | `/analytics/attendance/` | Admin | 14-day attendance trend |
| GET | `/analytics/revenue/` | Admin | 6-month revenue & method breakdown |
