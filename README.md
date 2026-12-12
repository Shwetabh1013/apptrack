# AppTrack: job application tracker (MERN)

A full-stack web app for tracking job and internship applications: where you applied, what stage each one is at, and which ones need a follow-up.

## 1. Problem and description

During placement season, students apply to dozens of companies through job portals, email and referrals. Most keep track in a spreadsheet or in their head, and things slip. They forget which role they applied for, miss follow-up dates, and can't tell how many applications are getting responses.

AppTrack keeps every application in one place. You record the company, role, status, dates and notes, then move each application through a pipeline: Wishlist → Applied → Online Assessment → Interview → Offer or Rejected. The dashboard shows your response rate and flags follow-ups that are due.

## 2. Features

| Feature | Details |
|---|---|
| Create, edit and delete applications | Company, role, status, job type, location, job URL, applied date, follow-up date, notes |
| Quick status change | Change the status straight from the list without opening the form |
| Dashboard stats | Total tracked, response rate (% of submitted applications that reached OA, Interview or Offer), follow-ups due, count per status |
| Follow-up reminders | Overdue follow-ups on open applications get a "Due" badge |
| Search | Case-insensitive search across company, role and location, debounced by 300 ms |
| Filter and sort | Filter by status from the dropdown or by clicking a status chip; sort by newest, oldest, company name or follow-up date |
| Pagination | Server-side, 10 per page |
| Duplicate protection | The same company and role can't be added twice (case-insensitive); the API returns 409 |
| Validation | On the client for instant feedback and on the server (express-validator and the Mongoose schema). Server field errors show up next to the matching input |
| Error handling | One JSON error format for every endpoint; readable messages in the UI for network failures, validation errors and 404s, with a retry button |

### User workflows
1. Add an application: click *+ Add application*, fill in the form and save. It appears in the list and the stats update.
2. Track progress: change the status dropdown in the row as you move through rounds.
3. Follow up: set a follow-up date. Once it passes, the row and the "Follow-ups due" card highlight it.
4. Find things: search by company, role or location, or click a status chip to filter.
5. Clean up: delete an application after confirming in a dialog.

## 3. Technologies used

| Layer | Tech |
|---|---|
| Frontend | React 19, Vite, plain CSS |
| Backend | Node.js, Express 5 |
| Database | MongoDB with Mongoose 9 |
| Validation | express-validator (requests), Mongoose schema validators (data) |
| Testing | Jest, Supertest and mongodb-memory-server (API); Vitest and React Testing Library (UI) |
| Tooling | nodemon, concurrently, dotenv, morgan, Code0 VS Code extension (AI assistant) |

## 4. Architecture

```
┌────────────────────┐   HTTP/JSON    ┌──────────────────────────────────────────┐    Mongoose   ┌──────────┐
│  React (Vite)      │ ─────────────▶ │  Express API                             │ ────────────▶ │ MongoDB  │
│                    │  /api/...      │  routes → validators → controllers       │               │          │
│  App.jsx (state)   │ ◀───────────── │        ↘ errorHandler (single JSON shape)│ ◀──────────── │ apps     │
│  hooks/ api/       │  {success,data}│                                          │               │          │
└────────────────────┘                └──────────────────────────────────────────┘               └──────────┘
```

Request flow for `POST /api/applications`:
`route` → `express-validator rules` → `validate` middleware (400 if invalid) → `controller` (whitelists fields, checks for duplicates) → `Mongoose model` (schema validation, save) → JSON response. Any error thrown along the way goes to the central `errorHandler`, which picks the status code.

### Folder structure

```
apptrack/
├── server/
│   ├── src/
│   │   ├── app.js                  # Express app (exported for tests)
│   │   ├── server.js               # Connects DB, starts server, graceful shutdown
│   │   ├── seed.js                 # Sample data
│   │   ├── config/db.js
│   │   ├── models/Application.js   # Schema, enums, cross-field validation, index
│   │   ├── validators/             # express-validator rules
│   │   ├── controllers/            # Business logic
│   │   ├── routes/                 # URL → middleware → controller
│   │   ├── middleware/             # validate, notFound, errorHandler
│   │   └── utils/ApiError.js
│   └── tests/
│       ├── unit/                   # Run without a database
│       └── integration/            # Full CRUD against in-memory MongoDB
└── client/
    └── src/
        ├── App.jsx                 # Page state, modals, handlers
        ├── api/client.js           # fetch wrapper + ApiError
        ├── hooks/                  # useApplications (data + race-condition guard), useDebounce
        ├── components/             # StatsBar, Toolbar, ApplicationList, ApplicationForm, Modal, Pagination
        ├── utils/                  # constants, date formatting, form validation
        └── __tests__/
```

### API reference

Every response is either `{ success: true, data, meta? }` or `{ success: false, error: { message, details? } }`.

