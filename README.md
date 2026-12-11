# Roomate

A web app to organise life in a shared flat: one weekly planner for **outings** (party, groceries, ski trip…) and **household chores** (dishes, bins, bathroom…) that can be assigned and checked off.

There is no public sign-up: an administrator account, defined in `.env`, creates the roommates' accounts.

## Tech stack

| Layer | Technologies |
|-|-|
| Front-end | Vue 3 (Options API), Vite, Vue Router, Bootstrap 5, Bootstrap Icons, native `fetch` |
| Back-end | Node.js, Express 5 (ES modules), Sequelize 6, JWT (`jsonwebtoken`), `bcrypt` |
| Database | MySQL 8.4 running in Docker Compose |

```
.
├── compose.yaml     # MySQL container
├── .env.example     # configuration template
├── backend/         # REST API (Express + Sequelize)
└── frontend/        # Vue 3 app (Vite)
```

## Requirements

- [Node.js](https://nodejs.org/) **22.18 or newer**
- [Docker](https://docs.docker.com/get-docker/) with Docker Compose

## Installation

### 1. Configuration

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env
```

Edit `.env` and change at least the passwords, `JWT_SECRET` and `ADMIN_PASSWORD`.

### 2. Database

```bash
docker compose up -d
docker compose ps        # wait until "db" is healthy
```

### 3. Back-end (terminal 1)

```bash
cd backend
npm install
npm run seed:demo        # optional: demo roommates and a week of events
npm run dev              # API on http://localhost:3000/api
```

On startup, the server creates the tables and the admin account from `.env`.

### 4. Front-end (terminal 2)

```bash
cd frontend
npm install
npm run dev              # app on http://localhost:5173
```

Open **http://localhost:5173**. The front-end reaches the API through the Vite proxy (`/api`), so no CORS setup is needed.

## Accounts

| Account | Username | Password |
|-|-|-|
| Administrator | `ADMIN_USERNAME` from `.env` (default `admin`) | `ADMIN_PASSWORD` from `.env` |
| Demo roommates (after `npm run seed:demo`) | `alice`, `bastien`, `chloe` | `roomate123` |

## Useful commands

| Command | Where | Description |
|-|-|-|
| `npm run dev` | `backend/` | API with auto-reload (nodemon) |
| `npm run seed:demo` | `backend/` | Reset the demo data |
| `npm run build` | `frontend/` | Production build in `frontend/dist` |
| `docker compose down` | root | Stop MySQL (data is kept) |
| `docker compose down -v` | root | Stop MySQL and delete the data |

The API routes can be tried with `backend/requests.http` (VS Code "REST Client" extension).
