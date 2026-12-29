const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const VALID_PERIODS = ['daily', 'weekly', 'monthly', 'yearly'];

export function parseDateOnly(value) {
  if (typeof value !== 'string') return null;
  const match = value.trim().match(DATE_ONLY_REGEX);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

export function parseInputDate(value) {
  if (value === undefined || value === null || value === '') return { valid: true, date: null };

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return { valid: true, date: null };
    if (DATE_ONLY_REGEX.test(trimmed)) {
      const parsed = parseDateOnly(trimmed);
      return parsed ? { valid: true, date: parsed } : { valid: false, date: null };
    }
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? { valid: false, date: null } : { valid: true, date: parsed };
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? { valid: false, date: null } : { valid: true, date: parsed };
}

export function getTodayUtcDate() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
}

export function formatUtcDateKey(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatUtcMonthKey(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function formatShortUtcDate(date, includeYear = false) {
  const day = date.getUTCDate();
  const month = MONTH_NAMES[date.getUTCMonth()];
  return includeYear ? `${day} ${month} ${date.getUTCFullYear()}` : `${day} ${month}`;
}

export function getPeriodRange(rawPeriod = 'monthly', refDateInput) {
  const period = String(rawPeriod || 'monthly').trim().toLowerCase();
  if (!VALID_PERIODS.includes(period)) {
    return null;
  }

  const refDate = (typeof refDateInput === 'string' && parseDateOnly(refDateInput)) || getTodayUtcDate();
  const year = refDate.getUTCFullYear();
  const month = refDate.getUTCMonth();
  const day = refDate.getUTCDate();

  let start;
  let end;
  let label;
  let rangeText;
  let groupFormat;
  const buckets = [];

  if (period === 'daily') {
    start = new Date(Date.UTC(year, month, day));
    end = new Date(Date.UTC(year, month, day + 1));
    label = 'Today';
    rangeText = formatShortUtcDate(start, true);
    groupFormat = '%Y-%m-%d';
    buckets.push({
      key: formatUtcDateKey(start),
      label: formatShortUtcDate(start),
      fullLabel: formatShortUtcDate(start, true),
    });
  } else if (period === 'weekly') {
    const dayOfWeek = refDate.getUTCDay(); // Sunday = 0
    start = new Date(Date.UTC(year, month, day - dayOfWeek));
    end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + 7));
    const inclusiveEnd = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate() - 1));
    const crossesYear = start.getUTCFullYear() !== inclusiveEnd.getUTCFullYear();
    label = 'This Week';
    rangeText = `${formatShortUtcDate(start, crossesYear)} – ${formatShortUtcDate(inclusiveEnd, true)}`;
    groupFormat = '%Y-%m-%d';

    for (let i = 0; i < 7; i += 1) {
      const current = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + i));
      buckets.push({
        key: formatUtcDateKey(current),
        label: `${DAY_NAMES[current.getUTCDay()]} ${current.getUTCDate()}`,
        fullLabel: `${DAY_NAMES[current.getUTCDay()]}, ${formatShortUtcDate(current, true)}`,
      });
    }
  } else if (period === 'monthly') {
    start = new Date(Date.UTC(year, month, 1));
    end = new Date(Date.UTC(year, month + 1, 1));
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    label = 'This Month';
    rangeText = `${MONTH_NAMES[month]} ${year}`;
    groupFormat = '%Y-%m-%d';

    for (let d = 1; d <= daysInMonth; d += 1) {
      const current = new Date(Date.UTC(year, month, d));
      buckets.push({
        key: formatUtcDateKey(current),
        label: String(d),
        fullLabel: formatShortUtcDate(current, true),
      });
    }
  } else {
    start = new Date(Date.UTC(year, 0, 1));
    end = new Date(Date.UTC(year + 1, 0, 1));
    label = 'This Year';
    rangeText = String(year);
    groupFormat = '%Y-%m';

    for (let m = 0; m < 12; m += 1) {
      const current = new Date(Date.UTC(year, m, 1));
      buckets.push({
        key: formatUtcMonthKey(current),
        label: MONTH_NAMES[m],
        fullLabel: `${MONTH_NAMES[m]} ${year}`,
      });
    }
  }

  return { period, start, end, label, rangeText, groupFormat, buckets };
}
