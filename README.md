# TRIVENI DSC Application Management System

**Company:** TRIVENI DSC & eTENDER SERVICE PRIVATE LIMITED  
**Project:** Complete Digital Signature Certificate (DSC) Application Management System

---

## 1. Complete Project Structure

```text
e:\TDSC DSC MANAGEMENT SYSTEM\
├── package.json                          # Root workspace orchestration scripts
├── .gitignore
├── website-integration/
│   └── triveni-main-website-links.html   # Non-invasive links for www.trivenidsc.com -> apply.trivenidsc.com
├── docs/
│   ├── API_DOCUMENTATION.md              # Full REST API reference & RBAC matrix
│   └── DATABASE_SCHEMA.md                # MongoDB Atlas collections, indexes & backup strategy
├── server/
│   ├── package.json
│   ├── .env.example                      # Environment variable template
│   ├── tests/
│   │   └── api.test.js                   # Automated backend integration test suite
│   └── src/
│       ├── app.js                        # Express app, Helmet, CORS, sanitization, routes & static SPA serving
│       ├── server.js                     # Entry point & DB bootstrap
│       ├── config/
│       │   ├── env.js                    # Centralized environment config
│       │   └── database.js               # MongoDB Atlas connection (+ dev/test in-memory fallback)
│       ├── middleware/
│       │   ├── auth.js                   # JWT access/refresh & RBAC authorize()
│       │   ├── errorHandler.js           # NoSQL injection sanitization & error handler
│       │   ├── rateLimiters.js           # Auth & API rate limiters
│       │   └── validate.js               # Zod payload validation
│       ├── models/                       # All 13 MongoDB collections + atomic Counter
│       │   ├── Counter.js
│       │   ├── User.js                   # users
│       │   ├── Customer.js               # customers
│       │   ├── Employee.js               # employees
│       │   ├── Product.js                # products
│       │   ├── Application.js            # applications
│       │   ├── Document.js               # documents
│       │   ├── Payment.js                # payments
│       │   ├── ApplicationStatusHistory.js # application_status_history
│       │   ├── ProviderIntegration.js    # provider_integrations
│       │   ├── ProviderSyncLog.js        # provider_sync_logs
│       │   ├── Notification.js           # notifications
│       │   ├── AuditLog.js               # audit_logs
│       │   └── SystemSetting.js          # system_settings
│       ├── routes/
│       │   ├── authRoutes.js
│       │   ├── userRoutes.js
│       │   ├── customerRoutes.js
│       │   ├── productRoutes.js
│       │   ├── applicationRoutes.js
│       │   ├── documentRoutes.js
│       │   ├── paymentRoutes.js
│       │   ├── dashboardRoutes.js
│       │   ├── reportRoutes.js
│       │   ├── providerRoutes.js
│       │   └── systemRoutes.js
│       ├── services/
│       │   ├── auditService.js
│       │   ├── notificationService.js
│       │   ├── storageService.js         # Cloud S3/Cloudinary hook + private local vault fallback
│       │   └── prodigiSignService.js     # ProDigiSign manual workflow + gated API adapter
│       ├── seeds/
│       │   └── seedData.js               # Idempotent development demo seed data
│       └── utils/
│           ├── apiError.js
│           ├── constants.js
│           └── crypto.js                 # AES-256-GCM encryption & masking helpers
└── client/
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx                       # Role-guarded routes (/admin, /employee, /customer, /products)
        ├── api/client.js                 # Axios client with JWT refresh interceptor
        ├── context/
        │   ├── AuthContext.jsx
        │   └── ToastContext.jsx
        ├── components/
        │   ├── Layout.jsx
        │   ├── StatusBadge.jsx
        │   └── ConfirmDialog.jsx
        └── pages/
            ├── LoginPage.jsx
            ├── RegisterPage.jsx
            ├── AdminDashboard.jsx        # 11 KPI cards, 5 Recharts charts, 6 Quick Actions
            ├── EmployeeDashboard.jsx     # Employee stats, assigned queue & activity log
            ├── CustomersPage.jsx         # Customer Master, duplicate checks, profile & history
            ├── ProductSelectorPage.jsx   # ProDigiSign-inspired 8-parameter configurator & Live Summary
            ├── PanApplicationPage.jsx    # Complete PAN Based DSC form + docs + preview
            ├── AadhaarApplicationPage.jsx# Offline XML, OTP & BIO RD Service safe interfaces
            ├── ApplicationsPage.jsx
            ├── ApplicationDetailPage.jsx
            ├── DocumentsPage.jsx
            ├── PaymentsPage.jsx          # Fee breakdown, receipts & PDF print/download
            ├── ReportsPage.jsx           # 11 reports + XLSX/PDF export
            ├── ProviderPage.jsx          # ProDigiSign workflow & sync logs
            ├── UsersSettingsPage.jsx     # Staff management, Product pricing/GST, System settings
            └── CustomerPortalPages.jsx   # Customer dashboard, step-by-step wizard & profile
```

