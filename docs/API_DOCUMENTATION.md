# REST API Documentation — TRIVENI DSC Application Management System

Base URL: `/api` (JWT Bearer Token in `Authorization: Bearer <token>` + HTTP-only Refresh Cookie)

## 1. Authentication (`/api/auth`)
- `POST /api/auth/register` — Public customer self-registration (creates `User` + `Customer` ID `TRV-CUST-...`).
- `POST /api/auth/login` — Authenticate any role (`super_admin`, `admin`, `manager`, `employee`, `customer`).
- `POST /api/auth/refresh` — Rotate JWT access/refresh tokens.
- `POST /api/auth/logout` — Revoke refresh token & record audit log.
- `GET /api/auth/me` — Fetch logged-in user + linked employee/customer profile.
- `POST /api/auth/change-password` — Update password.

## 2. Staff & User Management (`/api/users`)
- `GET /api/users` — List users with search & role filter (`super_admin`, `admin`, `manager`).
- `GET /api/users/employees` — List active employees for assignment (`super_admin`, `admin`, `manager`).
- `POST /api/users` — Create staff account (`super_admin`, `admin`; only `super_admin` can create `admin`/`super_admin`).
- `PATCH /api/users/:id` — Update role, designation, or active status.

## 3. Customer Master (`/api/customers`)
- `GET /api/customers` — Search & paginate customers (customers see only their own record).
- `POST /api/customers` — Create customer with configurable duplicate checks (`STAFF_ROLES`).
- `GET /api/customers/:id` — Full profile + application history + payment history + documents.
- `PATCH /api/customers/:id` — Update customer profile with duplicate protection.

## 4. DSC Products & Live Pricing (`/api/products`)
- `GET /api/products/options` — Public configurator option enums.
- `GET /api/products` — Active product catalog.
- `POST /api/products/calculate-price` — Live Order Summary breakdown (Certificate, Token, Assisted Service, GST, Total).
- `POST /api/products`, `PATCH /api/products/:id`, `DELETE /api/products/:id` — Manage pricing & GST (`super_admin`, `admin`).

## 5. Applications & Aadhaar Compliance (`/api/applications`)
- `GET /api/applications` — Search, filter by status/mode, paginate (RBAC scoped).
- `POST /api/applications` — Save Draft or Submit PAN/Aadhaar application; generates `TRV-DSC-YYYY-NNNNNN`.
- `GET /api/applications/:id` — Application details + status history + docs + payments.
- `PATCH /api/applications/:id` — Edit or submit draft.
- `PATCH /api/applications/:id/assign` — Assign application to employee (`super_admin`, `admin`, `manager`).
- `PATCH /api/applications/:id/status` — Role-permitted workflow transition + audit & notification.
- `GET /api/applications/aadhaar/integration-status` — Returns `"Verification Integration Not Configured"` unless authorized UIDAI/RD integration is configured.
- `POST /api/applications/aadhaar/initiate` — Blocks unconfigured OTP/Biometric attempts with HTTP 503 (`INTEGRATION_NOT_CONFIGURED`).

## 6. Document Management (`/api/documents`)
- `GET /api/documents` — List documents by application/customer/category/status.
- `POST /api/documents/upload` — Multipart upload (PDF, JPG, JPEG, PNG; configurable size limit).
- `POST /api/documents/:id/replace` — Upload replacement version.
- `PATCH /api/documents/:id/verify` — Mark Verified/Rejected with remarks (`STAFF_ROLES`).
- `GET /api/documents/:id/download` — Authenticated stream (`?inline=true` for preview) + audit log.

## 7. Payments & Receipts (`/api/payments`)
- `GET /api/payments` — List payment transactions (RBAC scoped).
- `POST /api/payments` — Record Cash/UPI/Bank Transfer/Online Payment & generate `TRV-RCPT-...`.
- `PATCH /api/payments/:id` — Update settlement/status (`super_admin`, `admin`, `manager`).
- `GET /api/payments/:id/receipt` — Printable receipt JSON.
- `GET /api/payments/:id/receipt/pdf` — Download PDF receipt.

## 8. Dashboards & Reports (`/api/dashboard`, `/api/reports`)
- `GET /api/dashboard/admin-stats` — 11 KPI cards + 5 chart aggregations (`super_admin`, `admin`, `manager`).
- `GET /api/dashboard/employee-stats` — Employee KPIs, assigned queue & activity log (`STAFF_ROLES`).
- `GET /api/dashboard/customer-stats` — Customer summary (`customer`).
- `GET /api/reports?type=...` — 11 operational/financial reports (`super_admin`, `admin`, `manager`).
- `GET /api/reports/export?type=...&format=xlsx|pdf` — Excel & PDF report export.

## 9. ProDigiSign Provider & System Settings (`/api/provider`, `/api/system`)
- `GET /api/provider/prodigisign/overview` — Integration mode, Ready for Submission queue & sync logs.
- `POST /api/provider/prodigisign/manual-reference/:applicationId` — Record manual provider reference ID & update status.
- `POST /api/provider/prodigisign/submit/:applicationId` — API submit (keeps in `Ready for Submission` if API unconfigured).
- `POST /api/provider/prodigisign/retry/:logId` — Retry failed/scheduled API sync.
- `GET /api/system/public-config`, `GET /api/system/settings`, `PATCH /api/system/settings`.
- `GET /api/system/notifications`, `PATCH /api/system/notifications/:id/read`, `GET /api/system/audit-logs`.
