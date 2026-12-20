# Orbit International Hotel — Hospitality Management System

A full-stack luxury hospitality management platform built with **React, Tailwind CSS, Recharts, Node.js, Express, MongoDB (Mongoose), Socket.IO, and PDFKit**.

## Key Capabilities

### 1. Six Role-Based Portals & Granular RBAC
- **Super Admin** (`superadmin@orbithotel.com`): Full governance, role permission matrix, analytics, staff, financials, audit logs.
- **Hotel Manager** (`manager@orbithotel.com`): Executive dashboard, rooms & categories, reservations, staff management, reports, reviews.
- **Receptionist** (`reception@orbithotel.com`): Front-desk check-in/check-out, walk-in registration, room assignment, folio billing & payments.
- **Housekeeping Staff** (`housekeeping@orbithotel.com`): Cleaning task queue (`dirty` → `cleaning_in_progress` → `clean` → `inspected` → `ready_for_guest`), damage & maintenance reporting.
- **Restaurant Staff** (`restaurant@orbithotel.com`): Menu CRUD, live room-service & dine-in kitchen order board, posting dining charges to guest room folios.
- **Guest** (`guest@orbithotel.com`): Luxury landing page, live room availability search, room gallery & online booking, my bookings & cancellation, room service ordering, concierge service requests, reviews, profile management.

*(Demo password for all seeded accounts: `Orbit@2026`)*

### 2. Real-Time & Financial Engine
- **Double-Booking Prevention**: Date-overlap validation (`checkIn < existing.checkOut && checkOut > existing.checkIn`) across online bookings, walk-ins, and room reassignments.
- **Automated Folio & Billing**: Auto-calculates room nights, restaurant charges, service fees, 12% hospitality tax, discounts, payments (cash, card, bank transfer, mobile), and generates downloadable **PDF Invoices**.
- **Real-Time Notifications (Socket.IO)**: Live alerts for new reservations, cancellations, checkout housekeeping tasks, maintenance issues, restaurant orders, and payments.
- **Reports & Exports**: Daily/monthly/annual revenue, occupancy, room performance, cancellations, guest history, payments, and staff activity reports exportable to **PDF** and **CSV**.

---

## Folder Architecture

```text
Orbit-International-Hotel/
  client/                    # React + Vite + Tailwind CSS + Recharts + Socket.IO Client
    public/images/           # Luxury hotel & suite photography
    src/
      config/roles.js        # Role definitions & navigation config
      context/               # AuthContext, ThemeContext (Light/Dark), SocketContext
      layouts/               # PublicLayout & DashboardLayout
      components/            # Reusable luxury UI components
      pages/
        public/              # Home, Rooms, RoomDetail, Dining, Amenities, Reviews, Login, Register
        guest/               # Guest Dashboard, MyBookings, DiningOrders, ServiceRequests, Profile
        portal/              # Overview, Reception, Reservations, Rooms, Housekeeping, Maintenance,
                             # Restaurant, Billing, Staff, Guests, ServiceRequests, Reports, Reviews, Roles
  server/                    # Node.js + Express + Mongoose + Socket.IO + PDFKit
    config/                  # Environment, MongoDB connection, RBAC matrix
    models/                  # 18 Mongoose schemas (Users, Roles, Guests, Rooms, Reservations, Invoices, etc.)
    middleware/              # JWT Auth, RBAC permissions, Joi validation, Multer uploads, ErrorHandler
    services/                # Billing, PDFKit, CSV, Socket.IO, Notifications, ActivityLog, Storage
    controllers/             # 17 domain controllers
    routes/                  # RESTful API routes
    seed/seedData.js         # Full realistic seed dataset
```

---

## Installation & Execution

### 1. Prerequisites
- **Node.js** v18+ (tested with v22.14.0)
- **MongoDB Atlas** connection string *(or leave `USE_MEMORY_DB=true` in `server/.env` for zero-config local evaluation)*

### 2. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 3. Configure Environment
Copy `server/.env.example` to `server/.env`:
```bash
cp server/.env.example server/.env
```
Update `MONGO_URI` with your MongoDB Atlas URI and set `USE_MEMORY_DB=false` if connecting to Atlas, or keep `USE_MEMORY_DB=true` for immediate local testing with automatic seeding.

### 4. Seed Database (Optional for Atlas; automatic in memory mode)
```bash
npm --prefix server run seed
```

### 5. Run Development Servers
In terminal 1 (Backend API + Socket.IO on `http://localhost:5000`):
```bash
npm --prefix server run dev
```

In terminal 2 (Frontend Vite App on `http://localhost:5173`):
```bash
npm --prefix client run dev
```

Open `http://localhost:5173` in your browser.
