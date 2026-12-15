import Expense from '../models/Expense.js';

export async function listExpenses(req, res, next) {
  try {
    const { search, date } = req.query;
    const filter = {};
    if (search) filter.description = new RegExp(search.trim(), 'i');
    if (date) {
      const start = new Date(`${date}T00:00:00.000Z`);
      const end = new Date(`${date}T23:59:59.999Z`);
      if (!Number.isNaN(start.getTime())) filter.expenseDate = { $gte: start, $lte: end };
    }
    const records = await Expense.find(filter).sort({ expenseDate: -1, createdAt: -1 });
    res.json(records);
  } catch (error) { next(error); }
}

export async function createExpense(req, res, next) {
  try {
    const record = await Expense.create({ ...req.body, expenseDate: req.body.expenseDate || new Date() });
    res.status(201).json(record);
  } catch (error) { next(error); }
}

export async function updateExpense(req, res, next) {
  try {
    const record = await Expense.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.json(record);
  } catch (error) { next(error); }
}

export async function deleteExpense(req, res, next) {
  try {
    const record = await Expense.findByIdAndDelete(req.params.id);
    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.status(204).end();
  } catch (error) { next(error); }
}
