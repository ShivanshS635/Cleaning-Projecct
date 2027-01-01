import DailyRecord from '../models/DailyRecord.js';
import { getPeriodRange, getTodayUtcDate, parseDateOnly, parseInputDate, VALID_PERIODS } from '../utils/dateUtils.js';
import { buildDailyRecordsWorkbook, buildExportFilename, sendWorkbook } from '../utils/excelExport.js';

const VALID_ACCOUNTS = ['Cleaner Acc', 'Company Acc', 'Cash'];
const VALID_STATUSES = ['Pending', 'Completed'];

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeRecord(doc) {
  if (!doc) return doc;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  obj.accountRecoveryStatus = obj.accountRecoveryStatus === 'Completed' ? 'Completed' : 'Pending';
  return obj;
}

function buildDailyPipeline(query = {}) {
  const { search, date, fromDate, toDate, account, status, period, refDate } = query;
  const match = {};

  if (search) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    match.$or = [
      { suburbName: rx },
      { cleanerName: rx },
      { account: rx },
      { normalizedStatus: rx },
    ];
  }

  if (account && account !== 'all' && VALID_ACCOUNTS.includes(account)) {
    match.account = account;
  }

  if (status === 'Completed') {
    match.normalizedStatus = 'Completed';
  } else if (status === 'Pending') {
    match.normalizedStatus = 'Pending';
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
              { $convert: { input: '$entryDate', to: 'date', onError: null, onNull: null } },
              '$createdAt',
            ],
          },
          normalizedStatus: {
            $cond: [{ $eq: ['$accountRecoveryStatus', 'Completed'] }, 'Completed', 'Pending'],
          },
        },
      },
      { $match: match },
      { $sort: { effectiveDate: -1, createdAt: -1 } },
      {
        $project: {
          suburbName: 1,
          cleanerName: 1,
          cleanerAmount: 1,
          jobAmount: 1,
          account: 1,
          accountRecoveryStatus: '$normalizedStatus',
          profit: { $subtract: ['$jobAmount', '$cleanerAmount'] },
          entryDate: { $ifNull: ['$entryDate', '$createdAt'] },
          createdAt: 1,
          updatedAt: 1,
        },
      },
    ],
  };
}

export async function listDaily(req, res, next) {
  try {
    const { pipeline, error } = buildDailyPipeline(req.query);
    if (error) return res.status(400).json({ message: error });
    const records = await DailyRecord.aggregate(pipeline);
    res.json(records);
  } catch (error) {
    next(error);
  }
}

export async function exportDaily(req, res, next) {
  try {
    const { pipeline, error } = buildDailyPipeline(req.query);
    if (error) return res.status(400).json({ message: error });
    const records = await DailyRecord.aggregate(pipeline);
    const workbook = await buildDailyRecordsWorkbook(records);
    const periodTag = req.query.period
      ? `_${String(req.query.period).trim().replace(/^\w/, (c) => c.toUpperCase())}`
      : '';
    await sendWorkbook(res, workbook, buildExportFilename(`Shine_Daily_Ledger${periodTag}`));
  } catch (error) {
    next(error);
  }
}

export async function createDaily(req, res, next) {
  try {
    const { suburbName, cleanerName, cleanerAmount, account, jobAmount, entryDate, accountRecoveryStatus } = req.body || {};

    const parsedDate = parseInputDate(entryDate);
    if (!parsedDate.valid) {
      return res.status(400).json({ message: 'Invalid entry date.' });
    }

    const status = accountRecoveryStatus === undefined || accountRecoveryStatus === ''
      ? 'Pending'
      : String(accountRecoveryStatus).trim();

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Account recovery status must be Pending or Completed.' });
    }

    const record = await DailyRecord.create({
      suburbName,
      cleanerName,
      cleanerAmount,
      account,
      jobAmount,
      accountRecoveryStatus: status,
      entryDate: parsedDate.date || getTodayUtcDate(),
    });

    res.status(201).json(normalizeRecord(record));
  } catch (error) {
    next(error);
  }
}

export async function updateDaily(req, res, next) {
  try {
    const { suburbName, cleanerName, cleanerAmount, account, jobAmount, entryDate, accountRecoveryStatus } = req.body || {};
    const updates = {};

    if (suburbName !== undefined) updates.suburbName = suburbName;
    if (cleanerName !== undefined) updates.cleanerName = cleanerName;
    if (cleanerAmount !== undefined) updates.cleanerAmount = cleanerAmount;
    if (account !== undefined) updates.account = account;
    if (jobAmount !== undefined) updates.jobAmount = jobAmount;

    if (entryDate !== undefined) {
      if (entryDate === null || entryDate === '') {
        return res.status(400).json({ message: 'Please provide a valid entry date.' });
      }
      const parsedDate = parseInputDate(entryDate);
      if (!parsedDate.valid || !parsedDate.date) {
        return res.status(400).json({ message: 'Invalid entry date.' });
      }
      updates.entryDate = parsedDate.date;
    }

    if (accountRecoveryStatus !== undefined) {
      const status = String(accountRecoveryStatus).trim();
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Account recovery status must be Pending or Completed.' });
      }
      updates.accountRecoveryStatus = status;
    }

    const record = await DailyRecord.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.json(normalizeRecord(record));
  } catch (error) {
    next(error);
  }
}

export async function deleteDaily(req, res, next) {
  try {
    const record = await DailyRecord.findByIdAndDelete(req.params.id);
    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
