import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Search, FileSpreadsheet, Pencil, Trash2, X, ReceiptText } from "lucide-react";
import api from "../services/api";
import Modal from "../components/Modal";
import Toast from "../components/Toast";
import {
  money,
  unwrap,
  toLocalDateParam,
  toDateInputValue,
  formatDisplayDate,
  getExpenseDate,
  isWithinDateRange,
  parseValidDate,
  downloadExcelFile,
  buildExportFilename,
} from "../utils/formatters";

const makeBlankForm = () => ({ description: "", amount: "", expenseDate: toLocalDateParam() });

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(makeBlankForm);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState({ message: "", type: "success" });
  const notify = (message, type = "success") => setToast({ message, type });

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/expenses");
      const data = unwrap(response);
      setExpenses(Array.isArray(data) ? data : data.expenses || []);
    } catch (error) {
      notify(error.response?.data?.message || "Unable to load expenses.", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  const filtered = useMemo(
    () =>
      expenses
        .filter((expense) => {
          const matchesSearch =
            !search || String(expense.description || "").toLowerCase().includes(search.toLowerCase());
          const dateVal = getExpenseDate(expense);
          return matchesSearch && isWithinDateRange(dateVal, fromDate, toDate);
        })
        .sort((a, b) => {
          const timeA = parseValidDate(getExpenseDate(a))?.getTime() || 0;
          const timeB = parseValidDate(getExpenseDate(b))?.getTime() || 0;
          return timeB - timeA;
        }),
    [expenses, search, fromDate, toDate]
  );

  const total = filtered.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const allTimeTotal = expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  const openCreate = () => {
    setEditing(null);
    setForm(makeBlankForm());
    setModalOpen(true);
  };

  const openEdit = (expense) => {
    setEditing(expense);
    setForm({
      description: expense.description || "",
      amount: expense.amount ?? "",
      expenseDate: toDateInputValue(getExpenseDate(expense)) || toLocalDateParam(),
    });
    setModalOpen(true);
  };

  const saveExpense = async (event) => {
    event.preventDefault();
    if (!form.description.trim() || form.amount === "" || Number(form.amount) < 0) {
      notify("Enter a description and valid amount.", "error");
      return;
    }
    if (!form.expenseDate) {
      notify("Please select an expense date.", "error");
      return;
    }
    const payload = {
      description: form.description.trim(),
      amount: Number(form.amount),
      expenseDate: form.expenseDate,
    };
    setSaving(true);
    try {
      if (editing) await api.put(`/expenses/${editing._id}`, payload);
      else await api.post("/expenses", payload);
      setModalOpen(false);
      notify(editing ? "Expense updated." : "Expense added.");
      await loadExpenses();
    } catch (error) {
      notify(error.response?.data?.message || "Could not save this expense.", "error");
    } finally {
      setSaving(false);
    }
  };

  const removeExpense = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/expenses/${deleteTarget._id}`);
      setDeleteTarget(null);
      notify("Expense deleted.");
      await loadExpenses();
    } catch (error) {
      notify(error.response?.data?.message || "Could not delete this expense.", "error");
    }
  };

  const exportExcel = async () => {
    if (!filtered.length) {
      notify("No matching expenses to export.", "error");
      return;
    }
    setExporting(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (fromDate) params.fromDate = fromDate;
      if (toDate) params.toDate = toDate;

      await downloadExcelFile(api, "/expenses/export", params, buildExportFilename("Shine_Expense_Log"));
      notify(`Exported ${filtered.length} ${filtered.length === 1 ? "expense" : "expenses"} to Excel.`);
    } catch (error) {
      notify(error.message || "Could not export Excel file.", "error");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="page-stack">
      <section className="page-intro page-intro-row">
        <div>
          <p className="eyebrow">THE OUTGOINGS</p>
          <h1>
            Every expense,
            <br />
            <em>accounted for.</em>
          </h1>
          <p className="intro-copy">Know where the money goes. Tracked independently from profit.</p>
        </div>
        <button className="button button-primary" onClick={openCreate}>
          <Plus size={17} /> Add expense
        </button>
      </section>

      <section className="expense-overview">
        <div className="expense-total-panel">
          <div className="expense-panel-top">
            <span className="dark-eyebrow">TOTAL EXPENSES · ALL TIME</span>
            <ReceiptText size={19} />
          </div>
          <strong>{money(allTimeTotal)}</strong>
          <p>
            Across {expenses.length} recorded {expenses.length === 1 ? "expense" : "expenses"}
          </p>
        </div>
        <div className="expense-stat">
          <span>IN CURRENT VIEW</span>
          <strong>{money(total)}</strong>
          <small>{filtered.length} matching entries</small>
        </div>
        <div className="expense-stat expense-stat-sage">
          <span>AVERAGE EXPENSE</span>
          <strong>{money(filtered.length ? total / filtered.length : 0)}</strong>
          <small>Per recorded entry</small>
        </div>
      </section>

      <section className="surface-card records-card">
        <div className="records-toolbar">
          <div>
            <p className="eyebrow">SPENDING HISTORY</p>
            <h2>Your expenses</h2>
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
              placeholder="Search expenses…"
            />
          </div>
          <label className="date-filter">
            <span>FROM</span>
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
          {(search || fromDate || toDate) && (
            <button
              className="clear-filters"
              onClick={() => {
                setSearch("");
                setFromDate("");
                setToDate("");
              }}
            >
              <X size={14} /> Clear
            </button>
          )}
        </div>
        <div className="desktop-table-view">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>EXPENSE DATE</th>
                  <th>DESCRIPTION</th>
                  <th className="align-right">AMOUNT</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((expense) => {
                  const hasExplicitDate = Boolean(expense.expenseDate);
                  return (
                    <tr key={expense._id}>
                      <td>
                        {formatDisplayDate(getExpenseDate(expense))}
                        {!hasExplicitDate && expense.createdAt && (
                          <span className="legacy-date-hint">Recorded date</span>
                        )}
                      </td>
                      <td className="cell-strong">{expense.description || "—"}</td>
                      <td className="align-right cell-strong">{money(expense.amount)}</td>
                      <td>
                        <div className="row-actions">
                          <button onClick={() => openEdit(expense)} aria-label="Edit expense">
                            <Pencil size={15} />
                          </button>
                          <button
                            className="danger-action"
                            onClick={() => setDeleteTarget(expense)}
                            aria-label="Delete expense"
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
            {filtered.map((expense) => {
              const hasExplicitDate = Boolean(expense.expenseDate);
              return (
                <article className="mobile-record-card" key={expense._id} role="listitem">
                  <div className="mobile-card-top">
                    <div className="mobile-card-title-group">
                      <strong>{expense.description || "—"}</strong>
                      <span>
                        {formatDisplayDate(getExpenseDate(expense))}
                        {!hasExplicitDate && expense.createdAt ? " · Recorded date" : ""}
                      </span>
                    </div>
                    <div className="mobile-card-amount">
                      <strong>{money(expense.amount)}</strong>
                      <small>Expense</small>
                    </div>
                  </div>
                  <div className="mobile-card-footer mobile-card-footer-end">
                    <div className="row-actions">
                      <button onClick={() => openEdit(expense)} aria-label="Edit expense">
                        <Pencil size={16} />
                      </button>
                      <button
                        className="danger-action"
                        onClick={() => setDeleteTarget(expense)}
                        aria-label="Delete expense"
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
              ? "Loading expenses…"
              : expenses.length
              ? "No expenses match these filters."
              : "No expenses recorded yet. Add your first expense to begin."}
          </div>
        )}
        <div className="table-foot">
          <span>
            SHOWING {filtered.length} OF {expenses.length} EXPENSES
          </span>
          <span>ALL FIGURES IN USD</span>
        </div>
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit expense" : "New expense"}
        subtitle="Keep a note of every business outlay."
        size="sm"
      >
        <form onSubmit={saveExpense} className="form-stack">
          <div className="field-group">
            <label htmlFor="expense-description">Description</label>
            <input
              id="expense-description"
              autoFocus
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What was this expense for?"
              required
            />
          </div>
          <div className="form-grid-two">
            <div className="field-group">
              <label htmlFor="expense-amount">Amount ($)</label>
              <input
                id="expense-amount"
                type="number"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0.00"
                required
              />
            </div>
            <div className="field-group">
              <label htmlFor="expense-date">Expense date</label>
              <input
                id="expense-date"
                type="date"
                value={form.expenseDate}
                onChange={(e) => setForm({ ...form, expenseDate: e.target.value })}
                required
              />
            </div>
          </div>
          {editing && !editing.expenseDate && (
            <p className="field-hint">
              This older record did not have a saved expense date. Saving will store the selected date.
            </p>
          )}
          <div className="modal-actions">
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button className="button button-primary" disabled={saving}>
              {saving ? "Saving…" : editing ? "Save changes" : "Save expense"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete this expense?"
        subtitle="This action cannot be undone."
        size="sm"
      >
        <p className="confirm-copy">
          This will permanently remove <strong>{deleteTarget?.description || "this expense"}</strong>.
        </p>
        <div className="modal-actions">
          <button className="button button-secondary" onClick={() => setDeleteTarget(null)}>
            Keep expense
          </button>
          <button className="button button-danger" onClick={removeExpense}>
            Delete expense
          </button>
        </div>
      </Modal>
      <Toast {...toast} onClose={() => setToast({ message: "", type: "success" })} />
    </div>
  );
}
