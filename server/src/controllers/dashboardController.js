import DailyRecord from '../models/DailyRecord.js';
import Expense from '../models/Expense.js';

export async function getDashboard(req, res, next) {
  try {
    const now = new Date();
    const dayStart = new Date(now); dayStart.setHours(0, 0, 0, 0);
    const weekStart = new Date(dayStart); weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [dailyTotals, expenses, accountBreakdown, daily, weekly, monthly, recordCount, dailyExpenses, weeklyExpenses, monthlyExpenses] = await Promise.all([
      DailyRecord.aggregate([{ $group: { _id: null, cleanerAmount: { $sum: '$cleanerAmount' }, profit: { $sum: '$profit' } } }]),
      Expense.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]),
      DailyRecord.aggregate([{ $group: { _id: '$account', cleanerAmount: { $sum: '$cleanerAmount' }, profit: { $sum: '$profit' }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      DailyRecord.aggregate([{ $match: { entryDate: { $gte: dayStart } } }, { $group: { _id: null, cleanerAmount: { $sum: '$cleanerAmount' }, profit: { $sum: '$profit' }, count: { $sum: 1 } } }]),
      DailyRecord.aggregate([{ $match: { entryDate: { $gte: weekStart } } }, { $group: { _id: null, cleanerAmount: { $sum: '$cleanerAmount' }, profit: { $sum: '$profit' }, count: { $sum: 1 } } }]),
      DailyRecord.aggregate([{ $match: { entryDate: { $gte: monthStart } } }, { $group: { _id: null, cleanerAmount: { $sum: '$cleanerAmount' }, profit: { $sum: '$profit' }, count: { $sum: 1 } } }]),
      DailyRecord.countDocuments(),
      Expense.aggregate([{ $match: { expenseDate: { $gte: dayStart } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Expense.aggregate([{ $match: { expenseDate: { $gte: weekStart } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Expense.aggregate([{ $match: { expenseDate: { $gte: monthStart } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    ]);

    const totals = dailyTotals[0] || { cleanerAmount: 0, profit: 0 };
    const totalExpenses = expenses[0]?.total || 0;
    const summary = (rows, expenseRows) => ({ ...(rows[0] || { cleanerAmount: 0, profit: 0, count: 0 }), expenses: expenseRows[0]?.total || 0 });
    res.json({
      totalCleanerAmount: totals.cleanerAmount,
      totalProfit: totals.profit,
      totalExpenses,
      netProfit: totals.profit - totalExpenses,
      totalRecords: recordCount,
      accountBreakdown,
      summaries: { daily: summary(daily, dailyExpenses), weekly: summary(weekly, weeklyExpenses), monthly: summary(monthly, monthlyExpenses) },
    });
  } catch (error) { next(error); }
}
