# Smart Life Planner

The project has two independently started parts:

- `client/`: existing React/Vite planner interface, with a browser-only demonstration login.
- `server/`: Express REST API backed by MongoDB and Mongoose.

The client-only account screen accepts Gmail addresses and validates passwords (8–128 characters, uppercase, lowercase, number, and special character). Each satisfied password rule changes from a gray dot to an animated green check. Accounts persist in this browser's IndexedDB using a salted PBKDF2 password verifier; plaintext passwords are never saved, and account credentials are never sent to the server. `sessionStorage` stores only the temporary logged-in flag. Password recovery is intentionally unavailable; forgotten passwords require creating a new local browser account. This is still a local demonstration, not production authentication, and all accounts use the same local planner profile/data. The planner API has no login or registration endpoints, JWT, or authentication middleware.

## Requirements

- Node.js 20 or newer and npm
- MongoDB Community Server running locally
- MongoDB Compass (optional, for browsing local data)

## MongoDB

The server configuration in `server/.env` is:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/smart_life_planner
```

The first successful server start creates the `smart_life_planner` database, its application collections, a default local profile, and default planner settings. In MongoDB Compass, connect to `mongodb://127.0.0.1:27017` and open the database. The application stores no bank passwords, PINs, OTPs, or full bank credentials; account names, institution names, and optional last four digits are the only bank account details supported.

The API listens on `localhost` only. Its base URL is `http://localhost:5000/api`.

## Install and run

Open two terminals in VS Code.

**Terminal 1 — backend**

```powershell
cd "C:\Users\hp\Smart Life Planner\server"
npm.cmd install
npm.cmd run dev
```

**Terminal 2 — frontend**

```powershell
cd "C:\Users\hp\Smart Life Planner\client"
npm.cmd install
npm.cmd run dev
```

Open the Vite URL printed in the client terminal (normally `http://localhost:5173`). You can open the client and use the demonstration login without starting the backend; planner data screens require MongoDB and the API to be running.

To start the backend without watch mode, run `npm.cmd start` in `server/`.

## API collections

All collection endpoints support JSON CRUD at `/api/<collection>` and `/api/<collection>/:id`. List endpoints support `search`, `status`, `context`, `direction`, `type`, `frequency`, `read`, `company`, `bankAccount`, `from`, `to`, `sort`, `order`, and `limit` query parameters where relevant.

Collections: `profiles`, `responsibilities`, `categories`, `bills`, `companies`, `businesses`, `bank_accounts`, `transactions`, `important_dates`, `lists`, `reminders`, `notifications`, `activity_history`, `weekly_reviews`, `family_groups`, and `settings`.

Additional endpoints:

- `GET /api/health`
- `GET /api/dashboard` — computed planner and financial summaries
- `GET /api/calendar?from=YYYY-MM-DD&to=YYYY-MM-DD`
- `GET /api/finance/summary` — company- and account-wise transaction totals
- `GET /api/profile` and `PUT /api/profile` — default local planner profile
- `POST /api/notifications/read-all`

Recurring responsibilities, bills, transactions, and yearly important dates create future records according to their recurrence settings. `node-cron` checks scheduled reminders every minute and writes delivered reminders to the notifications collection. Due dates and reminder history are stored with MongoDB records; overdue state is calculated from date and status.

## Notes

- Client-side login is only a local demonstration feature and does not protect API data.
- Local accounts are saved in IndexedDB for this browser only; they do not sync across browsers or devices. There is no password recovery.
- Family groups are local demonstration data; no invitations or remote sharing are sent.
- The frontend fetches from `VITE_API_BASE_URL`, defaulting to `http://localhost:5000/api`. Copy `client/.env.example` to `client/.env` only if you need to override it.
