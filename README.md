# TaskFlow — MERN Stack Task Tracker

A production-quality full-stack Task Tracker built for the **Alabtechnology Pvt. Ltd. MERN Stack Developer Technical Assessment**. Built with **React (Vite)**, **Tailwind CSS v4**, **Node.js**, **Express 5**, and the **MongoDB Native Driver** (**no Mongoose**).

---

## 1. Project Overview

TaskFlow lets authenticated users create, view, update, delete, search, filter, sort, and paginate their own tasks, with live status analytics powered by a MongoDB aggregation pipeline.

## 2. Features

- **Authentication & Security:** Register, login, JWT verification, bcrypt password hashing (salt factor 12), protected & public routes, stateless client-side logout, user-scoped ownership checks, Helmet, CORS, rate-safe input validation, and centralized error handling.
- **Task Management (CRUD):** Create, view details, edit, and delete tasks with title, description, status (`pending`, `in-progress`, `completed`), priority (`low`, `medium`, `high`), due date, created date, and updated date.
- **Advanced Task Queries:** Case-insensitive regex-escaped title search, status/priority filtering, allowlisted sorting (`createdAt`, `updatedAt`, `dueDate` with nulls last, logical `priority` ranking, case-insensitive `title`), and backend pagination (`page`, `limit`, max `100`).
- **Dashboard Analytics:** Summary cards (`Total`, `Pending`, `In Progress`, `Completed`) and stacked status distribution bar powered directly by `GET /api/tasks/stats` MongoDB aggregation, plus the 5 most recently created tasks.
- **Polished Responsive UI:** Clean light SaaS interface inspired by Linear/Notion, sticky desktop sidebar, mobile slide-over drawer, responsive table/card views, loading skeletons, inline validation, error retry states, and toast notifications.

## 3. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, JavaScript (ES6+), Tailwind CSS v4, React Router DOM 7, Axios, Lucide React |
| **Backend** | Node.js (ESM), Express 5, MongoDB Native Driver (`mongodb@^8.0.0`), `bcryptjs`, `jsonwebtoken`, `express-validator`, `helmet`, `cors`, `morgan`, `dotenv` |
| **Database** | MongoDB (local or Atlas) — **no Mongoose** |
| **Testing** | Node.js built-in test runner (`node:test`) + Supertest (isolated test database) |

## 4. Project Structure

```text
task-tracker-mern/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/      # Badges, SearchBar, FilterDropdown, Pagination, Toast, Route guards, ConfirmDialog
│   │   │   ├── dashboard/   # SummaryCard, TaskStatusDistribution
│   │   │   ├── layout/      # Sidebar, Header
│   │   │   └── tasks/       # TaskTable, TaskCard, TaskForm, TaskDetailModal, TaskListSkeleton
│   │   ├── context/         # AuthContext
│   │   ├── hooks/           # useAuth, useTasks, useDashboardStats
│   │   ├── layouts/         # DashboardLayout
│   │   ├── pages/           # Login, Register, Dashboard, Tasks
│   │   ├── services/        # api (Axios instance), authService, taskService
│   │   ├── utils/           # taskOptions, tokenStorage
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── config/              # database.js (singleton MongoClient + indexes)
│   ├── controllers/         # authController.js, taskController.js
│   ├── middleware/          # authMiddleware.js, errorHandler.js, validateRequest.js
│   ├── routes/              # authRoutes.js, taskRoutes.js
│   ├── services/            # authService.js, taskService.js
│   ├── tests/               # api.test.js (isolated MongoDB integration tests)
│   ├── utils/               # ApiError.js, objectId.js, taskConstants.js
│   ├── validators/          # authValidator.js, taskValidator.js
│   ├── .env.example
│   ├── app.js               # Express app factory (testable via Supertest)
│   ├── package.json
│   └── server.js            # Startup bootstrap & graceful shutdown
│
├── .gitignore
└── README.md
```

## 5. Prerequisites

- **Node.js** `>= 18` (developed on `v26.13.0`)
- **npm** `>= 9`
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a **MongoDB Atlas** cluster URI

## 6. Installation & Setup

### Backend Setup

