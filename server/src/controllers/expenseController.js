import Expense from '../models/Expense.js';
import { getPeriodRange, getTodayUtcDate, parseDateOnly, parseInputDate, VALID_PERIODS } from '../utils/dateUtils.js';
import { buildExpensesWorkbook, buildExportFilename, sendWorkbook } from '../utils/excelExport.js';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildExpensePipeline(query = {}) {
  const { search, date, fromDate, toDate, period, refDate } = query;
  const match = {};

  if (search) {
    match.description = new RegExp(escapeRegex(search.trim()), 'i');
  }

  if (period) {
    const range = getPeriodRange(period, refDate || date);
    if (!range) {
      return { error: `Invalid period. Use one of: ${VALID_PERIODS.join(', ')}.` };
    }
    match.effectiveDate = { $gte: range.start, $lt: range.end };
  } else if (fromDate || toDate) {
    const dateMatch = {};
    if (fromDate) {
      const start = parseDateOnly(fromDate);
      if (start) dateMatch.$gte = start;
    }
    if (toDate) {
      const endStart = parseDateOnly(toDate);
      if (endStart) {
        dateMatch.$lt = new Date(Date.UTC(endStart.getUTCFullYear(), endStart.getUTCMonth(), endStart.getUTCDate() + 1));
      }
    }
    if (Object.keys(dateMatch).length) {
      match.effectiveDate = dateMatch;
    }
  } else if (date) {
    const start = parseDateOnly(date);
    if (start) {
      const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + 1));
      match.effectiveDate = { $gte: start, $lt: end };
    }
  }

  return {
    pipeline: [
      {
        $addFields: {
          effectiveDate: {
            $ifNull: [
              { $convert: { input: '$expenseDate', to: 'date', onError: null, onNull: null } },
              '$createdAt',
            ],
          },
        },
      },
      { $match: match },
      { $sort: { effectiveDate: -1, createdAt: -1 } },
      {
        $project: {
          description: 1,
          amount: 1,
          expenseDate: { $ifNull: ['$expenseDate', null] },
          createdAt: 1,
          updatedAt: 1,
        },
      },
    ],
  };
}

export async function listExpenses(req, res, next) {
  try {
    const { pipeline, error } = buildExpensePipeline(req.query);
    if (error) return res.status(400).json({ message: error });
    const records = await Expense.aggregate(pipeline);
    res.json(records);
  } catch (error) {
    next(error);
  }
}

export async function exportExpenses(req, res, next) {
  try {
    const { pipeline, error } = buildExpensePipeline(req.query);
    if (error) return res.status(400).json({ message: error });
    const records = await Expense.aggregate(pipeline);
    const workbook = await buildExpensesWorkbook(records);
    const periodTag = req.query.period
      ? `_${String(req.query.period).trim().replace(/^\w/, (c) => c.toUpperCase())}`
      : '';
    await sendWorkbook(res, workbook, buildExportFilename(`Shine_Expense_Log${periodTag}`));
  } catch (error) {
    next(error);
  }
}

export async function createExpense(req, res, next) {
  try {
    const { description, amount, expenseDate } = req.body || {};

    const parsedDate = parseInputDate(expenseDate);
    if (!parsedDate.valid) {
      return res.status(400).json({ message: 'Invalid expense date.' });
    }

    const record = await Expense.create({
      description,
      amount,
      expenseDate: parsedDate.date || getTodayUtcDate(),
    });

    res.status(201).json(record);
  } catch (error) {
    next(error);
  }
}

export async function updateExpense(req, res, next) {
  try {
    const { description, amount, expenseDate } = req.body || {};
    const updates = {};

    if (description !== undefined) updates.description = description;
    if (amount !== undefined) updates.amount = amount;

    if (expenseDate !== undefined) {
      if (expenseDate === null || expenseDate === '') {
        return res.status(400).json({ message: 'Please provide a valid expense date.' });
      }
      const parsedDate = parseInputDate(expenseDate);
      if (!parsedDate.valid || !parsedDate.date) {
        return res.status(400).json({ message: 'Invalid expense date.' });
      }
      updates.expenseDate = parsedDate.date;
    }

    const record = await Expense.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.json(record);
  } catch (error) {
    next(error);
  }
}

export async function deleteExpense(req, res, next) {
  try {
    const record = await Expense.findByIdAndDelete(req.params.id);
    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
