# SmartQ — AI-Powered Smart Queue Prediction & Management (MERN Stack)

[![Team](https://img.shields.io/badge/Team-SmartQ-indigo.svg)]()
[![MongoDB](https://img.shields.io/badge/Database-MongoDB%20%7C%20Mongoose-47A248.svg)]()
[![Express](https://img.shields.io/badge/Backend-Express.js%20%7C%20Node.js-000000.svg)]()
[![React](https://img.shields.io/badge/Frontend-React%2019%20%7C%20TypeScript%20%7C%20Tailwind-61DAFB.svg)]()

> **Smart Digital Queue-Management Platform Designed for Government Hospitals**  
> *"Join the queue remotely. Track your position. Know when your turn is near."*

---

## Project Concept

In public healthcare facilities across India, citizens routinely spend hours standing in crowded corridors waiting for outpatient consultations, diagnostics, and dispensaries. **SmartQ** eliminates physical waiting by providing a real-time, AI-predicted digital queue where citizens can join remotely, receive progressive notifications, and arrive precisely when their turn approaches.

###  The Two Main Portals

1. **Customer Portal (`/` or `/customer`)**:
   - Mobile-first interface for citizens on any smartphone or browser.
   - **Zero Friction**: No forced registrations or passwords.
   - **Streamlined 3-Step Journey (NO Department Selection Step)**:
     ```
     OPEN WEBSITE → SELECT HOSPITAL → SELECT SERVICE → GET DIGITAL TOKEN
     ```
   - Live Token Tracking (`/queue/:token`) with real-time WebSockets, dynamic AI wait time, queue sequence visualization, audio chimes, and browser/SMS alert abstractions.

2. **Admin Portal (`/admin`)**:
   - Authorized hospital administrators, medical superintendents, and counter operators.
   - Requires JWT authentication (`/admin/login`).
   - Live queue control with instant **CALL NEXT**, **Mark Served**, **Skip**, and **Recall** actions broadcast in real time over WebSockets to connected customers and dashboards.
   - Dynamic counter management, service configuration, staff role access control, analytics charts, and immutable audit logs.
   - Built-in **Live Demo Simulation Drawer** to simulate customer joins, queue calls, and completions on the fly.

---

##  Independent AI Waiting-Time Prediction Engine

The waiting time is estimated using an independent module (`backend/src/prediction/engine.js`) that incorporates:
- **Queue Depth**: Number of citizens waiting ahead.
- **Dynamic Service Rate**: Blended weighted average (70% empirical historical completions, 30% configured baseline).
- **Active Counter Concurrency**: Multi-counter concurrency scaling with handoff overhead modeling.
- **Queue Velocity / Momentum**: Recent throughput rate combined with analytical queue depth.
- **Peak Hospital Hour Coefficients**: Hourly clinical congestion factors.
- **Statistical Confidence Score**: Evaluated between `0.50` and `0.95`.

---

##  MERN Project Architecture

```
SmartQ/
├── backend/                     # Node.js + Express.js + Mongoose + WebSocket API Server
│   ├── src/
│   │   ├── config/              # Environment configuration (env.js) & MongoDB connection (db.js)
│   │   ├── controllers/         # Request handlers (auth, hospitals, services, customer, admin, demo)
│   │   ├── middleware/          # JWT auth, role guards, input validation, centralized error handler
│   │   ├── models/              # 12 Mongoose schemas + atomic numeric ID sequence counter
│   │   ├── notifications/       # Multi-channel notification service (SMS & Push abstractions)
│   │   ├── prediction/          # Decoupled AI waiting-time estimation engine (AI-SmartQ-v1.2)
│   │   ├── routes/              # Modular Express REST routers mounted under /api
│   │   ├── scripts/             # migrateFromSqlite.js (queue_vision.db -> MongoDB) & seedDemo.js
│   │   ├── services/            # QueueService, AnalyticsService, DemoService
│   │   ├── websocket/           # Real-time ws server (/ws/queues/:id, /ws/admin)
│   │   ├── app.js               # Express application setup (Helmet, CORS, Morgan, routes)
│   │   └── server.js            # HTTP + WebSocket server bootstrap & auto-migration/seed
│   ├── tests/                   # Node test suite using Supertest & mongodb-memory-server
│   ├── Dockerfile
│   └── package.json
├── frontend/                    # React 19 + TypeScript + Vite + Tailwind CSS v4
│   ├── src/
│   │   ├── api/                 # HTTP API client with JWT token management
│   │   ├── components/          # CustomerHeader, DemoSimulationDrawer
│   │   ├── contexts/            # AuthContext
│   │   ├── hooks/               # useQueueWebSocket, useAdminWebSocket
│   │   ├── layouts/             # AdminLayout with responsive sidebar
│   │   ├── pages/
│   │   │   ├── customer/        # CustomerHome, SelectHospital, SelectService, JoinQueue, TokenTracking, History
│   │   │   └── admin/           # Dashboard, Queues, LiveQueueControl, Counters, Services, Staff, Analytics, Audit
│   │   ├── types/               # Strict TypeScript interfaces
│   │   └── utils/               # Web Audio API chime synthesizer, browser notifications
│   ├── Dockerfile
│   ├── package.json
│   └── vite.config.ts
├── queue_vision.db              # Existing SQLite dataset (auto-migrated into MongoDB on first startup)
├── docker-compose.yml           # MongoDB 7 + Express Backend + Nginx/React Frontend
├── .env.example
├── package.json                 # Root workspace helper scripts
└── README.md
```

---

##  Quick Start & Local Execution

### Prerequisites
- **Node.js 22+** (built-in `node:sqlite` support for `queue_vision.db` migration) & **npm**
- **MongoDB 7+** (local `mongod`, MongoDB Atlas URI, or Docker)

### 1. One-Click Start (IDE, `npm start`, or Windows Launcher)

- **IDE Start Button**: Open **Run and Debug** (`Ctrl+Shift+D`) and click **Start SmartQ (Full Stack)** (`F5`).
- **One-Command CLI**:
  ```bash
  npm start
  ```
- **Windows Double-Click Launcher**: Run `Start-SmartQueue.bat` to start the Express backend (`http://127.0.0.1:8000`) and Vite React frontend (`http://localhost:5173`) together and open the browser automatically.

### 2. Environment Configuration

Copy `.env.example` to `.env` in `SmartQ/` and configure your MongoDB connection:

```bash
cp .env.example .env
```

Default `.env` values connect to `mongodb://127.0.0.1:27017/smartq` on port `8000` with `MIGRATE_FROM_SQLITE=true` and `DEMO_MODE=true`.

### 2. Install Dependencies

```bash
npm run install:all
```

*(Or install separately in `backend/` and `frontend/` with `npm install`.)*

### 3. Migrate Existing Data & Start Backend

```bash
# Optional: explicitly run SQLite -> MongoDB migration
npm run migrate:sqlite

# Start Express + WebSocket backend (runs on http://127.0.0.1:8000)
npm run dev:server
```

> **Note**: On startup, if the MongoDB database is empty and `MIGRATE_FROM_SQLITE=true`, the server automatically imports all existing records from `queue_vision.db` while preserving numeric IDs, relationships, and password hashes, and ensures demo seed data is ready when `DEMO_MODE=true`.

### 4. Start React Frontend

In a separate terminal:

```bash
npm run dev:client
```

Open `http://localhost:5173` in your browser.

---

##  Automated Testing & Frontend Build Verification

Run the automated MERN backend test suite (uses `mongodb-memory-server` + `supertest` + `ws`):

```bash
npm test
```

Verify the React TypeScript frontend compiles cleanly:

```bash
npm run lint:client
npm run build:client
```

---

##  Demo Credentials & Demonstration Guide

### Admin Portal Credentials
- **URL**: `http://localhost:5173/admin/login`
- **Email**: `admin@smartq.gov.in`
- **Password**: `AdminPassword123!`
- *(Click the "Demo Presentation Credentials" card on the login screen to autofill)*

### Live Interactive Flow to Demonstrate:
1. **Open Customer Window**: Go to `http://localhost:5173`.
2. **Follow 3 Steps**: Click **JOIN QUEUE** → Select **Government General Hospital** → Select **OPD Registration** → Click **GET DIGITAL TOKEN**.
3. **Inspect Digital Token Screen (`/queue/:token`)**: View live queue position, people ahead, AI predicted wait time with confidence score, and now-serving token.
4. **Open Admin Console**: Go to `http://localhost:5173/admin/queues/1` and click **CALL NEXT CUSTOMER** to trigger live WebSocket updates and audio chimes.

---

##  Docker Deployment

Launch the complete MERN stack (MongoDB 7 + Express/Node + Nginx/React):

```bash
docker-compose up --build -d
docker-compose ps
```

- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:8000/api/health`

---

##  Security & Privacy

- **JWT Authentication** (`HS256`) with configurable token expiry.
- **Bcrypt Password Hashing** via `bcryptjs` (compatible with existing `$2b$` hashes).
- **HTTP Security Headers** via `helmet` and configurable `cors`.
- **Role-Based Access Control** (`SUPER_ADMIN`, `HOSPITAL_ADMIN`, `QUEUE_STAFF`).
- **Full Administrative Audit Trail** in MongoDB `audit_logs` collection.

---

##  SmartQ
AI-Powered Smart Queue Prediction & Management.
