# Incident Context Hub

Turns a flood of system alerts into one clear incident, with the facts needed to fix it.

![An incident with its ranked context summary, details and timeline](screenshots/incident-detail.png)

**Contents:** [The problem](#the-problem) · [How it works](#how-it-works) · [Features](#features) ·
[Technologies](#technologies) · [Architecture](#architecture) · [Setup and run](#setup-and-run) ·
[Screenshots](#screenshots) · [Engineering decisions](#engineering-decisions) ·
[Testing](#testing) · [Bugs](#bugs-found-and-fixed) · [Limitations](#known-limitations) ·
[AI development experience](#ai-development-experience)

## The problem

An online shop's payment page slows down on a busy evening. Within a couple of minutes the
monitoring system sends 40 warnings about it. The engineer on duty has to work out that all 40 are
one problem, find who owns the payment system, and check whether anything changed recently.

This app does that sorting for them. All data in it is simulated.

## How it works

1. **Alerts arrive.** Monitoring tools send each warning to the app.
2. **Repeats are grouped.** Warnings about the same problem become one _incident_.
3. **Someone is told.** The service owner is assigned. If nobody responds in time, it passes to the
   next person on the _on-call_ list (the people taking turns to handle problems).
4. **The facts are gathered.** A short, ranked summary shows who to contact, what to do first and
   what changed, ready to read or to paste into an AI assistant.

## Features

| What it does | Why it matters |
| --- | --- |
| Groups repeated alerts into one incident | One problem to work on instead of dozens of messages |
| Ignores an alert that is delivered twice | Counts stay correct |
| Tracks each incident: open, acknowledged, resolved | Everyone can see who is handling what |
| Keeps a history that is only ever added to | A record of what happened and when |
| Escalates when nobody responds | Problems do not sit unnoticed |
| Builds a ranked summary with a reason for each line | The most useful facts come first |
| Lists each service with its owner, _runbook_ (first-aid checklist) and dependencies | Shows what else a failure may affect |
| Two sign-in roles: admin and responder | Only admins can change services or add users |
| Works on phone screens | Usable away from a desk |

## Technologies

| Area | Used |
| --- | --- |
| Frontend | React 19, Vite, React Router, axios, CSS modules, IBM Plex Sans (bundled) |
| Backend | Node.js 22+, Express 5, Zod (input checking), node-cron (timed jobs), pino (logs) |
| Database | MongoDB with Mongoose 8 |
| Security | JSON Web Tokens (signed sign-in passes), bcryptjs (password hashing), helmet, CORS allowlist, rate limits |
| Testing | Jest, Supertest, mongodb-memory-server, React Testing Library |

## Architecture

```mermaid
flowchart LR
  M[Monitoring tool or simulator] -->|webhook| A[Express API]
  W[React web app] -->|/api/v1| A
  A --> D[(MongoDB)]
  J[Escalation job] --> D
  A -.starts.-> J
```

A _webhook_ is a web address that another system sends messages to. The server is layered:
`routes` receive requests, `controllers` translate them, `services` hold the rules and `models`
talk to the database.

```
incident-context-hub/
├── client/
│   ├── src/          pages, components, hooks, context, api, styles
│   └── tests/
├── server/
│   ├── src/
│   │   ├── routes/  controllers/  services/  models/
│   │   ├── middleware/  validators/  utils/  config/  jobs/
│   │   ├── app.js       the Express app
│   │   └── server.js    database, escalation job, start and stop
│   ├── scripts/      seed.js, simulate.js
│   └── tests/        unit, integration, helpers
├── screenshots/
└── docker-compose.yml
```

<details>
<summary>API endpoints</summary>

All paths start with `/api/v1`. Success returns `{ data, meta? }`. Errors return
`{ error: { code, message, details?, requestId } }`.

| Method and path | Who can call it |
| --- | --- |
| `GET /health` | anyone |
| `POST /auth/register` | anyone for the very first account, then admins |
| `POST /auth/login` | anyone |
| `GET /auth/me` | signed in |
| `POST /webhooks/alerts` | sender with the `X-Webhook-Secret` header |
| `GET /incidents`, `GET /incidents/:id`, `GET /incidents/:id/context` | signed in |
| `POST /incidents/:id/acknowledge`, `/resolve`, `/notes` | admin, responder |
| `GET /services`, `GET /services/:id`, `GET /services/:id/impact` | signed in |
| `POST /services`, `PATCH /services/:id` | admin |
| `POST /deploys` | webhook secret or signed in |
| `GET /deploys` | signed in |

Example alert:

```json
{
  "serviceName": "payments-api",
  "alertName": "PaymentsHighLatency",
  "severity": "high",
  "summary": "p99 latency above 2s",
  "externalId": "abc-1",
  "labels": { "env": "prod", "region": "ap-south-1" }
}
```

</details>

## Setup and run

You need Node.js 22 or newer and a MongoDB database (MongoDB Atlas or a local install).

```sh
git clone https://github.com/RajK17/incident-context-hub.git
cd incident-context-hub
npm run setup
cp server/.env.example server/.env
```

Edit `server/.env`. Set `MONGO_URI`, and give `JWT_SECRET` and `WEBHOOK_SECRET` their own random
values. This command prints one:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

<details>
<summary>All environment variables</summary>

| Variable | Default | Purpose |
| --- | --- | --- |
| `MONGO_URI` | required | Database connection string |
| `JWT_SECRET` | required, 32+ characters | Signs sign-in tokens |
| `WEBHOOK_SECRET` | required, 16+ characters | Shared secret for alert senders |
| `NODE_ENV` | `development` | `production` blocks seeding |
| `PORT` | `4000` | API port |
| `JWT_EXPIRES_IN` | `15m` | How long a sign-in lasts |
| `ESCALATION_AFTER_MINUTES` | `15` | Wait before escalating |
| `ESCALATION_SWEEP_SECONDS` | `30` | How often to check (1 to 59) |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed web app address, also used in runbook links |
| `CONTEXT_TOKEN_BUDGET` | `1500` | Size limit of the summary |

Optional, set in the shell: `SEED_PASSWORD`, `VISITOR_PASSWORD`, `API_URL` (simulator target) and
`API_PROXY` (where the web dev server forwards API calls).

</details>

Load the demo data, then start the API and web app:

```sh
npm run seed    # deletes this app's data first; refuses to run in production
npm run dev     # API on port 4000, web app on http://localhost:5173
```

In a second terminal, send a burst of simulated alerts:

```sh
npm run simulate -- --scenario=payments-latency --duration=120
```

It sends 46 alerts: 40 about one payments problem, 5 unrelated ones and 1 repeat.

Check the code:

```sh
npm test
npm run lint
```

<details>
<summary>Demo sign-ins (local demo data only)</summary>

| Name | Email | Password | Role |
| --- | --- | --- | --- |
| Rajwardhan Kadam | `rajwardhan@example.com` | `Demo-pass-123` | admin |
| Priya Nair | `admin@example.com` | `Demo-pass-123` | admin |
| Rita Sharma | `rita@example.com` | `Demo-pass-123` | responder |
| Sameer Patil | `sam@example.com` | `Demo-pass-123` | responder |
| Guest Visitor | `visitor@example.com` | `Visitor-pass-2026` | responder |

These passwords are public. Set `SEED_PASSWORD` and `VISITOR_PASSWORD` before seeding any copy
that other people can reach. The sign-in page shows the visitor login, so change
`client/src/pages/Login.jsx` too.

</details>

<details>
<summary>Run with Docker Compose instead</summary>

Fill in `server/.env` as above first. Compose uses its own MongoDB, so `MONGO_URI` is replaced.

```sh
docker compose up --build
docker compose exec api node scripts/seed.js
```

The web app is then on http://localhost:8080.

</details>

## Screenshots

The incident page is shown at the top of this file.

**Incident list:** all incidents with severity, status and alert count.

![Incident list](screenshots/incidents.png)

**Services:** each service with its owner, runbook and dependencies.

![Services](screenshots/services.png)

**Runbook:** first steps for the person on call.

![Runbook](screenshots/runbook.png)

**Sign in:** with the demo visitor login shown.

![Sign in](screenshots/login.png)

**On a phone:** table rows stack into labelled blocks.

<img src="screenshots/phone.png" alt="Incident list on a phone" width="300">

## Engineering decisions

### Duplicate incidents under concurrency

- **Problem:** identical alerts can arrive at the same instant, and each request may try to create
  an incident.
- **Choice:** each alert gets a _fingerprint_, a short code made from the service, alert name,
  environment and region. A database rule (a partial unique index) allows only one active incident
  per fingerprint, and one atomic "update or create" operation is used. A request that loses the
  race retries once and attaches to the winner. An alert carrying an `externalId` is saved first,
  so a redelivery is recognised.
- **Trade-off:** there are no database transactions. A crash midway can leave an alert without an
  incident, or count a retried alert twice.

### State transitions

- **Problem:** two people may acknowledge or resolve the same incident at once.
- **Choice:** one table lists the legal changes. The update applies only if the status is still
  the one that was read (compare-and-set). Otherwise the API answers `409 INVALID_TRANSITION`.
- **Trade-off:** the person who loses has to look at the new state and try again.

### Context ranking

- **Problem:** the records around an incident are too long to read or to give an AI assistant.
- **Choice:** each fact is scored for how recent it is, how close its service is and how severe it
  is, with a bonus for a release in the 30 minutes before the first alert. The incident, owner and
  runbook are always included. The rest are added from the highest score until the budget is full.
  The budget is counted in _tokens_, the units AI models measure text in.
- **Trade-off:** the weights are chosen by hand and have not been tested against real incidents.
  Tokens are estimated as characters divided by 4.

<details>
<summary>The scoring formula</summary>

`score = exp(-ageMinutes / 60) + proximity + severityRank / 4 + deployBonus`

Proximity is 1.0 for the failing service, 0.6 one step away and 0.3 two steps away. Severity rank
is 1 (low) to 4 (critical). The deploy bonus is 1.5. All values are in
`server/src/services/context.weights.js`.

</details>

## Testing

Results of `npm test` and `npm run lint`:

| Check | Result |
| --- | --- |
| Server tests | 66 passed (12 suites) |
| Web app tests | 5 passed (2 suites) |
| Coverage of `server/src/services` | 98.3% of lines, 85.8% of branches |
| Lint and formatting | no problems |

The test run fails if service coverage drops below 70%.

<details>
<summary>What is covered</summary>

- **Unit:** fingerprint, every status pair, escalation target, scoring and budget, dependency
  cycles, environment checks.
- **Integration, against a temporary in-memory database:** alert validation, 25 identical alerts
  sent in parallel, parallel redelivery, concurrent status changes, escalation run twice, sign-in
  and roles, summary formats.
- **Web app:** incident list, disabled actions, undoing a refused acknowledge, summary refresh,
  confirmation after saving a service.

</details>

## Bugs found and fixed

| Bug | How it was found | Fix |
| --- | --- | --- |
| Status changes failed unless other code had already loaded the `User` model | A test threw `MissingSchemaError` | The incident service now imports the model |
| The summary table showed old data after acknowledging | Code review, then a failing test | It reloads when the history grows |
| Old incidents listed releases made long afterwards | Code review, with a failing test written first | The search now stops at the incident's last alert |

## Known limitations

- All data is simulated. There are no Slack, paging or cloud integrations.
- The app is not hosted online; it runs locally.
- No database transactions (see the first engineering decision).
- Escalation runs inside the API process. Running several copies would need a queue or a lock.
- Two admins editing dependencies at the same moment could create a loop.
- Two simultaneous first registrations could both become admin.
- The sign-in token is kept in browser storage, where an injected script could read it.
- The summary reads at most 1000 alerts per incident.
- Alert text comes from outside. An AI assistant reading the summary should treat it as data, not
  as instructions.

## AI development experience

### Code0 tasks

1. **Trace the alert flow.** How does an alert become an incident? Name the files involved in order.
2. **Understand duplicate protection.** How does `server/src/services/ingest.service.js` stop two
   identical alerts creating two incidents?
3. **Security review.** Review `server/src/middleware` for security problems and show the file and
   line for each.