---

## 2. Installation Instructions

1. **Install dependencies:**
   ```bash
   npm --prefix server install
   npm --prefix client install
   ```
2. **Configure environment variables:**
   Copy `server/.env.example` to `server/.env` and configure:
   - `MONGODB_URI`: Your MongoDB Atlas connection string (`mongodb+srv://...`).
   - `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`: Strong 32+ character random strings.
   - `ENCRYPTION_KEY`: 64-character hex key (32 bytes) for AES-256-GCM.
   - `MAIN_WEBSITE_URL=https://www.trivenidsc.com` and `PORTAL_URL=https://apply.trivenidsc.com`.

---

## 3. Development Run Instructions

- **Start Backend API (port 5000):**
  ```bash
  npm --prefix server run dev
  ```
- **Start React Frontend (port 5173):**
  ```bash
  npm --prefix client run dev
  ```
- **Run Seed Script (Development Demo Data only):**
  ```bash
  npm --prefix server run seed
  ```
- **Run Automated Backend Integration Tests:**
  ```bash
  npm --prefix server test
  ```

---

## 4. Production Deployment Instructions

1. Provision a **MongoDB Atlas** cluster with automated snapshots enabled, network IP allowlisting, and TLS enforced.
2. Configure `server/.env` with `NODE_ENV=production`, `USE_IN_MEMORY_DB=false`, your `MONGODB_URI`, cloud object storage (`STORAGE_PROVIDER=s3` + `S3_*` credentials), and production secrets.
3. Build the React frontend:
   ```bash
   npm --prefix client run build
   ```
4. Start the Node.js server (`npm --prefix server start`). Express serves both `/api/*` and the built `client/dist` SPA.
5. Configure reverse proxy (Nginx / Cloudflare) for subdomain routing:
   - `www.trivenidsc.com` -> Existing static company website (untouched)
   - `apply.trivenidsc.com` -> Node/Express portal (`apply.trivenidsc.com/admin`, `apply.trivenidsc.com/customer`)
   - Add the navigation links from `website-integration/triveni-main-website-links.html` to `www.trivenidsc.com`.

---

## 5. Remaining Integration Requirements (External Compliance)

1. **Aadhaar eKYC (Offline XML, OTP, Biometric RD Service):**
   - Requires official UIDAI AUA/KUA authorization, license keys, and certified Registered Device (RD) Service integration before setting `UIDAI_AUTH_ENABLED=true`.
   - Until configured, the system strictly displays `"Verification Integration Not Configured"` and never simulates OTP or biometric verification.
2. **ProDigiSign Provider API:**
   - Official ProDigiSign API documentation and partner credentials are restricted behind ProDigiSign's Partner Portal.
   - Until API credentials (`PRODIGISIGN_API_ENABLED=true`, `PRODIGISIGN_API_BASE_URL`, `PRODIGISIGN_PARTNER_ID`, `PRODIGISIGN_API_KEY`, `PRODIGISIGN_API_SECRET`) are obtained, eligible applications remain in `Ready for Submission` and are processed via the approved manual workflow with manual reference ID tracking.
3. **Cloud Storage (S3 / Cloudinary):**
   - Configure `STORAGE_PROVIDER=s3` and install `@aws-sdk/client-s3` (or configure Cloudinary) for production cloud bucket persistence.
