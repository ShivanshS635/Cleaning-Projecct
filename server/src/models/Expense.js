import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
  description: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0 },
  expenseDate: { type: Date, required: true, default: () => new Date() },
}, { timestamps: true });

export default mongoose.model('Expense', expenseSchema);