```bash
cd server
npm install
cp .env.example .env
```

Update `server/.env` with your MongoDB URI and a strong random `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Frontend Setup

```bash
cd client
npm install
cp .env.example .env
```

## 7. Environment Variables

**`server/.env`** (see `server/.env.example`):

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Backend HTTP port | `5000` |
| `NODE_ENV` | Runtime environment (`development` / `production`) | `development` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017` |
| `DB_NAME` | Database name | `task_tracker` |
| `JWT_SECRET` | Long random secret used to sign/verify JWTs | *(generate securely)* |
| `JWT_EXPIRES_IN` | Token expiration duration | `1d` |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated | `http://localhost:5173` |

**`client/.env`** (see `client/.env.example`):

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | Base URL for backend API requests | `http://localhost:5000/api` |

## 8. Running the Application

Start both servers in separate terminals:

```bash
# Terminal 1 — Backend
cd server
npm run dev       # http://localhost:5000 (nodemon)
# or: npm start

# Terminal 2 — Frontend
cd client
npm run dev       # http://localhost:5173
```

> **Windows PowerShell note:** If execution policy blocks `npm.ps1`, use `npm.cmd run dev` instead.

## 9. Authentication Flow

1. **Register (`POST /api/auth/register`):** Normalizes email (`trim` + `lowercase`), hashes password with `bcryptjs` (salt factor `12`), enforces unique email index, returns public user data (never password or hash). Redirects user to `/login`.
2. **Login (`POST /api/auth/login`):** Verifies credentials using generic error messages (`Invalid email or password`), signs JWT (`{ sub: userId }`), returns `{ token, user }`.
3. **Session Storage:** Frontend stores the JWT in `sessionStorage` under `taskflow_token` (scoped to the browser tab/session).
4. **Session Hydration:** On mount, `AuthContext` calls `GET /api/auth/me` if a token is present. Invalid/expired tokens clear storage and redirect to `/login`.
5. **Protected APIs:** Axios request interceptor attaches `Authorization: Bearer <token>`. Response interceptor catches `401` responses on protected routes and triggers logout.
6. **Logout:** Clears `sessionStorage`, resets `AuthContext`, calls best-effort `POST /api/auth/logout`, and redirects to `/login`. *(JWTs are stateless; no server-side revocation blacklist is implemented.)*

## 10. Database Schema & Indexes

### `users` collection

