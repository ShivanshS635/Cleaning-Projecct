import DailyRecord from '../models/DailyRecord.js';
import Expense from '../models/Expense.js';
import { getPeriodRange, VALID_PERIODS } from '../utils/dateUtils.js';

const roundMoney = (value) => Math.round((Number(value) || 0) * 100) / 100;

export async function getDashboard(req, res, next) {
  try {
    const range = getPeriodRange(req.query.period || 'monthly', req.query.date);
    if (!range) {
      return res.status(400).json({
        message: `Invalid period. Use one of: ${VALID_PERIODS.join(', ')}.`,
      });
    }

    const { period, start, end, label, rangeText, groupFormat, buckets } = range;

    const [dailyFacets, expenseFacets] = await Promise.all([
      DailyRecord.aggregate([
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
        { $match: { effectiveDate: { $gte: start, $lt: end } } },
        {
          $facet: {
            counts: [
              {
                $group: {
                  _id: null,
                  totalRecords: { $sum: 1 },
                  completedRecords: {
                    $sum: { $cond: [{ $eq: ['$normalizedStatus', 'Completed'] }, 1, 0] },
                  },
                  pendingRecords: {
                    $sum: { $cond: [{ $eq: ['$normalizedStatus', 'Completed'] }, 0, 1] },
                  },
                },
              },
            ],
            completedTotals: [
              { $match: { normalizedStatus: 'Completed' } },
              {
                $group: {
                  _id: null,
                  profit: { $sum: { $subtract: ['$jobAmount', '$cleanerAmount'] } },
                  cleanerAmount: { $sum: '$cleanerAmount' },
                },
              },
            ],
            accountBreakdown: [
              { $match: { normalizedStatus: 'Completed' } },
              {
                $group: {
                  _id: '$account',
                  profit: { $sum: { $subtract: ['$jobAmount', '$cleanerAmount'] } },
                  cleanerAmount: { $sum: '$cleanerAmount' },
                  count: { $sum: 1 },
                },
              },
              { $sort: { _id: 1 } },
            ],
            chart: [
              { $match: { normalizedStatus: 'Completed' } },
              {
                $group: {
                  _id: {
                    $dateToString: {
                      format: groupFormat,
                      date: '$effectiveDate',
                      timezone: 'UTC',
                    },
                  },
                  profit: { $sum: { $subtract: ['$jobAmount', '$cleanerAmount'] } },
                  count: { $sum: 1 },
                },
              },
            ],
            recentRecords: [
              { $sort: { effectiveDate: -1, createdAt: -1 } },
              { $limit: 5 },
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
                },
              },
            ],
          },
        },
      ]),
      Expense.aggregate([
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
        { $match: { effectiveDate: { $gte: start, $lt: end } } },
        {
          $facet: {
            totals: [
              {
                $group: {
                  _id: null,
                  total: { $sum: '$amount' },
                  count: { $sum: 1 },
                  average: { $avg: '$amount' },
                  highest: { $max: '$amount' },
                },
              },
            ],
            chart: [
              {
                $group: {
                  _id: {
                    $dateToString: {
                      format: groupFormat,
                      date: '$effectiveDate',
                      timezone: 'UTC',
                    },
                  },
                  amount: { $sum: '$amount' },
                  count: { $sum: 1 },
                },
              },
            ],
            recentExpenses: [
              { $sort: { effectiveDate: -1, createdAt: -1 } },
              { $limit: 5 },
              {
                $project: {
                  description: 1,
                  amount: 1,
                  expenseDate: { $ifNull: ['$expenseDate', null] },
                  createdAt: 1,
                },
              },
            ],
          },
        },
      ]),
    ]);

    const dailyResult = dailyFacets[0] || {};
    const counts = dailyResult.counts?.[0] || { totalRecords: 0, completedRecords: 0, pendingRecords: 0 };
    const completedTotals = dailyResult.completedTotals?.[0] || { profit: 0, cleanerAmount: 0 };
    const profitChartMap = new Map((dailyResult.chart || []).map((row) => [row._id, row]));

    const expenseResult = expenseFacets[0] || {};
    const expenseTotals = expenseResult.totals?.[0] || { total: 0, count: 0, average: 0, highest: 0 };
    const expenseChartMap = new Map((expenseResult.chart || []).map((row) => [row._id, row]));

    res.json({
      period,
      dateRange: {
        label,
        rangeText,
        start: start.toISOString(),
        end: end.toISOString(),
      },
      profitOverview: {
        totalProfit: roundMoney(completedTotals.profit),
        totalCleanerAmount: roundMoney(completedTotals.cleanerAmount),
        totalRecords: counts.totalRecords,
        completedRecords: counts.completedRecords,
        pendingRecords: counts.pendingRecords,
        accountBreakdown: (dailyResult.accountBreakdown || []).map((row) => ({
          account: row._id || 'Unspecified',
          profit: roundMoney(row.profit),
          cleanerAmount: roundMoney(row.cleanerAmount),
          count: row.count || 0,
        })),
        chart: buckets.map((bucket) => {
          const hit = profitChartMap.get(bucket.key);
          return {
            key: bucket.key,
            label: bucket.label,
            fullLabel: bucket.fullLabel,
            profit: roundMoney(hit?.profit || 0),
            count: hit?.count || 0,
          };
        }),
        recentRecords: dailyResult.recentRecords || [],
      },
      expenseOverview: {
        totalExpenses: roundMoney(expenseTotals.total),
        expenseCount: expenseTotals.count || 0,
        averageExpense: roundMoney(expenseTotals.average),
        highestExpense: roundMoney(expenseTotals.highest),
        chart: buckets.map((bucket) => {
          const hit = expenseChartMap.get(bucket.key);
          return {
            key: bucket.key,
            label: bucket.label,
            fullLabel: bucket.fullLabel,
            amount: roundMoney(hit?.amount || 0),
            count: hit?.count || 0,
          };
        }),
        recentExpenses: expenseResult.recentExpenses || [],
      },
    });
  } catch (error) {
    next(error);
  }
}
