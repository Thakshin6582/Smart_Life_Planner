# Smart Life Planner

Smart Life Planner keeps the existing React/Vite planner interface and adds an Express, MongoDB, and Mongoose backend. The client and server run independently. Accounts use server-side sessions, bcrypt password hashes, and planner data scoped to the signed-in account.

## Requirements

- Node.js 20 or newer and npm
- MongoDB Community Server running locally
- MongoDB Compass (optional)

## MongoDB and server configuration

The local server configuration in `server/.env` uses:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/smart_life_planner
SESSION_SECRET=<a private random value of at least 32 characters>
ALLOW_DEMO_PASSWORD_RESET=true
```

`server/.env.example` is a template. Set a unique random `SESSION_SECRET` in `server/.env`; do not commit that file or share the secret. `ALLOW_DEMO_PASSWORD_RESET=true` enables the simplified, email-only reset for local demonstration. It is always disabled when `NODE_ENV=production`; keep it unset or false outside local development. The server creates the `smart_life_planner` database and collections when it connects. Open `mongodb://127.0.0.1:27017` in Compass to browse the database.

Existing records from earlier versions that have no `userId` are preserved but are not assigned to a new account or exposed through the authenticated API.

## Install and run

Open two terminals in VS Code.

**Terminal 1 — backend**

```powershell
cd "C:\Users\hp\Smart Life Planner\server"
npm.cmd install
npm.cmd run dev
```

The API listens on `http://localhost:5000/api`.

**Terminal 2 — frontend**

```powershell
cd "C:\Users\hp\Smart Life Planner\client"
npm.cmd install
npm.cmd run dev
```

Open the Vite URL printed in the client terminal (normally `http://localhost:5173`). Keep both processes running while using planner features. The client API base URL defaults to `http://localhost:5000/api`; set `VITE_API_BASE_URL` in `client/.env` only if you need to change it.

To run the backend without watch mode, use `npm.cmd start` in `server/`.

## Accounts and password reset

- Create an account with a Gmail address and a password of 8–128 characters containing uppercase and lowercase letters, a number, and a special character.
- Forgot Password asks for the registered email, new password, and confirmation. It updates that account's password hash and preserves the account's planner data.
- This email-only reset is intentionally insecure and for local demonstration only: it does not verify control of the email address. It requires `ALLOW_DEMO_PASSWORD_RESET=true` and is disabled in production.
- The server uses bcrypt password hashes, HTTP-only session cookies, and a MongoDB session collection. Passwords are not saved in browser storage.
- The local account is not intended for public deployment. The session secret, MongoDB network access, HTTPS, backups, and server operations must be configured appropriately before any deployment beyond localhost.

## Data and privacy

Each account gets a separate profile and settings record. Collection reads, writes, dashboard calculations, calendar items, reminders, and financial summaries are scoped to that account. The application does not store full card or bank credentials; bank accounts support names, institution, and optional last four digits only.

The authenticated account profile stores full name, registered email, mobile number, timezone, and an optional JPG/JPEG, PNG, or WebP profile photo (maximum 5 MB). The profile and dashboard read these details from the signed-in user's MongoDB record.

Family Sharing remains a local demonstration feature: it does not send invitations or grant another account access. The Help Centre, Contact Support, Terms of Service, and Privacy Policy are available at `/help`, `/contact`, `/terms`, and `/privacy`. Contact requests are saved to MongoDB; no SMTP service is used. Legal pages are drafts and should be reviewed for the actual deployment and jurisdiction.

## API overview

All planner collection routes require a valid session:

- `GET /api/:collection` and `GET /api/:collection/:id`
- `POST /api/:collection`
- `PUT` / `PATCH /api/:collection/:id`
- `DELETE /api/:collection/:id`

Supported collections include responsibilities, categories, bills, companies, businesses, bank accounts, transactions, important dates, lists, reminders, notifications, activity history, weekly reviews, family groups, and settings. Responsibilities support Pending, In Progress, Completed, On Hold, and Cancelled statuses. List endpoints support search, status/context filtering, date ranges, sorting, and limits where relevant. Profile access is provided through `GET /api/profile` and `PUT /api/profile`; user and support-request collections are not exposed through generic collection routes.

Additional endpoints:

- `POST /api/auth/register`, `/login`, `/logout`, `/reset-password`
- `GET /api/auth/me`
- `POST /api/auth/change-password`
- `DELETE /api/auth/account`
- `POST /api/support`
- `GET /api/dashboard`, `/calendar`, `/finance/summary`
- `POST /api/notifications/read-all`

The `node-cron` scheduler creates reminder notifications and recurring yearly dates. Overdue responsibility and bill state is calculated from due dates and record status.