```json
{
  "_id": "ObjectId",
  "name": "string",
  "email": "string (unique, lowercase, trimmed)",
  "password": "string (bcrypt hash)",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### `tasks` collection

```json
{
  "_id": "ObjectId",
  "userId": "ObjectId (owner reference)",
  "title": "string (required, max 150)",
  "description": "string (optional, max 2000)",
  "status": "pending | in-progress | completed",
  "priority": "low | medium | high",
  "dueDate": "Date | null",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### MongoDB Indexes

Indexes are created automatically on startup in `server/config/database.js`:

| Collection | Index Name | Keys | Purpose |
| --- | --- | --- | --- |
| `users` | `users_email_unique` | `{ email: 1 }` (`unique: true`) | Enforce unique emails & fast login lookup |
| `tasks` | `tasks_user_created_at_desc` | `{ userId: 1, createdAt: -1 }` | Default user task listing & recent 5 tasks |
| `tasks` | `tasks_user_filter_sort` | `{ userId: 1, status: 1, priority: 1, dueDate: 1 }` | Covers `{ userId, status }`, `{ userId, status, priority }`, and full filter + dueDate sort |
| `tasks` | `tasks_user_priority` | `{ userId: 1, priority: 1 }` | Standalone priority filtering |
| `tasks` | `tasks_user_due_date` | `{ userId: 1, dueDate: 1 }` | Standalone due date queries |

## 11. API Endpoint Reference

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Public | API welcome message |
| `GET` | `/api/health` | Public | Live server & MongoDB ping status |
| `POST` | `/api/auth/register` | Public | Register a new user (`201` / `400` / `409`) |
| `POST` | `/api/auth/login` | Public | Authenticate & issue JWT (`200` / `400` / `401`) |
| `GET` | `/api/auth/me` | JWT | Fetch authenticated user profile (`200` / `401` / `404`) |
| `POST` | `/api/auth/logout` | Public | Stateless logout confirmation (`200`) |
| `GET` | `/api/tasks/stats` | JWT | Aggregated counts by status (`200` / `401`) |
| `POST` | `/api/tasks` | JWT | Create task owned by JWT user (`201` / `400` / `401`) |
| `GET` | `/api/tasks` | JWT | Search, filter, sort, paginate tasks (`200` / `400` / `401`) |
| `GET` | `/api/tasks/:id` | JWT | Get single owned task (`200` / `400` / `401` / `404`) |
| `PUT` | `/api/tasks/:id` | JWT | Update allowed fields on owned task (`200` / `400` / `401` / `404`) |
| `DELETE` | `/api/tasks/:id` | JWT | Delete owned task (`200` / `400` / `401` / `404`) |

### Example Requests

**Register:**
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "Alice Tester",
  "email": "alice@example.com",
  "password": "Password@123"
}
```

**Search, Filter, Sort & Paginate:**
```http
GET /api/tasks?search=project&status=pending&priority=high&sortBy=dueDate&order=asc&page=1&limit=10
Authorization: Bearer <jwt_token>
```

**Supported Query Parameters:**
- `search`: case-insensitive title match (regex metacharacters escaped, max 100 chars)
- `status`: `pending` | `in-progress` | `completed`
- `priority`: `low` | `medium` | `high`
- `sortBy`: `createdAt` (default) | `updatedAt` | `dueDate` | `title` | `priority`
- `order`: `desc` (default) | `asc`
- `page`: integer `>= 1` (default `1`)
- `limit`: integer `1`–`100` (default `10`)

**Sorting nuances:**
- `dueDate`: tasks **with** a due date always appear before tasks with `dueDate: null` (in both `asc` and `desc`).
- `priority`: ordered logically (`low: 1, medium: 2, high: 3`) rather than alphabetically.
- `title`: sorted case-insensitively using MongoDB `{ locale: 'en', strength: 2 }` collation.

## 12. Status Aggregation (`GET /api/tasks/stats`)

```js
[
  { $match: { userId: new ObjectId(userId) } },
  { $group: { _id: '$status', count: { $sum: 1 } } },
]
```

Response always includes all three statuses (defaulting missing buckets to `0`):

```json
{
  "success": true,
  "stats": {
    "total": 15,
    "pending": 5,
    "inProgress": 6,
    "completed": 4
  }
}
```

## 13. Testing

```bash
# Automated backend API test suite (uses isolated task_tracker_test_* DB and drops it on exit)
cd server
npm test

# Frontend production build verification
cd client
npm run build
```

## 14. Screenshots

Screenshots were not captured in this automated environment because Chrome DevTools remote debugging was not enabled. After starting the app locally, you can add screenshots here:

- `docs/screenshots/login.png` — Login page
- `docs/screenshots/dashboard.png` — Dashboard with summary cards & status distribution
- `docs/screenshots/tasks.png` — All Tasks page with filters & pagination
- `docs/screenshots/mobile.png` — Mobile responsive drawer & task cards

## 15. Known Limitations

- **Token storage & XSS:** JWTs are stored in `sessionStorage` to limit persistence to the current browser tab/session, but browser storage is still accessible to same-origin scripts. `HttpOnly; Secure; SameSite` cookies with CSRF protection are recommended for higher-security production deployments.
- **Stateless logout:** Because no server-side revocation store is configured, a logged-out JWT remains cryptographically valid until expiration.
- **Title search:** Uses escaped case-insensitive `$regex`, which is ideal for task-tracker scale; Atlas Search or text indexes would scale better for very large datasets.
- **Rate limiting:** Not added to auth endpoints in this scope; recommended before public deployment.

## 16. Future Improvements

- `HttpOnly` cookie auth with refresh token rotation and revocation list.
- Express rate limiting on `/api/auth/*`.
- Due-date reminder badges (overdue / due today) and bulk task actions.
- React Testing Library / Playwright end-to-end test suite in CI.
