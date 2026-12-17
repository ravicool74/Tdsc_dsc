import { fileURLToPath } from 'url';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import Customer from '../models/Customer.js';
import Product from '../models/Product.js';
import Application from '../models/Application.js';
import Payment from '../models/Payment.js';
import ApplicationStatusHistory from '../models/ApplicationStatusHistory.js';
import ProviderIntegration from '../models/ProviderIntegration.js';
import SystemSetting from '../models/SystemSetting.js';
import { getNextSequence } from '../models/Counter.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { ROLES } from '../utils/constants.js';

/**
 * Idempotent development seed script.
 * Note: Populates demo records ONLY when collections are empty in development/test.
 */
export const ensureBaseDefaults = async () => {
  await SystemSetting.findOneAndUpdate(
    { key: 'global' },
    {
      $setOnInsert: {
        key: 'global',
        companyName: 'TRIVENI DSC & eTENDER SERVICE PRIVATE LIMITED',
        projectName: 'TRIVENI DSC Application Management System',
        supportEmail: 'support@trivenidsc.com',
        supportPhone: '+91-9876543210',
        companyAddress: 'Corporate Office, India',
        mainWebsiteUrl: process.env.MAIN_WEBSITE_URL || 'https://www.trivenidsc.com',
        portalUrl: process.env.PORTAL_URL || 'https://apply.trivenidsc.com',
      },
    },
    { upsert: true, new: true }
  );

  await ProviderIntegration.findOneAndUpdate(
    { providerCode: 'PRODIGISIGN' },
    {
      $setOnInsert: {
        providerCode: 'PRODIGISIGN',
        providerName: 'ProDigiSign (Professional DigiSign Pvt. Ltd.)',
        mode: 'MANUAL_WORKFLOW',
        apiEnabled: false,
        hasEnvCredentials: false,
        documentationStatus:
          'Public API unavailable; requires authorized ProDigiSign Partner Portal credentials. Manual approved workflow active.',
        lastHealthStatus: 'Manual Workflow Active (API Not Configured)',
      },
    },
    { upsert: true, new: true }
  );
};

