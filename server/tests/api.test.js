import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { seedDemoData } from '../src/seeds/seedData.js';
import Customer from '../src/models/Customer.js';
import Application from '../src/models/Application.js';

let adminToken = '';
let employeeToken = '';
let customerToken = '';
let customerRecordId = '';
let createdAppId = '';

test.before(async () => {
  await connectDatabase();
  await seedDemoData();
});

test.after(async () => {
  await disconnectDatabase();
});

test('1. Health check & Public config return company metadata', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.match(res.body.company, /TRIVENI DSC/);

  const pub = await request(app).get('/api/system/public-config');
  assert.equal(pub.status, 200);
  assert.equal(pub.body.data.mainWebsiteUrl, 'https://www.trivenidsc.com');
});

test('2. Authentication works for Admin, Employee, and Customer Registration', async () => {
  const adminRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@trivenidsc.com', password: 'Triveni@2026' });
  assert.equal(adminRes.status, 200);
  adminToken = adminRes.body.data.accessToken;
  assert.ok(adminToken);

  const empRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'employee1@trivenidsc.com', password: 'Triveni@2026' });
  assert.equal(empRes.status, 200);
  employeeToken = empRes.body.data.accessToken;

  const regRes = await request(app).post('/api/auth/register').send({
    name: 'Test Applicant',
    email: 'test.applicant@example.com',
    mobile: '9876501234',
    password: 'Password@123',
    panNumber: 'ABCDE1234F',
  });
  assert.equal(regRes.status, 201);
  customerToken = regRes.body.data.accessToken;
  customerRecordId = regRes.body.data.user.customerRef;
  assert.match(regRes.body.data.user.customerId, /^TRV-CUST-\d{4}-\d{5}$/);
});

