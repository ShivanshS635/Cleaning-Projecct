import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Search, Download, Pencil, Trash2, CalendarDays, X, ArrowUpRight } from "lucide-react";
import api from "../services/api";
import Modal from "../components/Modal";
import Toast from "../components/Toast";

const accounts = ["Cleaner Acc", "Company Acc", "Cash"];
const money = (value) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(value) || 0);
const unwrap = (response) => response?.data?.data ?? response?.data ?? response ?? {};
const blankForm = { suburbName: "", cleanerName: "", cleanerAmount: "", account: "Company Acc", profit: "" };

function dateOf(item) {
  const value = item.createdAt || item.date;
  return value ? new Date(value) : null;
}

export default function DailyData() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [accountFilter, setAccountFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);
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
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadRecords(); }, [loadRecords]);

  const filtered = useMemo(() => records.filter((record) => {
    const term = search.toLowerCase();
    const matchesSearch = !term || [record.suburbName, record.cleanerName, record.account].some((value) => String(value || "").toLowerCase().includes(term));
    const matchesAccount = accountFilter === "all" || record.account === accountFilter;
    const date = dateOf(record);
    const matchesFrom = !fromDate || (date && date >= new Date(`${fromDate}T00:00:00`));
    const matchesTo = !toDate || (date && date <= new Date(`${toDate}T23:59:59`));
    return matchesSearch && matchesAccount && matchesFrom && matchesTo;
  }).sort((a, b) => (dateOf(b)?.getTime() || 0) - (dateOf(a)?.getTime() || 0)), [records, search, accountFilter, fromDate, toDate]);

  const totals = useMemo(() => filtered.reduce((sum, item) => ({
    cleaner: sum.cleaner + (Number(item.cleanerAmount) || 0),
    profit: sum.profit + (Number(item.profit) || 0),
  }), { cleaner: 0, profit: 0 }), [filtered]);

  const openCreate = () => { setEditing(null); setForm(blankForm); setModalOpen(true); };
  const openEdit = (record) => {
    setEditing(record);
    setForm({ suburbName: record.suburbName || "", cleanerName: record.cleanerName || "", cleanerAmount: record.cleanerAmount ?? "", account: record.account || "Company Acc", profit: record.profit ?? "" });
    setModalOpen(true);
  };

  const saveRecord = async (event) => {
    event.preventDefault();
    if (!form.suburbName.trim() || !form.cleanerName.trim() || form.cleanerAmount === "" || form.profit === "") {
      notify("Please complete all fields.", "error"); return;
    }
    const payload = { suburbName: form.suburbName.trim(), cleanerName: form.cleanerName.trim(), cleanerAmount: Number(form.cleanerAmount), account: form.account, profit: Number(form.profit) };
    setSaving(true);
    try {
      if (editing) await api.put(`/daily/${editing._id}`, payload);
      else await api.post("/daily", payload);
      setModalOpen(false);
      notify(editing ? "Daily record updated." : "Daily record added.");
      await loadRecords();
    } catch (error) { notify(error.response?.data?.message || "Could not save this record.", "error"); }
    finally { setSaving(false); }
  };

  const removeRecord = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/daily/${deleteTarget._id}`);
      setDeleteTarget(null); notify("Record deleted."); await loadRecords();
    } catch (error) { notify(error.response?.data?.message || "Could not delete this record.", "error"); }
  };

  const exportCsv = () => {
    const rows = [["Date", "Suburb", "Cleaner", "Cleaner Amount", "Account", "Profit"], ...filtered.map((item) => [
      dateOf(item)?.toLocaleDateString("en-IN") || "", item.suburbName || "", item.cleanerName || "", item.cleanerAmount ?? "", item.account || "", item.profit ?? ""
    ])];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a"); link.href = url; link.download = "cleanledger-daily-records.csv"; link.click(); URL.revokeObjectURL(url);
  };

  const clearFilters = () => { setSearch(""); setAccountFilter("all"); setFromDate(""); setToDate(""); };

  return (
    <div className="page-stack">
      <section className="page-intro page-intro-row">
        <div><p className="eyebrow">THE DAILY LEDGER</p><h1>Every job.<br/><em>Every detail.</em></h1><p className="intro-copy">A clear record of the work that keeps your business moving.</p></div>
        <button className="button button-primary" onClick={openCreate}><Plus size={17}/> Add daily record</button>
      </section>

      <section className="record-summary-grid">
        <div className="summary-tile"><span>RECORDS SHOWN</span><strong>{filtered.length}</strong><small>Matching entries</small></div>
        <div className="summary-tile"><span>CLEANER PAYMENTS</span><strong>{money(totals.cleaner)}</strong><small>For current selection</small></div>
        <div className="summary-tile summary-tile-sage"><span>RECORDED PROFIT</span><strong>{money(totals.profit)}</strong><small>For current selection</small></div>
      </section>

      <section className="surface-card records-card">
        <div className="records-toolbar">
          <div><p className="eyebrow">ALL ENTRIES</p><h2>Your daily records</h2></div>
          <button className="button button-secondary export-button" onClick={exportCsv}><Download size={15}/> Export CSV</button>
        </div>
        <div className="filter-bar">
          <div className="search-field"><Search size={16}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search suburb, cleaner…"/></div>
          <select value={accountFilter} onChange={(e) => setAccountFilter(e.target.value)} aria-label="Filter by account"><option value="all">All accounts</option>{accounts.map((account) => <option key={account}>{account}</option>)}</select>
          <label className="date-filter"><CalendarDays size={15}/><input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} aria-label="From date"/></label>
          <label className="date-filter"><span>TO</span><input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} aria-label="To date"/></label>
          {(search || accountFilter !== "all" || fromDate || toDate) && <button className="clear-filters" onClick={clearFilters}><X size={14}/> Clear</button>}
        </div>

        <div className="table-scroll"><table className="data-table">
          <thead><tr><th>DATE</th><th>SUBURB</th><th>CLEANER</th><th>CLEANER AMOUNT</th><th>ACCOUNT</th><th className="align-right">PROFIT</th><th></th></tr></thead>
          <tbody>
            {filtered.map((record) => <tr key={record._id}>
              <td>{dateOf(record)?.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) || "—"}</td>
              <td className="cell-strong">{record.suburbName || "—"}</td><td>{record.cleanerName || "—"}</td>
              <td>{money(record.cleanerAmount)}</td><td><span className="account-pill">{record.account || "—"}</span></td>
              <td className="align-right cell-strong">{money(record.profit)}</td>
              <td><div className="row-actions"><button onClick={() => openEdit(record)} aria-label="Edit record"><Pencil size={15}/></button><button className="danger-action" onClick={() => setDeleteTarget(record)} aria-label="Delete record"><Trash2 size={15}/></button></div></td>
            </tr>)}
          </tbody>
        </table>
        {!filtered.length && <div className="empty-state">{loading ? "Loading daily records…" : records.length ? "No records match these filters." : "Your ledger starts here. Add your first daily record."}</div>}</div>
        <div className="table-foot"><span>SHOWING {filtered.length} OF {records.length} RECORDS</span><span>ALL FIGURES IN USD</span></div>
      </section>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit daily record" : "New daily record"} subtitle="Record the day's business." size="md">
        <form onSubmit={saveRecord} className="form-stack">
          <div className="field-group"><label>Suburb name</label><input autoFocus value={form.suburbName} onChange={(e) => setForm({ ...form, suburbName: e.target.value })} placeholder="e.g. Richmond" required/></div>
          <div className="field-group"><label>Cleaner name</label><input value={form.cleanerName} onChange={(e) => setForm({ ...form, cleanerName: e.target.value })} placeholder="Enter cleaner's name" required/></div>
          <div className="form-grid-two">
            <div className="field-group"><label>Cleaner amount ($)</label><input type="number" min="0" step="0.01" value={form.cleanerAmount} onChange={(e) => setForm({ ...form, cleanerAmount: e.target.value })} placeholder="0.00" required/></div>
            <div className="field-group"><label>Profit ($)</label><input type="number" step="0.01" value={form.profit} onChange={(e) => setForm({ ...form, profit: e.target.value })} placeholder="0.00" required/></div>
          </div>
          <div className="field-group"><label>Account</label><select value={form.account} onChange={(e) => setForm({ ...form, account: e.target.value })}>{accounts.map((account) => <option key={account}>{account}</option>)}</select></div>
          <div className="modal-actions"><button type="button" className="button button-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Save record"}</button></div>
        </form>
      </Modal>

      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete this record?" subtitle="This action cannot be undone." size="sm">
        <p className="confirm-copy">This will permanently remove the record for <strong>{deleteTarget?.suburbName || "this entry"}</strong>.</p>
        <div className="modal-actions"><button className="button button-secondary" onClick={() => setDeleteTarget(null)}>Keep record</button><button className="button button-danger" onClick={removeRecord}>Delete record</button></div>
      </Modal>
      <Toast {...toast} onClose={() => setToast({ message: "", type: "success" })}/>
    </div>
  );
}
