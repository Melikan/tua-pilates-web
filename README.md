# 🧘 Tua Pilates Studio

> A full-stack web application for **Tua Pilates Studio** — a real Pilates studio in **Antalya, Turkey** with branches in **Konyaaltı** and **Kültür**.

Replace spreadsheets, phone calls, and manual scheduling with a modern self-service portal for members and a powerful operations dashboard for staff.

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-12-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Firestore](https://img.shields.io/badge/Firestore-NoSQL-FF6F00?logo=firebase&logoColor=white)](https://firebase.google.com/docs/firestore)
[![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![License](https://img.shields.io/badge/License-Private-red)]()

---

## 📖 Table of Contents

- [About](#-about)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Data Model](#-data-model)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Deployment](#-deployment)
- [Design](#-design)
- [Author](#-author)

---

## ✨ About

**Tua Pilates Studio Web** is a production-ready booking and studio management platform built from scratch to handle the day-to-day operations of a multi-branch Pilates studio.

Members can browse class schedules, book sessions, and manage reservations online. Instructors can view their classes and create new sessions. Admins get a full control panel — member management, package assignment, bulk class generation, bulk booking, attendee management, and monthly revenue reports.

The application UI is in **Turkish**, tailored to the studio's local audience in Antalya.

---

## 🚀 Features

### 🌐 Public (No Login Required)

| Feature | Description |
|---------|-------------|
| 🏠 Landing Page | Branded hero page with studio logo and call-to-action buttons |
| 📅 Public Schedule | Browse upcoming classes by branch and date — no account needed |
| 🔐 Authentication | Register, log in, and reset password via Firebase Auth |
| 📜 Privacy Policy | Dedicated privacy policy page |

### 👤 Members

| Feature | Description |
|---------|-------------|
| 📊 Dashboard Overview | View total remaining class credits and next package expiry date |
| 🗓️ Class Booking | Book available classes — credits deducted from the soonest-expiring active package |
| ❌ Cancellation | Cancel bookings with automatic credit refund (only if **> 6 hours** before class start) |
| 📋 My Bookings | View upcoming and past reservations with status badges |
| 🔑 Change Password | Update password in-app with re-authentication |

### 🎓 Instructors

| Feature | Description |
|---------|-------------|
| 📆 My Classes | Table view of upcoming classes with attendee lists (name + phone) |
| ➕ Manual Class Creation | Create individual classes (branch, type, date/time, duration, capacity) |
| ⚡ Bulk Class Generator | Generate dozens of classes at once — date range, weekdays, times, and class types in a single batch |

### 🛡️ Admins

| Feature | Description |
|---------|-------------|
| 👥 Member Management | Search members, assign packages, extend expiry dates, manage roles |
| 📦 Package Management | Assign class packages (count, duration in weeks, price in ₺) |
| 🏢 Branch & Class Types | Add/remove studio branches and class types with default capacity |
| 📚 Class Management | Full class table with branch/date filters, edit, delete, and past-class toggle |
| 👀 Attendee Management | View attendees per class; cancel bookings or add members manually |
| 🔁 Bulk Booking | Book the same weekly slot for N consecutive weeks for any member |
| 🚨 Instructor No-Show | Flag past classes as instructor no-show — highlighted in reports |
| 📈 Monthly Reports | Per-instructor analytics: classes taught, attendees, no-shows, estimated revenue (₺) |
| 🗑️ Member Deletion | Permanently delete members — triggers Cloud Function to sync Firebase Auth |

---

## 🛠️ Tech Stack

### Frontend

| Technology | Purpose |
|------------|---------|
| **React 19** | UI framework |
| **Create React App** | Build tooling and dev server |
| **CSS Modules** | Scoped, component-level styling |
| **react-select** | Searchable dropdowns (member picker, bulk booking) |
| **date-fns-tz** | Timezone-aware date handling (`Europe/Istanbul`) |

### Backend & Infrastructure

| Technology | Purpose |
|------------|---------|
| **Firebase Authentication** | Email/password auth, password reset |
| **Cloud Firestore** | Real-time NoSQL database |
| **Firebase Hosting** | SPA deployment with rewrite rules |
| **Cloud Functions (Node.js 22)** | Server-side triggers (auth cleanup on user delete) |
| **Firebase Admin SDK** | Auth user management in Cloud Functions |

### Tooling

| Technology | Purpose |
|------------|---------|
| **Jest + React Testing Library** | Unit and component testing |
| **CRACO** | CRA configuration override (PostCSS / Tailwind setup) |
| **Firebase CLI** | Deploy hosting and functions |

---

## 🏗️ Architecture

The app uses a **custom state-machine router** in `App.js` (no React Router). Navigation is driven by a `currentPage` string (`landing`, `auth`, `schedule`, `privacy`). Once authenticated, `Dashboard.js` acts as a **role dispatcher** based on Firestore user data.

```mermaid
flowchart TD
    A[App.js] -->|onAuthStateChanged| B{Authenticated?}
    B -->|No| C[Landing / Auth / Schedule / Privacy]
    B -->|Yes| D[Dashboard.js]
    D --> E{Role Check}
    E -->|isAdmin| F[AdminDashboard]
    E -->|role: instructor| G[InstructorDashboard]
    E -->|member| H[UserDashboard]

    F --> I[(Firestore)]
    G --> I
    H --> I

    I -->|onDelete users/{id}| J[Cloud Function: onUserDeleted]
    J --> K[Firebase Auth cleanup]
```

### Key Patterns

- **🔒 Role-based access** — `isAdmin` flag takes priority, then `role: 'instructor'`, otherwise member
- **⚛️ Firestore transactions** — All booking/cancellation operations atomically update packages, class attendees, and booking documents
- **📦 Batch writes** — Bulk class generation and bulk booking use `writeBatch()` for efficiency
- **🔄 Explicit data refresh** — No real-time listeners; data is fetched on mount and after mutations via `onDataRefresh` callbacks
- **🔔 Toast notifications** — Global `Notification` component with auto-dismiss (3 seconds), passed down via props
- **🕐 Istanbul timezone** — All date comparisons use `toZonedTime(..., 'Europe/Istanbul')` for correct local-time behavior

---

## 🗄️ Data Model

### `users/{userId}`

```json
{
  "fullName": "string",
  "email": "string",
  "phoneNumber": "string",
  "createdAt": "Timestamp",
  "isAdmin": false,
  "role": "member | instructor",
  "packages": [
    {
      "id": "uuid",
      "classesAssigned": 10,
      "classesRemaining": 7,
      "assignedAt": "Timestamp",
      "expiryDate": "Timestamp",
      "price": 2500,
      "durationWeeks": 8
    }
  ]
}
```

### `classes/{classId}`

```json
{
  "title": "Reformer Pilates",
  "instructorId": "uid",
  "instructorName": "string",
  "classDateTime": "Timestamp",
  "duration": 50,
  "capacity": 6,
  "attendees": ["uid1", "uid2"],
  "branch": "Konyaaltı | Kültür",
  "classStatus": "instructor_no_show | completed (optional)"
}
```

### `bookings/{bookingId}`

```json
{
  "userId": "uid",
  "classId": "classDocId",
  "packageId": "uuid",
  "bookingDate": "Timestamp",
  "status": "active | cancelled | cancelled_by_admin"
}
```

### `branches/{branchId}` · `classTypes/{classTypeId}`

```json
// branches
{ "name": "Konyaaltı" }

// classTypes
{ "name": "Reformer Pilates", "defaultCapacity": 6 }
```

---

## 📁 Project Structure

```
pilates-studio-web/
├── public/                  # Static assets (logo, favicons, manifest, sitemap)
├── src/
│   ├── App.js               # Auth listener + page router
│   ├── firebase.js          # Firebase initialization (auth, db)
│   ├── index.js             # React DOM entry point
│   └── components/          # All UI components (flat structure)
│       ├── LandingPage.js
│       ├── AuthPage.js
│       ├── Dashboard.js           # Role dispatcher
│       ├── AdminDashboard.js      # 6-tab admin control panel
│       ├── UserDashboard.js       # Member portal (3 tabs)
│       ├── InstructorDashboard.js # Instructor view (2 tabs)
│       ├── SchedulePage.js        # Public + member class browser
│       ├── MyBookings.js          # Member reservations
│       ├── AdminBulkBooking.js    # Weekly repeat booking tool
│       ├── AttendeesModal.js      # Attendee list + inline add member
│       ├── ReportsTab.js          # Monthly instructor reports
│       ├── AssignPackageModal.js
│       ├── ManagePackagesModal.js
│       ├── EditClassModal.js
│       ├── ChangePasswordModal.js
│       ├── ConfirmationModal.js
│       ├── Notification.js        # Toast banner
│       └── PrivacyPolicy.js
├── functions/
│   └── index.js             # onUserDeleted Cloud Function
├── firebase.json            # Hosting + Functions config
├── .firebaserc              # Firebase project alias
└── package.json
```

---

## 🏁 Getting Started

### Prerequisites

- **Node.js** 18+ (Cloud Functions require Node.js 22)
- **npm**
- **Firebase CLI** — `npm install -g firebase-tools`

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/pilates-studio-web.git
cd pilates-studio-web

# Install frontend dependencies
npm install

# Install Cloud Functions dependencies
cd functions && npm install && cd ..
```

### Firebase Configuration

Create a Firebase project and configure `src/firebase.js` with your credentials. For production, prefer environment variables:

```env
# .env (not committed — see .gitignore)
REACT_APP_FIREBASE_API_KEY=your_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your_project_id
REACT_APP_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
REACT_APP_FIREBASE_APP_ID=your_app_id
```

### Development

```bash
# Start the dev server at http://localhost:3000
npm start
```

### Testing

```bash
npm test
```

### Production Build

```bash
npm run build
# Output → /build
```

---

## 🚢 Deployment

The app is deployed to **Firebase Hosting** as a single-page application.

```bash
# Build and deploy hosting only
npm run build
firebase deploy --only hosting

# Deploy Cloud Functions
firebase deploy --only functions

# Deploy everything
npm run build && firebase deploy
```

**Firebase project:** `tuapilatesstudio-c07fb`

**Hosting URL:** [https://tuapilatesstudio-c07fb.web.app](https://tuapilatesstudio-c07fb.web.app)

---

## 🎨 Design

Hand-crafted UI with no component library — every screen is built with **CSS Modules** for locally scoped styles.

| Element | Detail |
|---------|--------|
| 🎨 Color palette | Warm amber-to-orange gradient (`#FBBF24 → #F97316 → #FFD54F`) on landing; cream background (`#FFFBEA`) across the app |
| 🔘 Buttons | Pill-shaped CTAs on the landing page; consistent table and card layouts in dashboards |
| 🖼️ Branding | Custom studio logo (`public/logo.png`) with full favicon and PWA manifest set |
| 📱 Layout | Responsive tables for admin views; card-based schedule and booking screens |

---

## ☁️ Cloud Functions

### `onUserDeleted`

| | |
|---|---|
| **Trigger** | `firestore.document('users/{userId}').onDelete` |
| **Purpose** | Keeps Firebase Auth in sync when an admin deletes a user from Firestore |
| **Runtime** | Node.js 22 · Firebase Functions v6 |

When a user document is removed from the `users` collection, the function automatically deletes the corresponding Firebase Authentication account — preventing orphaned auth records.

---

## 💡 Highlights

- **Atomic bookings** — Firestore transactions guarantee credit deduction and seat assignment stay consistent under concurrent users
- **6-hour cancellation policy** — Enforced in the cancellation transaction; refunds are blocked inside the deadline
- **Bulk class generator** — Preview and confirm before writing dozens of classes in one batch
- **Bulk weekly booking** — Searchable member picker + package selector + repeat count for recurring reservations
- **Revenue reporting** — Approximate per-class revenue calculated from `package.price / package.classesAssigned`
- **Timezone correctness** — All scheduling logic respects `Europe/Istanbul`, regardless of the user's browser timezone

---

## 👤 Author

Built with ❤️ for **Tua Pilates Studio**, Antalya.

---

<p align="center">
  <sub>© 2025 Tua Pilates Studio · All rights reserved</sub>
</p>