export const seedDemoData = async () => {
  await ensureBaseDefaults();

  const productCount = await Product.countDocuments();
  if (productCount === 0) {
    const baseProducts = [
      {
        sku: 'TRV-IND-C3-SIGN-1Y-PAN',
        name: 'Class III Individual Signing (1 Year)',
        userType: 'Individual',
        certificateClass: 'Class III',
        certificateType: 'Signing',
        validity: '1 Year',
        tokenType: 'Crypto Token',
        assistedService: 'Not Required',
        ekycType: 'PAN Based',
        bpCodeAvailable: 'No',
        certificatePrice: 1200,
        tokenPrice: 500,
        assistedServicePrice: 0,
        gstRate: 18,
      },
      {
        sku: 'TRV-IND-C3-SIGN-2Y-PAN',
        name: 'Class III Individual Signing (2 Years)',
        userType: 'Individual',
        certificateClass: 'Class III',
        certificateType: 'Signing',
        validity: '2 Years',
        tokenType: 'Crypto Token',
        assistedService: 'Not Required',
        ekycType: 'PAN Based',
        bpCodeAvailable: 'No',
        certificatePrice: 1650,
        tokenPrice: 500,
        assistedServicePrice: 0,
        gstRate: 18,
      },
      {
        sku: 'TRV-IND-C3-SE-2Y-PAN',
        name: 'Class III Individual Signing & Encryption Combo (2 Years)',
        userType: 'Individual',
        certificateClass: 'Class III',
        certificateType: 'Signing & Encryption',
        validity: '2 Years',
        tokenType: 'Crypto Token',
        assistedService: 'Mini',
        ekycType: 'PAN Based',
        bpCodeAvailable: 'No',
        certificatePrice: 2400,
        tokenPrice: 500,
        assistedServicePrice: 300,
        gstRate: 18,
      },
      {
        sku: 'TRV-ORG-C3-SE-2Y-PAN',
        name: 'Class III Organization Signing & Encryption (2 Years)',
        userType: 'Organization',
        certificateClass: 'Class III',
        certificateType: 'Signing & Encryption',
        validity: '2 Years',
        tokenType: 'Crypto Token',
        assistedService: 'Assisted',
        ekycType: 'PAN Based',
        bpCodeAvailable: 'Yes',
        certificatePrice: 3200,
        tokenPrice: 500,
        assistedServicePrice: 500,
        gstRate: 18,
      },
      {
        sku: 'TRV-ORG-C3-SE-3Y-PAN',
        name: 'Class III Organization Signing & Encryption (3 Years)',
        userType: 'Organization',
        certificateClass: 'Class III',
        certificateType: 'Signing & Encryption',
        validity: '3 Years',
        tokenType: 'Crypto Token',
        assistedService: 'Pro',
        ekycType: 'PAN Based',
        bpCodeAvailable: 'Yes',
        certificatePrice: 4400,
        tokenPrice: 500,
        assistedServicePrice: 800,
        gstRate: 18,
      },
      {
        sku: 'TRV-IND-C3-SIGN-2Y-AADHAAR',
        name: 'Class III Individual Signing - Aadhaar eKYC (2 Years)',
        userType: 'Individual',
        certificateClass: 'Class III',
        certificateType: 'Signing',
        validity: '2 Years',
        tokenType: 'Crypto Token',
        assistedService: 'Not Required',
        ekycType: 'Aadhaar Online',
        bpCodeAvailable: 'No',
        certificatePrice: 1550,
        tokenPrice: 500,
        assistedServicePrice: 0,
        gstRate: 18,
      },
      {
        sku: 'TRV-FOR-IND-C3-SIGN-2Y',
        name: 'Class III Foreign Individual Signing (2 Years)',
        userType: 'Foreign Individual',
        certificateClass: 'Class III',
        certificateType: 'Signing',
        validity: '2 Years',
        tokenType: 'Crypto Token',
        assistedService: 'Pro Plus',
        ekycType: 'PAN Based',
        bpCodeAvailable: 'No',
        certificatePrice: 5500,
        tokenPrice: 600,
        assistedServicePrice: 1200,
        gstRate: 18,
      },
      {
        sku: 'TRV-FOR-ORG-C3-SE-2Y',
        name: 'Class III Foreign Organization Combo (2 Years)',
        userType: 'Foreign Organization',
        certificateClass: 'Class III',
        certificateType: 'Signing & Encryption',
        validity: '2 Years',
        tokenType: 'Crypto Token',
        assistedService: 'Pro Plus',
        ekycType: 'PAN Based',
        bpCodeAvailable: 'No',
        certificatePrice: 7800,
        tokenPrice: 600,
        assistedServicePrice: 1500,
        gstRate: 18,
      },
    ];
    await Product.insertMany(baseProducts);
  }

  const userCount = await User.countDocuments();
  if (userCount > 0) return { seeded: false };

  const demoPasswordHash = await User.hashPassword('Triveni@2026');

  // Create Staff Accounts (Super Admin, Admin, Manager, 2 Employees)
  const superAdmin = await User.create({
    name: 'Rajesh Sharma (Super Admin)',
    email: 'superadmin@trivenidsc.com',
    mobile: '9876543210',
    passwordHash: demoPasswordHash,
    role: ROLES.SUPER_ADMIN,
  });

  const adminUser = await User.create({
    name: 'Priya Verma (Admin)',
    email: 'admin@trivenidsc.com',
    mobile: '9876543211',
    passwordHash: demoPasswordHash,
    role: ROLES.ADMIN,
  });

  const managerUser = await User.create({
    name: 'Amitabh Kulkarni (Manager)',
    email: 'manager@trivenidsc.com',
    mobile: '9876543212',
    passwordHash: demoPasswordHash,
    role: ROLES.MANAGER,
  });

  const emp1User = await User.create({
    name: 'Sneha Tiwari',
    email: 'employee1@trivenidsc.com',
    mobile: '9876543213',
    passwordHash: demoPasswordHash,
    role: ROLES.EMPLOYEE,
  });

  const emp2User = await User.create({
    name: 'Vikram Patel',
    email: 'employee2@trivenidsc.com',
    mobile: '9876543214',
    passwordHash: demoPasswordHash,
    role: ROLES.EMPLOYEE,
  });

  const empManager = await Employee.create({
    employeeCode: await getNextSequence('TRV-EMP', 4),
    userId: managerUser._id,
    fullName: managerUser.name,
    email: managerUser.email,
    mobileNumber: managerUser.mobile,
    designation: 'Operations Manager',
    department: 'DSC Operations',
  });
  managerUser.employeeRef = empManager._id;
  await managerUser.save();

  const emp1 = await Employee.create({
    employeeCode: await getNextSequence('TRV-EMP', 4),
    userId: emp1User._id,
    fullName: emp1User.name,
    email: emp1User.email,
    mobileNumber: emp1User.mobile,
    designation: 'Senior DSC Executive',
    department: 'DSC Verification',
    managerId: empManager._id,
  });
  emp1User.employeeRef = emp1._id;
  await emp1User.save();

  const emp2 = await Employee.create({
    employeeCode: await getNextSequence('TRV-EMP', 4),
    userId: emp2User._id,
    fullName: emp2User.name,
    email: emp2User.email,
    mobileNumber: emp2User.mobile,
    designation: 'DSC Executive',
    department: 'eTender Support',
    managerId: empManager._id,
  });
  emp2User.employeeRef = emp2._id;
  await emp2User.save();

  // Create Demo Customer User & Profile
  const cust1User = await User.create({
    name: 'Anil Kumar Gupta',
    email: 'customer@trivenidsc.com',
    mobile: '9811223344',
    passwordHash: demoPasswordHash,
    role: ROLES.CUSTOMER,
  });

  const cust1 = await Customer.create({
    customerId: await getNextSequence('TRV-CUST', 5),
    customerName: 'Anil Kumar Gupta',
    fatherOrHusbandName: 'Rameshwar Gupta',
    mobileNumber: '9811223344',
    alternateMobileNumber: '9811223345',
    emailId: 'customer@trivenidsc.com',
    panNumber: 'ABCPG1234K',
    address: '42 Civil Lines, Near Collectorate',
    city: 'Prayagraj',
    district: 'Prayagraj',
    state: 'Uttar Pradesh',
    pinCode: '211001',
    customerType: 'Individual',
    userId: cust1User._id,
    createdBy: adminUser._id,
  });
  cust1User.customerRef = cust1._id;
  await cust1User.save();

  const cust2 = await Customer.create({
    customerId: await getNextSequence('TRV-CUST', 5),
    customerName: 'Shree Infra Projects Pvt Ltd',
    fatherOrHusbandName: 'Authorized Signatory: Manoj Singh',
    mobileNumber: '9922334455',
    emailId: 'tenders@shreeinfra.in',
    panNumber: 'AABCS5678M',
    address: 'Plot 18, Sector 62',
    city: 'Noida',
    district: 'Gautam Buddha Nagar',
    state: 'Uttar Pradesh',
    pinCode: '201301',
    customerType: 'Organization',
    createdBy: emp1User._id,
  });

  const sampleProduct = await Product.findOne({ sku: 'TRV-IND-C3-SIGN-2Y-PAN' });
  const orgProduct = await Product.findOne({ sku: 'TRV-ORG-C3-SE-2Y-PAN' });

  const app1 = await Application.create({
    applicationId: await getNextSequence('TRV-DSC', 6),
    customerId: cust1._id,
    productId: sampleProduct._id,
    applicationMode: 'PAN_BASED',
    selection: {
      userType: 'Individual',
      certificateClass: 'Class III',
      certificateType: 'Signing',
      validity: '2 Years',
      tokenType: 'Crypto Token',
      assistedService: 'Not Required',
      ekycType: 'PAN Based',
      bpCodeAvailable: 'No',
    },
    applicantDetails: {
      nameAsPerPan: 'ANIL KUMAR GUPTA',
      gender: 'Male',
      dateOfBirth: '1988-05-14',
      panNumber: 'ABCPG1234K',
      emailId: 'customer@trivenidsc.com',
      mobileNumber: '9811223344',
      ekycId: 'TRVEKYC9901',
      ekycPinProvided: true,
      bpCodeAvailable: false,
      fullAddress: '42 Civil Lines, Near Collectorate',
      pinCode: '211001',
      city: 'Prayagraj',
      state: 'Uttar Pradesh',
    },
    pricing: {
      certificatePrice: 1650,
      tokenPrice: 500,
      assistedServicePrice: 0,
      subtotal: 2150,
      gstRate: 18,
      gstAmount: 387,
      discount: 0,
      totalAmount: 2537,
    },
    status: 'Ready for Submission',
    assignedEmployeeId: emp1._id,
    assignedBy: adminUser._id,
    assignedAt: new Date(),
    submittedAt: new Date(),
    createdBy: cust1User._id,
    remarks: 'Demo application verified and ready for approved provider workflow.',
  });

  const app2 = await Application.create({
    applicationId: await getNextSequence('TRV-DSC', 6),
    customerId: cust2._id,
    productId: orgProduct._id,
    applicationMode: 'PAN_BASED',
    selection: {
      userType: 'Organization',
      certificateClass: 'Class III',
      certificateType: 'Signing & Encryption',
      validity: '2 Years',
      tokenType: 'Crypto Token',
      assistedService: 'Assisted',
      ekycType: 'PAN Based',
      bpCodeAvailable: 'Yes',
    },
    applicantDetails: {
      nameAsPerPan: 'MANOJ KUMAR SINGH',
      gender: 'Male',
      dateOfBirth: '1982-11-22',
      panNumber: 'AABCS5678M',
      emailId: 'tenders@shreeinfra.in',
      mobileNumber: '9922334455',
      ekycId: 'TRVEKYC9902',
      ekycPinProvided: true,
      bpCode: 'BP-UP-4410',
      bpCodeAvailable: true,
      fullAddress: 'Plot 18, Sector 62',
      pinCode: '201301',
      city: 'Noida',
      state: 'Uttar Pradesh',
    },
    pricing: {
      certificatePrice: 3200,
      tokenPrice: 500,
      assistedServicePrice: 500,
      subtotal: 4200,
      gstRate: 18,
      gstAmount: 756,
      discount: 200,
      totalAmount: 4756,
    },
    status: 'Completed',
    assignedEmployeeId: emp2._id,
    assignedBy: adminUser._id,
    assignedAt: new Date(Date.now() - 3 * 86400000),
    submittedAt: new Date(Date.now() - 4 * 86400000),
    completedAt: new Date(Date.now() - 86400000),
    providerWorkflow: {
      providerName: 'ProDigiSign',
      submissionMode: 'MANUAL_WORKFLOW',
      providerReferenceId: 'PDS-MAN-2026-88412',
      providerStatus: 'Issued & Downloaded to Token',
      submittedToProviderAt: new Date(Date.now() - 2 * 86400000),
      lastSyncedAt: new Date(Date.now() - 86400000),
    },
    createdBy: emp2User._id,
    remarks: 'Demo completed organization eTender DSC.',
  });

  await ApplicationStatusHistory.insertMany([
    {
      applicationId: app1._id,
      previousStatus: '',
      newStatus: 'Submitted',
      updatedBy: cust1User._id,
      updatedByRole: ROLES.CUSTOMER,
      updatedByName: cust1User.name,
      remarks: 'Application submitted via Customer Portal',
    },
    {
      applicationId: app1._id,
      previousStatus: 'Submitted',
      newStatus: 'Ready for Submission',
      updatedBy: adminUser._id,
      updatedByRole: ROLES.ADMIN,
      updatedByName: adminUser.name,
      remarks: 'Verified and approved for provider submission',
    },
    {
      applicationId: app2._id,
      previousStatus: '',
      newStatus: 'Completed',
      updatedBy: emp2User._id,
      updatedByRole: ROLES.EMPLOYEE,
      updatedByName: emp2User.name,
      remarks: 'Issued via manual approved workflow (Ref: PDS-MAN-2026-88412)',
    },
  ]);

  await Payment.create([
    {
      receiptNumber: await getNextSequence('TRV-RCPT', 5),
      applicationId: app1._id,
      customerId: cust1._id,
      applicationFee: 1650,
      tokenFee: 500,
      assistedServiceFee: 0,
      gstRate: 18,
      gstAmount: 387,
      discount: 0,
      totalAmount: 2537,
      amountPaid: 1500,
      balanceAmount: 1037,
      paymentMode: 'UPI',
      transactionReference: 'UPI-2026-77881122',
      paymentStatus: 'Partial',
      remarks: 'Advance UPI payment received',
      recordedBy: adminUser._id,
    },
    {
      receiptNumber: await getNextSequence('TRV-RCPT', 5),
      applicationId: app2._id,
      customerId: cust2._id,
      applicationFee: 3200,
      tokenFee: 500,
      assistedServiceFee: 500,
      gstRate: 18,
      gstAmount: 756,
      discount: 200,
      totalAmount: 4756,
      amountPaid: 4756,
      balanceAmount: 0,
      paymentMode: 'Bank Transfer',
      transactionReference: 'NEFT-HDFC-99441200',
      paymentStatus: 'Paid',
      remarks: 'Full NEFT settlement',
      recordedBy: adminUser._id,
    },
  ]);

  return { seeded: true, superAdminEmail: superAdmin.email };
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  connectDatabase()
    .then(seedDemoData)
    .then((result) => {
      console.log('[Seed] Result:', result);
      return disconnectDatabase();
    })
    .catch((err) => {
      console.error('[Seed] Error:', err);
      process.exit(1);
    });
}
