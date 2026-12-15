import DailyRecord from '../models/DailyRecord.js';

export async function listDaily(req, res, next) {
  try {
    const { search, date, account } = req.query;
    const filter = {};
    if (search) {
      const rx = new RegExp(search.trim(), 'i');
      filter.$or = [{ suburbName: rx }, { cleanerName: rx }];
    }
    if (account) filter.account = account;
    if (date) {
      const start = new Date(`${date}T00:00:00.000Z`);
      const end = new Date(`${date}T23:59:59.999Z`);
      if (!Number.isNaN(start.getTime())) filter.entryDate = { $gte: start, $lte: end };
    }
    const records = await DailyRecord.find(filter).sort({ entryDate: -1, createdAt: -1 });
    res.json(records);
  } catch (error) { next(error); }
}

export async function createDaily(req, res, next) {
  try {
    const record = await DailyRecord.create({ ...req.body, entryDate: req.body.entryDate || new Date() });
    res.status(201).json(record);
  } catch (error) { next(error); }
}

export async function updateDaily(req, res, next) {
  try {
    const record = await DailyRecord.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.json(record);
  } catch (error) { next(error); }
}

export async function deleteDaily(req, res, next) {
  try {
    const record = await DailyRecord.findByIdAndDelete(req.params.id);
    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.status(204).end();
  } catch (error) { next(error); }
}
