# Database Schema & Strategy — TRIVENI DSC Application Management System

**ODM:** Mongoose (`strictQuery: true`)  
**Target Database:** MongoDB Atlas

## Collections Overview (13 Core Collections + Atomic Sequence Counter)

1. **`users`** (`server/src/models/User.js`)
   - Fields: `name`, `email` (unique), `mobile` (indexed, sparse), `passwordHash` (`select: false`, bcrypt 12 rounds), `role` (`super_admin | admin | manager | employee | customer`), `isActive`, `employeeRef`, `customerRef`, `refreshTokenHash` (`select: false`), `lastLoginAt`.
2. **`customers`** (`server/src/models/Customer.js`)
   - Fields: `customerId` (unique, `TRV-CUST-YYYY-NNNNN`), `customerName`, `fatherOrHusbandName`, `mobileNumber`, `alternateMobileNumber`, `emailId`, `panNumber`, `address`, `city`, `district`, `state`, `pinCode`, `customerType`, `registrationDate`, `userId`, `createdBy`, `isActive`.
   - Indexes: Unique `customerId`; text index across `customerName`, `customerId`, `mobileNumber`, `panNumber`, `emailId`.
3. **`employees`** (`server/src/models/Employee.js`)
   - Fields: `employeeCode` (unique, `TRV-EMP-YYYY-NNNN`), `userId` (unique ref), `fullName`, `email`, `mobileNumber`, `designation`, `department`, `managerId`, `joiningDate`, `isActive`, `maxActiveLoad`.
4. **`products`** (`server/src/models/Product.js`)
   - Fields: `sku` (unique), `name`, `userType`, `certificateClass`, `certificateType`, `validity`, `tokenType`, `assistedService`, `ekycType`, `bpCodeAvailable`, `certificatePrice`, `tokenPrice`, `assistedServicePrice`, `gstRate`, `isActive`, `updatedBy`.
5. **`applications`** (`server/src/models/Application.js`)
   - Fields: `applicationId` (unique, `TRV-DSC-YYYY-NNNNNN`), `customerId` (ref), `productId` (ref), `applicationMode` (`PAN_BASED | AADHAAR_OFFLINE | AADHAAR_OTP | AADHAAR_BIO`), `selection` snapshot, `applicantDetails` (`ekycPinProvided` boolean only—no plain PIN/OTP), `aadhaarVerificationMeta` (`maskedAadhaarOrVid`, `encryptedReferenceHash`, `consentGiven`, `consentTimestamp`, `verificationStatus`), `pricing` snapshot, `status` (12 workflow states), `assignedEmployeeId`, `providerWorkflow` (`providerReferenceId`, `submissionMode`, `providerStatus`).
6. **`documents`** (`server/src/models/Document.js`)
   - Fields: `applicationId`, `customerId`, `category`, `originalName`, `mimeType`, `fileSize`, `storageProvider` (`local | s3 | cloudinary`), `storageKey`, `fileUrl`, `checksumSha256`, `verificationStatus`, `verificationRemarks`, `verifiedBy`, `uploadedBy`, `version`, `isReplaced`, `replacedByDocumentId`.
   - Note: Binary files are NEVER stored in MongoDB; only metadata and storage URLs/keys are persisted.
7. **`payments`** (`server/src/models/Payment.js`)
   - Fields: `receiptNumber` (unique, `TRV-RCPT-YYYY-NNNNN`), `applicationId`, `customerId`, `applicationFee`, `tokenFee`, `assistedServiceFee`, `gstRate`, `gstAmount`, `discount`, `totalAmount`, `amountPaid`, `balanceAmount`, `paymentMode`, `paymentDate`, `transactionReference`, `paymentStatus`, `recordedBy`.
8. **`application_status_history`** (`server/src/models/ApplicationStatusHistory.js`)
   - Fields: `applicationId`, `previousStatus`, `newStatus`, `updatedBy`, `updatedByRole`, `updatedByName`, `remarks`, `changedAt`.
9. **`provider_integrations`** (`server/src/models/ProviderIntegration.js`)
   - Fields: `providerCode` (unique, `PRODIGISIGN`), `providerName`, `mode`, `apiEnabled`, `apiBaseUrl`, `hasEnvCredentials`, `encryptedConfigNote` (`select: false`), `retryMaxAttempts`, `retryBackoffSeconds`, `documentationStatus`, `lastHealthStatus`.
10. **`provider_sync_logs`** (`server/src/models/ProviderSyncLog.js`)
    - Fields: `providerCode`, `applicationId`, `action`, `status`, `providerReferenceId`, `requestSummary`, `responseSummary`, `errorMessage`, `retryCount`, `nextRetryAt`, `triggeredBy`.
11. **`notifications`** (`server/src/models/Notification.js`)
    - Fields: `recipientUserId`, `title`, `message`, `type`, `relatedEntity`, `relatedId`, `isRead`, `readAt`.
12. **`audit_logs`** (`server/src/models/AuditLog.js`)
    - Fields: `actorUserId`, `actorName`, `actorRole`, `action`, `resourceType`, `resourceId`, `details`, `ipAddress`, `userAgent`, `timestamp`.
13. **`system_settings`** (`server/src/models/SystemSetting.js`)
    - Fields: `key` (`global`), `companyName`, `mainWebsiteUrl`, `portalUrl`, `duplicateChecks`, `uploadLimits`, `pricingDefaults`, `integrations`, `backupPolicy`.

## Database Backup Strategy

1. Enable **MongoDB Atlas Continuous Cloud Backups** (daily snapshots, 30-day retention, point-in-time recovery).
2. Schedule automated off-site `mongodump --archive --gzip` encrypted exports for disaster recovery.
3. Track `backupPolicy` metadata in `system_settings`.
