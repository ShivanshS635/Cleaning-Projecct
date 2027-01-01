import mongoose from 'mongoose';

const dailyRecordSchema = new mongoose.Schema({
  suburbName: { type: String, required: true, trim: true },
  cleanerName: { type: String, required: true, trim: true },
  cleanerAmount: { type: Number, required: true, min: 0 },
  account: { type: String, required: true, enum: ['Cleaner Acc', 'Company Acc', 'Cash'] },
  accountRecoveryStatus: { type: String, required: true, enum: ['Pending', 'Completed'], default: 'Pending' },
  jobAmount: { type: Number, required: true },
  entryDate: { type: Date, required: true, default: () => new Date() },
}, { timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' } });

export default mongoose.model('DailyRecord', dailyRecordSchema);
