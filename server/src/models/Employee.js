import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema(
  {
    employeeCode: { type: String, required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    mobileNumber: { type: String, required: true, trim: true },
    designation: { type: String, default: 'DSC Executive', trim: true },
    department: { type: String, default: 'DSC Operations', trim: true },
    managerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
    joiningDate: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true, index: true },
    maxActiveLoad: { type: Number, default: 50 },
  },
  {
    collection: 'employees',
    timestamps: true,
  }
);

const Employee = mongoose.model('Employee', employeeSchema);
export default Employee;
