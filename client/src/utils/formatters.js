export const money = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

export const unwrap = (response) => response?.data?.data ?? response?.data ?? response ?? {};

export function toLocalDateParam(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseValidDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function toDateInputValue(value) {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return value.trim();
  }
  const date = parseValidDate(value);
  if (!date) return "";
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(value, options = {}) {
  const date = parseValidDate(value);
  if (!date) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
    ...options,
  });
}

export function getRecoveryStatus(record) {
  return record?.accountRecoveryStatus === "Completed" ? "Completed" : "Pending";
}

export function getDailyDate(record) {
  return record?.entryDate || record?.createdAt || record?.date || null;
}

export function getExpenseDate(expense) {
  return expense?.expenseDate || expense?.createdAt || expense?.date || null;
}

export function isWithinDateRange(value, fromDate, toDate) {
  if (!fromDate && !toDate) return true;
  const key = toDateInputValue(value);
  if (!key) return false;
  if (fromDate && key < fromDate) return false;
  if (toDate && key > toDate) return false;
  return true;
}

export function buildExportFilename(suffix) {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  const cleanSuffix = String(suffix || "Shine_Report").replace(/[^a-zA-Z0-9_-]+/g, "_");
  return `${y}-${m}-${d}_${hh}-${mm}-${ss}_${cleanSuffix}.xlsx`;
}

export async function downloadExcelFile(apiClient, endpoint, params, filename) {
  try {
    const response = await apiClient.get(endpoint, {
      params,
      responseType: "blob",
    });
    const contentType = response.headers?.["content-type"] || "";
    const blob = new Blob([response.data], {
      type:
        contentType ||
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  } catch (error) {
    // When responseType is 'blob', error JSON payloads arrive as a Blob
    if (error.response?.data instanceof Blob) {
      try {
        const text = await error.response.data.text();
        const parsed = JSON.parse(text);
        if (parsed?.message) {
          throw new Error(parsed.message);
        }
      } catch (parseErr) {
        if (parseErr.message && parseErr.name !== "SyntaxError") {
          throw parseErr;
        }
      }
    }
    throw new Error(
      error.response?.data?.message || error.message || "Could not export Excel file."
    );
  }
}
