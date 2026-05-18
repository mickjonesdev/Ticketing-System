# Ticketing System

A full-stack ticket management application for clients, project managers, developers, and administrators. The app helps teams create tickets, assign developers, track status changes, manage projects, add comments, view notifications, and generate reports.

## Features

- Role-based user flow for admin, client, client POC, project manager, and developer users
- Ticket creation with priority, status, project, assignee, privacy, requester, and attachment support
- Project and client management
- Comments and activity history for ticket updates
- Notification read/unread tracking
- Dashboard, reports, custom reports, and admin screens
- MongoDB-backed API with seed support for demo data

## Tech Stack

### Frontend

- React 19
- TypeScript
- Vite
- Tailwind CSS
- Recharts
- Lucide React
- Google GenAI integration for custom reports

### Backend

- Node.js 20+
- Express
- MongoDB with Mongoose
- CORS
- dotenv

## Project Structure

```text
ticket-app/
├── backend/
│   ├── models/
│   │   └── Schema.js
│   ├── routes/
│   │   └── api.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   ├── store.tsx
│   │   └── types.ts
│   ├── package.json
│   └── vite.config.ts
├── .gitignore
└── README.md
```

## Requirements

- Node.js 20 or newer
- npm
- MongoDB running locally or a MongoDB connection string

The project includes `.nvmrc` files, so if you use `nvm` you can run:

```bash
nvm use
```

## Environment Variables

Create environment files locally. These files are ignored by git.

### Backend

Create `backend/.env`:

```env
PORT=3001
MONGODB_URI=mongodb://localhost:27017/ticket-app
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

### Frontend

Create `frontend/.env.local`:

```env
VITE_API_URL=https://ticketing.marbu.in
GEMINI_API_KEY=your_google_gemini_api_key
```

`VITE_API_URL` is optional for local development because the frontend defaults to `https://ticketing.marbu.in`.

## Installation

Install backend dependencies:

```bash
cd backend
npm install
```

Install frontend dependencies:

```bash
cd ../frontend
npm install
```

## Running Locally

Start MongoDB first, then run the backend:

```bash
cd backend
npm run dev
```

The backend runs on `https://ticketing.marbu.in` by default.

In another terminal, start the frontend:

```bash
cd frontend
npm run dev
```

The frontend runs on `http://localhost:3000`.

## API Overview

The backend exposes API routes under `/api`:

- `GET /api/users`
- `POST /api/users`
- `PUT /api/users/:userId`
- `GET /api/projects`
- `POST /api/projects`
- `GET /api/tickets`
- `POST /api/tickets`
- `PATCH /api/tickets/:id`
- `GET /api/comments`
- `POST /api/comments`
- `GET /api/activities`
- `POST /api/activities`
- `GET /api/notifications`
- `PATCH /api/notifications/:id/read`
- `POST /api/notifications/read-all`
- `POST /api/seed`

Health check:

```text
GET /health
```

## Demo Data

The frontend contains mock users, projects, tickets, comments, activities, and notifications. The backend also provides a seed endpoint at `POST /api/seed` that can reset and insert data into MongoDB.

Default demo login users are defined in `frontend/src/store.tsx`. Example:

```text
admin@ticketing.com / password123
```

## Build

Build the frontend for production:

```bash
cd frontend
npm run build
```

Run the backend in production mode:

```bash
cd backend
npm start
```

## Notes

- Do not commit `.env`, `.env.local`, `node_modules`, or `dist` folders.
- Passwords in the demo data are plain text and should be replaced with secure authentication before production use.
- Configure `CORS_ORIGINS` with the deployed frontend URL before deploying the backend.