| Method | Endpoint | Description | Success | Errors |
|---|---|---|---|---|
| GET | `/api/health` | API and DB status | 200 | 503 if DB down |
| GET | `/api/applications?status=&search=&sort=&page=&limit=` | List with filter, search, sort and pagination | 200 | 400 bad query |
| GET | `/api/applications/stats` | Counts per status, response rate, follow-ups due | 200 | |
| GET | `/api/applications/:id` | One application | 200 | 400 bad id, 404 |
| POST | `/api/applications` | Create | 201 | 400, 409 duplicate |
| PATCH | `/api/applications/:id` | Partial update | 200 | 400, 404, 409 |
| DELETE | `/api/applications/:id` | Delete | 200 | 400, 404 |

`sort` is one of `newest`, `oldest`, `company` or `followUp`. `limit` is 1 to 100 (default 20).

### Design decisions
- Validation happens twice. express-validator rejects bad requests early with per-field messages, and the Mongoose schema checks again before saving, so data written some other way (the seed script, for example) is still valid.
- Updates use `findById` + `save()` instead of `findByIdAndUpdate`, because `save()` runs the full schema validation, including the cross-field rule that the follow-up date can't be before the applied date.
- The controller whitelists the fields a client may set, so a request can't overwrite `_id`, `createdAt` and so on (mass assignment).
- Search input is regex-escaped. `C++` matches literally, and users can't send expensive patterns (ReDoS).
- Express 5 forwards errors from async handlers to the error middleware on its own, so the controllers have no try/catch.
- `useApplications` ignores stale responses: if the filters change quickly, only the latest request updates the UI.
- `app.js` builds the app without listening on a port, so Supertest can call it directly.

## 5. Setup and installation

Prerequisites: Node.js 18+ and MongoDB (local install, Docker, or a free MongoDB Atlas cluster).

```bash
git clone https://github.com/Shwetabh1013/apptrack.git
cd apptrack
npm run install:all            # installs root, server and client dependencies

cp server/.env.example server/.env
# edit server/.env and set MONGO_URI to your MongoDB connection string
```

I used a free MongoDB Atlas (M0) cluster:
`MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/apptrack`

> The API runs on port **5050**. On macOS, port 5000 belongs to the AirPlay Receiver, which answers API calls with `403 Forbidden` (see *Bugs found and fixed*).

To run MongoDB locally with Docker instead:
```bash
docker run -d --name apptrack-mongo -p 27017:27017 mongo:7
```

## 6. Running the app

```bash
npm run seed     # optional: load 6 sample applications
npm run dev      # starts API on :5050 and React on :5173
```
Open http://localhost:5173.

To run them separately: `cd server && npm run dev`, and `cd client && npm run dev`.

### Running tests
```bash
cd server && npm test        # unit + integration (API ↔ MongoDB)
cd client && npm test        # UI workflows + utilities
```
The integration tests need a MongoDB. Point them at a separate test database with `MONGO_TEST_URI`. They empty their database, so never use your real one:

```bash
cd server
# reuses the URI from .env but with an "apptrack_test" database
MONGO_TEST_URI="$(grep ^MONGO_URI= .env | cut -d= -f2-)_test" npm test
```

On my machine this gives **3 suites, 34/34 tests passing** against MongoDB Atlas.

Without `MONGO_TEST_URI`, the tests fall back to `mongodb-memory-server`. That failed on my setup (see *Known limitations*), so the Atlas route is the one I document.

### What is tested
| Suite | Covers |
|---|---|
| `server/tests/unit/model.test.js` | Required fields, enums, URL rule, follow-up ≥ applied date, trimming, defaults |
| `server/tests/unit/requestValidation.test.js` | 400s for missing or invalid fields, bad ids, bad query params, empty PATCH, malformed JSON; 404 route; regex escaping |
| `server/tests/integration/applications.test.js` | Full CRUD persisted in MongoDB, field whitelisting, duplicate 409 (on create and on rename), filter, search (including special characters), sort, pagination, stats and follow-ups due, clearing a follow-up with `null`, invalid update not saved, delete then 404 |
| `client/src/__tests__/App.test.jsx` | Loading and rendering the list, client validation blocking submit, the add flow, a server 409 shown in the form, delete with confirmation, the server-down message |
| `client/src/__tests__/utils.test.js` | Form validation, follow-up-due logic, date formatting |

### Bugs found and fixed
- Every API call failed with `Request failed (403)` when I first ran the app locally. The API was on port 5000, which macOS reserves for the AirPlay Receiver. The Vite dev proxy sent `/api` calls to `localhost:5000`, AirPlay answered instead of Express, and every request got a 403. I moved the API to port 5050 (`server/.env`, `server/.env.example`, `client/vite.config.js`).
- The project was picked up by the wrong Git repository. Its parent folder was itself a Git repo, so VS Code and Code0 showed 10K+ unrelated changes and Code0 flagged the folder. `git rev-parse --show-toplevel` confirmed it, and `git init` inside the project gave it its own repository.
- Changing a filter sent two requests. Resetting the page in a `useEffect` fired one request with the old page and then another with page 1. The page now resets inside the filter handlers, so React batches both updates into one request.
- The form's default date was wrong in India before 5:30 AM, because `new Date().toISOString()` returns the UTC date. The form now builds today's date from local time.
- UI tests leaked DOM between tests. Vitest doesn't clean up React Testing Library automatically without globals, so `setupTests.js` now calls `cleanup`.

