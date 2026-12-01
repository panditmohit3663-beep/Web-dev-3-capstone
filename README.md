# SyllabusTrack — Syllabus Coverage & Exam Revision Tracker

Full-stack MERN application built with separate `backend/` and `frontend/` folders, connected to MongoDB Atlas.

## Tech Stack
- **Backend (`backend/`)**: Express 5, Mongoose 9, dotenv, bcrypt, jsonwebtoken, cors
- **Frontend (`frontend/`)**: React 19, react-router-dom, Fetch API, Context API, plain CSS

## Project Structure
```text
.
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   ├── middleware/authMiddleware.js
│   ├── models/
│   ├── routes/
│   ├── utils/scheduleUtils.js
│   ├── app.js
│   ├── server.js
│   ├── seed.js
│   ├── .env.example
│   ├── .gitignore
│   └── package.json
├── frontend/
│   └── ...
├── render.yaml
└── README.md
```

## Running Locally

### 1. Backend
```bash
cd backend
npm install
npm run seed   # Optional: seeds sample HOD, Teacher, Student, Subjects, Topics, and Progress
npm run dev    # Runs on http://localhost:5001
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev    # Runs on http://localhost:5173 (proxies /api -> http://localhost:5001)
```

## Deploying Backend on Render

You can either deploy using [render.yaml](render.yaml) (Render Blueprint) or configure a **Web Service** manually in the Render Dashboard with:
- **Root Directory**: `backend`
- **Environment**: `Node`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Health Check Path**: `/api/health`

### Required Render Environment Variables
- `MONGO_URI`: Your MongoDB Atlas connection string (including database name, e.g. `.../syllabustrack?retryWrites=true&w=majority`)
- `JWT_ACCESS_SECRET`: Random secret string
- `JWT_REFRESH_SECRET`: Random secret string
- `JWT_ACCESS_EXPIRES_IN`: `15m`
- `JWT_REFRESH_EXPIRES_IN`: `7d`
- `CLIENT_ORIGIN`: Your deployed frontend URL (e.g. `https://your-frontend.onrender.com` or `*` for initial testing; comma-separated supported)

> **MongoDB Atlas Network Access**: When deploying to Render, make sure MongoDB Atlas Network Access allows Render's outbound IPs (or `0.0.0.0/0` for dynamic Render free-tier IPs).

## Demo Accounts (from `npm run seed`)
- **HOD**: `hod@syllabustrack.edu` / `password123`
- **Teacher**: `teacher@syllabustrack.edu` / `password123`
- **Student**: `student@syllabustrack.edu` / `password123`