test('3. RBAC blocks Customer from Admin Dashboard and Product Pricing edits', async () => {
  const res = await request(app)
    .get('/api/dashboard/admin-stats')
    .set('Authorization', `Bearer ${customerToken}`);
  assert.equal(res.status, 403);

  const prodRes = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${employeeToken}`)
    .send({ sku: 'BAD', name: 'Bad', userType: 'Individual', certificateType: 'Signing', validity: '1 Year', certificatePrice: 100 });
  assert.equal(prodRes.status, 403);
});

test('4. Customer Master enforces configurable duplicate checks', async () => {
  const createRes = await request(app)
    .post('/api/customers')
    .set('Authorization', `Bearer ${employeeToken}`)
    .send({
      customerName: 'Rohan Verma',
      mobileNumber: '9898989898',
      emailId: 'rohan.verma@example.com',
      panNumber: 'BBBBB1234C',
      customerType: 'Individual',
    });
  assert.equal(createRes.status, 201);
  assert.match(createRes.body.data.customer.customerId, /^TRV-CUST-/);

  const dupRes = await request(app)
    .post('/api/customers')
    .set('Authorization', `Bearer ${employeeToken}`)
    .send({
      customerName: 'Rohan Duplicate',
      mobileNumber: '9898989898',
      emailId: 'rohan2@example.com',
      panNumber: 'BBBBB1234C',
      customerType: 'Individual',
    });
  assert.equal(dupRes.status, 409);
});

test('5. Live Order Summary calculates Certificate, Token, Assisted Service & GST', async () => {
  const quoteRes = await request(app).post('/api/products/calculate-price').send({
    userType: 'Organization',
    certificateClass: 'Class III',
    certificateType: 'Signing & Encryption',
    validity: '2 Years',
    tokenType: 'Crypto Token',
    assistedService: 'Assisted',
    ekycType: 'PAN Based',
    bpCodeAvailable: 'Yes',
  });
  assert.equal(quoteRes.status, 200);
  const b = quoteRes.body.data.breakdown;
  assert.ok(b.certificatePrice > 0);
  assert.equal(b.tokenPrice, 500);
  assert.equal(b.assistedServicePrice, 500);
  assert.equal(b.totalAmount, b.subtotal + b.gstAmount);
});

test('6. PAN Application creation never stores plaintext eKYC PIN & generates Application ID', async () => {
  const appRes = await request(app)
    .post('/api/applications')
    .set('Authorization', `Bearer ${customerToken}`)
    .send({
      customerId: customerRecordId,
      applicationMode: 'PAN_BASED',
      action: 'SUBMIT',
      applicantDetails: {
        nameAsPerPan: 'TEST APPLICANT',
        gender: 'Male',
        dateOfBirth: '1992-01-15',
        panNumber: 'ABCDE1234F',
        emailId: 'test.applicant@example.com',
        mobileNumber: '9876501234',
        ekycId: 'EKYC1234',
        ekycPin: '998877',
        fullAddress: '10 MG Road',
        pinCode: '110001',
        city: 'New Delhi',
        state: 'Delhi',
      },
    });
  assert.equal(appRes.status, 201);
  createdAppId = appRes.body.data.application._id;
  assert.match(appRes.body.data.application.applicationId, /^TRV-DSC-\d{4}-\d{6}$/);
  assert.equal(appRes.body.data.application.applicantDetails.ekycPinProvided, true);
  assert.equal(appRes.body.data.application.applicantDetails.ekycPin, undefined);

  const dbDoc = await Application.findById(createdAppId).lean();
  assert.equal(dbDoc.applicantDetails.ekycPin, undefined);
});

test('7. Aadhaar integration never fakes OTP or Biometric verification when unconfigured', async () => {
  const statusRes = await request(app)
    .get('/api/applications/aadhaar/integration-status')
    .set('Authorization', `Bearer ${customerToken}`);
  assert.equal(statusRes.status, 200);
  assert.equal(statusRes.body.data.otp.statusText, 'Verification Integration Not Configured');
  assert.equal(statusRes.body.data.biometric.statusText, 'Verification Integration Not Configured');

  const initRes = await request(app)
    .post('/api/applications/aadhaar/initiate')
    .set('Authorization', `Bearer ${customerToken}`)
    .send({ method: 'OTP', consentGiven: true });
  assert.equal(initRes.status, 503);
  assert.equal(initRes.body.message, 'Verification Integration Not Configured');
});

test('8. Document Upload, Verification & Download work with RBAC & Audit Logs', async () => {
  const uploadRes = await request(app)
    .post('/api/documents/upload')
    .set('Authorization', `Bearer ${customerToken}`)
    .field('customerId', customerRecordId)
    .field('applicationId', createdAppId)
    .field('category', 'PAN Card')
    .attach('file', Buffer.from('%PDF-1.4\n%MockPDFContent'), {
      filename: 'pan-card.pdf',
      contentType: 'application/pdf',
    });

  assert.equal(uploadRes.status, 201);
  const docId = uploadRes.body.data.document._id;

  const verifyRes = await request(app)
    .patch(`/api/documents/${docId}/verify`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ verificationStatus: 'Verified', verificationRemarks: 'Clear PAN copy' });
  assert.equal(verifyRes.status, 200);
  assert.equal(verifyRes.body.data.document.verificationStatus, 'Verified');

  const dlRes = await request(app)
    .get(`/api/documents/${docId}/download`)
    .set('Authorization', `Bearer ${customerToken}`);
  assert.equal(dlRes.status, 200);
});

test('9. Payment Recording, Receipt PDF & ProDigiSign Manual Workflow succeed', async () => {
  const payRes = await request(app)
    .post('/api/payments')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      applicationId: createdAppId,
      applicationFee: 1650,
      tokenFee: 500,
      assistedServiceFee: 0,
      discount: 0,
      amountPaid: 2537,
      paymentMode: 'UPI',
      transactionReference: 'UPI-TEST-1001',
    });
  assert.equal(payRes.status, 201);
  assert.equal(payRes.body.data.payment.paymentStatus, 'Paid');

  const receiptPdf = await request(app)
    .get(`/api/payments/${payRes.body.data.payment._id}/receipt/pdf`)
    .set('Authorization', `Bearer ${customerToken}`);
  assert.equal(receiptPdf.status, 200);
  assert.equal(receiptPdf.headers['content-type'], 'application/pdf');

  // Admin moves application to Ready for Submission
  const readyRes = await request(app)
    .patch(`/api/applications/${createdAppId}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'Ready for Submission', remarks: 'Approved for provider' });
  assert.equal(readyRes.status, 200);

  // Attempt ProDigiSign API submit when unconfigured -> stays Ready for Submission
  const apiTry = await request(app)
    .post(`/api/provider/prodigisign/submit/${createdAppId}`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(apiTry.status, 200);
  assert.equal(apiTry.body.data.submittedViaApi, false);

  // Manual reference entry
  const manualRes = await request(app)
    .post(`/api/provider/prodigisign/manual-reference/${createdAppId}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      providerReferenceId: 'PDS-MAN-99911',
      newApplicationStatus: 'Submitted to Provider',
    });
  assert.equal(manualRes.status, 200);
  assert.equal(manualRes.body.data.application.providerWorkflow.providerReferenceId, 'PDS-MAN-99911');
});

test('10. Admin Dashboard Stats & Report Exports (XLSX & PDF) work', async () => {
  const stats = await request(app)
    .get('/api/dashboard/admin-stats')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(stats.status, 200);
  assert.ok(stats.body.data.cards.totalCustomers >= 3);
  assert.ok(stats.body.data.cards.totalCollection > 0);

  const xlsxRes = await request(app)
    .get('/api/reports/export?type=daily-applications&format=xlsx')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(xlsxRes.status, 200);

  const pdfRes = await request(app)
    .get('/api/reports/export?type=daily-collection&format=pdf')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(pdfRes.status, 200);
});