## 7. Screenshots and demo

[Demo video on Google Drive](https://drive.google.com/file/d/1QnQ6sUzgAu1qCM7vgUU6NpElYruM51X_/view?usp=sharing) (35 s): adding an application, changing a status from the list, editing, and deleting with confirmation, running against MongoDB Atlas.

![Dashboard](docs/screenshots/dashboard.png)

## 8. AI development experience: Code0

I used the Code0 (CodeZero AI IDE) VS Code extension with its free OpenRouter model, mostly for debugging and for understanding the codebase. I also tried its Git client for the commits. I checked everything it told me against the code or by running the tests.

What worked well: Code0 reads the repository before it answers. When I asked how a request flows through the app, it opened the right files and named the right functions. It also traced a test error into the MongoDB driver's source, which I wouldn't have known where to look for.

Where it fell short:
- While investigating the test failure, it kept re-running the same shell command for over 10 minutes (8,000+ log entries) and never reached a conclusion. I stopped it and finished the diagnosis myself (task 1).
- That session used up the free tier's daily limit of 50 requests, so after the second question I only used Code0's non-AI features. The second question was narrow and read-only ("without running any commands…"), and it came back in 22 seconds.
- Code0 warned that the project folder wasn't its own repository. Following that up is how I found the nested Git repository problem (see *Bugs found and fixed*).

## 9. Specific tasks where I used Code0

| # | Task | How Code0 helped | What I verified myself | Outcome |
|---|---|---|---|---|
| 1 | Debugging the integration tests: all 19 DB tests failed with `MongooseServerSelectionError: Missing required sub-document 'driver' in the client metadata document` | Traced the error from `tests/helpers/db.js` into Mongoose's `connection.js` and the MongoDB driver's `client_metadata.js` and `resolveConfig.js`, which put the failure in the driver's connection handshake | All unit tests passed and only tests that connect to the database failed, so the problem was at connection time. I then ran the same integration suite against a real MongoDB Atlas database through `MONGO_TEST_URI`, and all 34 tests passed | The application code works. The failure comes from a compatibility problem between the MongoDB binary that `mongodb-memory-server` downloads and the newer driver in Mongoose 9. I documented the Atlas test setup and listed this under Known limitations |
| 2 | Understanding the request flow for `POST /api/applications` | I asked a read-only question. It traced route → `createRules` → `validate` → `createApplication` → Mongoose model → `errorHandler` and named the file for each step ([screenshot 1](docs/screenshots/code0-request-flow-1.png), [screenshot 2](docs/screenshots/code0-request-flow-2.png)) | Opened each file it named and checked each claim: field whitelisting, the 409 on case-insensitive duplicates, schema re-validation and the error response shape. All five points were correct | Confirmed the layers are split the way I intended; the Architecture section uses this flow |
| 3 | Committing with Code0's Git Tree | Opened Git Tree to stage and commit the project | Before committing I checked which repository it was showing: the parent folder's repository (my whole home folder, 71 unrelated files such as `.DS_Store`), and its repository picker said no repositories were indexed, so it couldn't switch to `apptrack` | I didn't commit from Code0. I made the commits from the terminal, after checking with `git check-ignore` that `.env` (database password) and `node_modules` are excluded |

## Known limitations

- No authentication. It's a single-user app, and anyone who can reach the API can read or change data. The next step would be JWT auth with a `userId` on each application.
- The duplicate check runs in the application, so two identical requests at the same moment could both get through. A unique compound index with case-insensitive collation would enforce it in the database.
- Search uses regex. That's fine at personal scale, but substring regex can't use an index; a MongoDB text index or Atlas Search would scale better.
- Dates are stored as UTC midnight, with no time of day.
- There are no email or push reminders. Follow-ups are only highlighted in the UI.
- `mongodb-memory-server` didn't work on my setup: the MongoDB binary it downloaded rejected the connection handshake from the driver in Mongoose 9 (task 1). The integration tests run against a separate Atlas test database instead (`MONGO_TEST_URI`). Pinning a compatible MongoDB binary version for the in-memory server would fix this.
- UI tests mock `fetch`. I tested the full browser-to-database path by hand (see the demo video); Playwright or Cypress end-to-end tests would be the next addition.
- Not deployed; it runs locally.

## Author
Shwetabh · B.Tech CSE (AI/ML), Manipal University Jaipur · [GitHub](https://github.com/Shwetabh1013) · [LinkedIn](https://linkedin.com/in/shwetabh-sinha/)
