import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Search, FileSpreadsheet, Pencil, Trash2, CalendarDays, X } from "lucide-react";
import api from "../services/api";
import Modal from "../components/Modal";
import Toast from "../components/Toast";
import RecoveryStatusSelect from "../components/RecoveryStatusSelect";
import {
  money,
  unwrap,
  toLocalDateParam,
  toDateInputValue,
  formatDisplayDate,
  getDailyDate,
  getRecoveryStatus,
  isWithinDateRange,
  parseValidDate,
  downloadExcelFile,
  buildExportFilename,
} from "../utils/formatters";

const accounts = ["Cleaner Acc", "Company Acc", "Cash"];
const recoveryStatuses = ["Pending", "Completed"];
const makeBlankForm = () => ({
  entryDate: toLocalDateParam(),
  suburbName: "",
  cleanerName: "",
  cleanerAmount: "",
  jobAmount: "",
  account: "Company Acc",
  accountRecoveryStatus: "Pending",
});

export default function DailyData() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [accountFilter, setAccountFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(makeBlankForm);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [updatingStatusIds, setUpdatingStatusIds] = useState(() => new Set());
  const [toast, setToast] = useState({ message: "", type: "success" });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const notify = (message, type = "success") => setToast({ message, type });

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/daily");
      const data = unwrap(response);
      setRecords(Array.isArray(data) ? data : data.records || data.dailyRecords || []);
    } catch (error) {
      notify(error.response?.data?.message || "Unable to load daily records.", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const filtered = useMemo(
    () =>
      records
        .filter((record) => {
          const term = search.toLowerCase();
          const status = getRecoveryStatus(record);
          const matchesSearch =
            !term ||
            [record.suburbName, record.cleanerName, record.account, status].some((value) =>
              String(value || "").toLowerCase().includes(term)
            );
          const matchesAccount = accountFilter === "all" || record.account === accountFilter;
          const matchesStatus = statusFilter === "all" || status === statusFilter;
          return matchesSearch && matchesAccount && matchesStatus && isWithinDateRange(getDailyDate(record), fromDate, toDate);
        })
        .sort((a, b) => {
          const timeA = parseValidDate(getDailyDate(a))?.getTime() || 0;
          const timeB = parseValidDate(getDailyDate(b))?.getTime() || 0;
          return timeB - timeA;
        }),
    [records, search, accountFilter, statusFilter, fromDate, toDate]
  );

  const totals = useMemo(
    () =>
      filtered.reduce(
        (sum, item) => {
          const isCompleted = getRecoveryStatus(item) === "Completed";
          return {
            cleaner: sum.cleaner + (isCompleted ? Number(item.cleanerAmount) || 0 : 0),
            profit: sum.profit + (isCompleted ? Number(item.jobAmount ?? 0) - (Number(item.cleanerAmount) || 0) : 0),
            completed: sum.completed + (isCompleted ? 1 : 0),
            pending: sum.pending + (isCompleted ? 0 : 1),
          };
        },
        { cleaner: 0, profit: 0, completed: 0, pending: 0 }
      ),
    [filtered]
  );

  const openCreate = () => {
    setEditing(null);
    setForm(makeBlankForm());
    setModalOpen(true);
  };

  const openEdit = (record) => {
    setEditing(record);
    setForm({
      entryDate: toDateInputValue(getDailyDate(record)) || toLocalDateParam(),
      suburbName: record.suburbName || "",
      cleanerName: record.cleanerName || "",
      cleanerAmount: record.cleanerAmount ?? "",
      jobAmount: record.jobAmount ?? "",
      account: record.account || "Company Acc",
      accountRecoveryStatus: getRecoveryStatus(record),
    });
    setModalOpen(true);
  };

  const saveRecord = async (event) => {
    event.preventDefault();
    if (!form.entryDate) {
      notify("Please select a date.", "error");
      return;
    }
    if (!form.suburbName.trim() || !form.cleanerName.trim() || form.cleanerAmount === "" || form.jobAmount === "") {
      notify("Please complete all fields.", "error");
      return;
    }
    const payload = {
      entryDate: form.entryDate,
      suburbName: form.suburbName.trim(),
      cleanerName: form.cleanerName.trim(),
      cleanerAmount: Number(form.cleanerAmount),
      jobAmount: Number(form.jobAmount),
      account: form.account,
      accountRecoveryStatus: form.accountRecoveryStatus,
    };
    setSaving(true);
    try {
      if (editing) await api.put(`/daily/${editing._id}`, payload);
      else await api.post("/daily", payload);
      setModalOpen(false);
      notify(editing ? "Daily record updated." : "Daily record added.");
      await loadRecords();
    } catch (error) {
      notify(error.response?.data?.message || "Could not save this record.", "error");
    } finally {
      setSaving(false);
    }
  };

  const updateRecoveryStatus = async (record, nextStatus) => {
    const id = record._id;
    setUpdatingStatusIds((prev) => new Set(prev).add(id));
    try {
      const response = await api.put(`/daily/${id}`, { accountRecoveryStatus: nextStatus });
      const updated = unwrap(response);
      setRecords((prev) =>
        prev.map((item) =>
          item._id === id
            ? { ...item, ...updated, accountRecoveryStatus: updated?.accountRecoveryStatus || nextStatus }
            : item
        )
      );
      notify(`Recovery status updated to ${nextStatus}.`);
    } catch (error) {
      notify(error.response?.data?.message || "Could not update recovery status.", "error");
    } finally {
      setUpdatingStatusIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const removeRecord = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/daily/${deleteTarget._id}`);
      setDeleteTarget(null);
      notify("Record deleted.");
      await loadRecords();
    } catch (error) {
      notify(error.response?.data?.message || "Could not delete this record.", "error");
    }
  };

  const exportExcel = async () => {
    if (!filtered.length) {
      notify("No matching daily records to export.", "error");
      return;
    }
    setExporting(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (accountFilter !== "all") params.account = accountFilter;
      if (statusFilter !== "all") params.status = statusFilter;
      if (fromDate) params.fromDate = fromDate;
      if (toDate) params.toDate = toDate;

      await downloadExcelFile(api, "/daily/export", params, buildExportFilename("Shine_Daily_Ledger"));
      notify(`Exported ${filtered.length} ${filtered.length === 1 ? "record" : "records"} to Excel.`);
    } catch (error) {
      notify(error.message || "Could not export Excel file.", "error");
    } finally {
      setExporting(false);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setAccountFilter("all");
    setStatusFilter("all");
    setFromDate("");
    setToDate("");
  };

  return (
    <div className="page-stack">
      <section className="page-intro page-intro-row">
        <div>
          <p className="eyebrow">THE DAILY LEDGER</p>
          <h1>
            Every job.
            <br />
            <em>Every detail.</em>
          </h1>
          <p className="intro-copy">A clear record of the work that keeps your business moving.</p>
        </div>
        <button className="button button-primary" onClick={openCreate}>
          <Plus size={17} /> Add daily record
        </button>
      </section>

      <section className="record-summary-grid">
        <div className="summary-tile">
          <span>RECORDS SHOWN</span>
          <strong>{filtered.length}</strong>
          <small>
            {totals.completed} completed · {totals.pending} pending
          </small>
        </div>
        <div className="summary-tile">
          <span>CLEANER PAYMENTS</span>
          <strong>{money(totals.cleaner)}</strong>
          <small>Completed recoveries only</small>
        </div>
        <div className="summary-tile summary-tile-sage">
          <span>COMPLETED PROFIT</span>
          <strong>{money(totals.profit)}</strong>
          <small>Pending recoveries excluded</small>
        </div>
      </section>

      <section className="surface-card records-card">
        <div className="records-toolbar">
          <div>
            <p className="eyebrow">ALL ENTRIES</p>
            <h2>Your daily records</h2>
          </div>
          <button
            className="button button-secondary export-button"
            onClick={exportExcel}
            disabled={exporting || loading}
          >
            <FileSpreadsheet size={15} /> {exporting ? "Exporting…" : "Export Excel"}
          </button>
        </div>
        <div className="filter-bar">
          <div className="search-field">
            <Search size={16} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search suburb, cleaner…"
            />
          </div>
          <select
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            aria-label="Filter by account"
          >
            <option value="all">All accounts</option>
            {accounts.map((account) => (
              <option key={account}>{account}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by account recovery status"
          >
            <option value="all">All statuses</option>
            {recoveryStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <label className="date-filter">
            <CalendarDays size={15} />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label="From date"
            />
          </label>
          <label className="date-filter">
            <span>TO</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="To date"
            />
          </label>
          {(search || accountFilter !== "all" || statusFilter !== "all" || fromDate || toDate) && (
            <button className="clear-filters" onClick={clearFilters}>
              <X size={14} /> Clear
            </button>
          )}
        </div>

        <div className="desktop-table-view">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>DATE</th>
                  <th>SUBURB</th>
                  <th>CLEANER</th>
                  <th>CLEANER AMOUNT</th>
                  <th>ACCOUNT</th>
                  <th>RECOVERY STATUS</th>
                  <th className="align-right">JOB AMOUNT</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((record) => {
                  const status = getRecoveryStatus(record);
                  const isPending = status === "Pending";
                  return (
                    <tr key={record._id}>
                      <td>{formatDisplayDate(getDailyDate(record))}</td>
                      <td className="cell-strong">{record.suburbName || "—"}</td>
                      <td>{record.cleanerName || "—"}</td>
                      <td className={isPending ? "profit-excluded" : ""}>{money(record.cleanerAmount)}</td>
                      <td>
                        <span className="account-pill">{record.account || "—"}</span>
                      </td>
                      <td>
                        <RecoveryStatusSelect
                          status={status}
                          disabled={updatingStatusIds.has(record._id)}
                          recordLabel={record.suburbName || "record"}
                          onChange={(nextStatus) => updateRecoveryStatus(record, nextStatus)}
                        />
                      </td>
                      <td className="align-right cell-strong">
                        {money(record.jobAmount)}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button onClick={() => openEdit(record)} aria-label="Edit record">
                            <Pencil size={15} />
                          </button>
                          <button
                            className="danger-action"
                            onClick={() => setDeleteTarget(record)}
                            aria-label="Delete record"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {filtered.length > 0 && (
          <div className="mobile-card-list" role="list">
            {filtered.map((record) => {
              const status = getRecoveryStatus(record);
              const isPending = status === "Pending";
              return (
                <article className="mobile-record-card" key={record._id} role="listitem">
                  <div className="mobile-card-top">
                    <div className="mobile-card-title-group">
                      <strong>{record.suburbName || "—"}</strong>
                      <span>{formatDisplayDate(getDailyDate(record))}</span>
                    </div>
                    <div className={`mobile-card-amount ${isPending ? "profit-excluded" : ""}`}>
                      <strong>{money(record.jobAmount)}</strong>
                      <small>Job amount</small>
                    </div>
                  </div>
                  <div className="mobile-card-meta">
                    <span>{record.cleanerName || "—"}</span>
                    <span className={isPending ? "profit-excluded" : ""}>
                      Cleaner: {money(record.cleanerAmount)}
                    </span>
                    <span className="account-pill">{record.account || "—"}</span>
                  </div>
                  <div className="mobile-card-footer">
                    <RecoveryStatusSelect
                      status={status}
                      disabled={updatingStatusIds.has(record._id)}
                      recordLabel={record.suburbName || "record"}
                      onChange={(nextStatus) => updateRecoveryStatus(record, nextStatus)}
                    />
                    <div className="row-actions">
                      <button onClick={() => openEdit(record)} aria-label="Edit record">
                        <Pencil size={16} />
                      </button>
                      <button
                        className="danger-action"
                        onClick={() => setDeleteTarget(record)}
                        aria-label="Delete record"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!filtered.length && (
          <div className="empty-state">
            {loading
              ? "Loading daily records…"
              : records.length
              ? "No records match these filters."
              : "Your ledger starts here. Add your first daily record."}
          </div>
        )}
        <div className="table-foot">
          <span>
            SHOWING {filtered.length} OF {records.length} RECORDS
          </span>
          <span>ONLY COMPLETED RECOVERIES COUNT TOWARD PROFIT</span>
        </div>
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit daily record" : "New daily record"}
        subtitle="Record the day's business."
        size="md"
      >
        <form onSubmit={saveRecord} className="form-stack">
          <div className="field-group">
            <label htmlFor="daily-date">Date</label>
            <input
              id="daily-date"
              type="date"
              value={form.entryDate}
              onChange={(e) => setForm({ ...form, entryDate: e.target.value })}
              required
            />
          </div>
          <div className="field-group">
            <label htmlFor="daily-suburb">Suburb name</label>
            <input
              id="daily-suburb"
              autoFocus
              value={form.suburbName}
              onChange={(e) => setForm({ ...form, suburbName: e.target.value })}
              placeholder="e.g. Richmond"
              required
            />
          </div>
          <div className="field-group">
            <label htmlFor="daily-cleaner">Cleaner name</label>
            <input
              id="daily-cleaner"
              value={form.cleanerName}
              onChange={(e) => setForm({ ...form, cleanerName: e.target.value })}
              placeholder="Enter cleaner's name"
              required
            />
          </div>
          <div className="form-grid-two">
            <div className="field-group">
              <label htmlFor="daily-cleaner-amount">Cleaner amount ($)</label>
              <input
                id="daily-cleaner-amount"
                type="number"
                min="0"
                step="0.01"
                value={form.cleanerAmount}
                onChange={(e) => setForm({ ...form, cleanerAmount: e.target.value })}
                placeholder="0.00"
                required
              />
            </div>
            <div className="field-group">
              <label htmlFor="daily-job-amount">Job amount ($)</label>
              <input
                id="daily-job-amount"
                type="number"
                min="0"
                step="0.01"
                value={form.jobAmount}
                onChange={(e) => setForm({ ...form, jobAmount: e.target.value })}
                placeholder="0.00"
                required
              />
            </div>
          </div>
          <div className="form-grid-two">
            <div className="field-group">
              <label htmlFor="daily-account">Account</label>
              <select
                id="daily-account"
                value={form.account}
                onChange={(e) => setForm({ ...form, account: e.target.value })}
              >
                {accounts.map((account) => (
                  <option key={account}>{account}</option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="daily-recovery-status">Account recovery status</label>
              <select
                id="daily-recovery-status"
                value={form.accountRecoveryStatus}
                onChange={(e) => setForm({ ...form, accountRecoveryStatus: e.target.value })}
              >
                {recoveryStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="field-hint">
            Only records marked <strong>Completed</strong> are included in Profit Overview totals and charts.
          </p>
          <div className="modal-actions">
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button className="button button-primary" disabled={saving}>
              {saving ? "Saving…" : editing ? "Save changes" : "Save record"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete this record?"
        subtitle="This action cannot be undone."
        size="sm"
      >
        <p className="confirm-copy">
          This will permanently remove the record for <strong>{deleteTarget?.suburbName || "this entry"}</strong>.
        </p>
        <div className="modal-actions">
          <button className="button button-secondary" onClick={() => setDeleteTarget(null)}>
            Keep record
          </button>
          <button className="button button-danger" onClick={removeRecord}>
            Delete record
          </button>
        </div>
      </Modal>
      <Toast {...toast} onClose={() => setToast({ message: "", type: "success" })} />
    </div>
  );
}
