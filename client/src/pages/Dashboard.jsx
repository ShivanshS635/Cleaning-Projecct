import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ArrowRight, Wallet, TrendingUp, Receipt, ClipboardList, RefreshCw } from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip
} from "recharts";
import api from "../services/api";

const money = (value) => new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 0
}).format(Number(value) || 0);

const unwrap = (response) => response?.data?.data ?? response?.data ?? response ?? {};

function MetricCard({ label, value, note, icon: Icon, tone = "" }) {
  return (
    <article className={`metric-card ${tone}`}>
      <div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon size={17}/></span></div>
      <strong>{money(value)}</strong>
      <p>{note}</p>
    </article>
  );
}

export default function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [records, setRecords] = useState([]);
  const [period, setPeriod] = useState("weekly");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      const [dashboardResponse, dailyResponse] = await Promise.all([
        api.get("/dashboard"),
        api.get("/daily"),
      ]);
      const data = unwrap(dashboardResponse);
      const dailyData = unwrap(dailyResponse);
      setDashboard(data);
      setRecords(Array.isArray(dailyData) ? dailyData : dailyData.records || dailyData.dailyRecords || []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your business overview.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadDashboard(); }, []);

  const summary = dashboard?.summaries?.[period];
  const chartData = useMemo(() => {
    if (!summary) return [];
    if (Array.isArray(summary)) return summary;
    return summary.data || summary.items || [];
  }, [summary]);

  const accountBreakdown = dashboard?.accountBreakdown || [];
  const recentRecords = [...records].sort((a, b) =>
    new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0)
  ).slice(0, 5);

  return (
    <div className="page-stack">
      <section className="page-intro dashboard-intro">
        <div>
          <p className="eyebrow">YOUR BUSINESS, AT A GLANCE</p>
          <h1>Make every <em>number</em><br/>count.</h1>
          <p className="intro-copy">A clearer view of the work, the money, and everything in between.</p>
        </div>
        <button className="button button-secondary refresh-button" onClick={loadDashboard} disabled={loading}>
          <RefreshCw size={15} className={loading ? "spin" : ""}/> Refresh overview
        </button>
      </section>

      {error && <div className="inline-alert">{error}</div>}

      <section className="profit-hero">
        <div className="profit-hero-top">
          <div><span className="dark-eyebrow">NET PROFIT</span><span className="hero-period">ALL-TIME OVERVIEW</span></div>
          <span className="hero-symbol">◈</span>
        </div>
        <div className="profit-value">{loading ? "—" : money(dashboard?.netProfit)}</div>
        <div className="profit-hero-bottom">
          <span>Your recorded profit after expenses</span>
          <span className="hero-caption">SHINE GROUP / 01</span>
        </div>
      </section>

      <section className="metric-grid">
        <MetricCard label="RECORDED PROFIT" value={dashboard?.totalProfit} note="Profit entered in daily records" icon={TrendingUp}/>
        <MetricCard label="TOTAL EXPENSES" value={dashboard?.totalExpenses} note="Business expenses recorded" icon={Receipt}/>
        <MetricCard label="CLEANER PAYMENTS" value={dashboard?.totalCleanerAmount} note="Total cleaner amounts recorded" icon={Wallet}/>
        <article className="metric-card metric-card-sage">
          <div className="metric-top"><span>DAILY RECORDS</span><span className="metric-icon"><ClipboardList size={17}/></span></div>
          <strong>{loading ? "—" : Number(dashboard?.totalRecords || records.length || 0).toLocaleString("en-IN")}</strong>
          <p>Entries in your business ledger</p>
        </article>
      </section>

      <section className="content-grid">
        <article className="surface-card chart-card">
          <div className="section-heading">
            <div><p className="eyebrow">MONEY IN MOTION</p><h2>Profit activity</h2></div>
            <div className="segmented-control">
              {["daily", "weekly", "monthly"].map((item) => <button key={item} className={period === item ? "selected" : ""} onClick={() => setPeriod(item)}>{item}</button>)}
            </div>
          </div>
          {chartData.length ? (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}>
                  <defs><linearGradient id="profitFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#91A77D" stopOpacity={0.28}/><stop offset="100%" stopColor="#91A77D" stopOpacity={0.015}/></linearGradient></defs>
                  <CartesianGrid stroke="#EAEAE2" vertical={false}/>
                  <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fill: "#858A7F", fontSize: 11 }} tickFormatter={(value) => String(value).slice(0, 10)}/>
                  <YAxis tickLine={false} axisLine={false} tick={{ fill: "#858A7F", fontSize: 11 }} tickFormatter={(value) => `$${value}`}/>
                  <Tooltip formatter={(value) => money(value)} contentStyle={{ border: "1px solid #E7E7DE", borderRadius: 12, fontSize: 12 }}/>
                  <Area type="monotone" dataKey="profit" stroke="#526B45" strokeWidth={2.5} fill="url(#profitFill)" activeDot={{ r: 4, fill: "#526B45" }}/>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : <div className="empty-chart">{loading ? "Loading your activity…" : "Your profit activity will appear here once records are available."}</div>}
        </article>

        <article className="surface-card account-card">
          <div className="section-heading"><div><p className="eyebrow">WHERE IT'S RECORDED</p><h2>Account breakdown</h2></div></div>
          {accountBreakdown.length ? <div className="account-list">
            {accountBreakdown.map((account) => <div className="account-row" key={account._id}>
              <div className="account-row-main"><span className="account-bullet"/><strong>{account._id || "Unspecified"}</strong></div>
              <div className="account-row-meta"><span>{account.count || 0} records</span><strong>{money(account.profit)}</strong></div>
            </div>)}
          </div> : <div className="empty-state compact">{loading ? "Loading accounts…" : "Account totals will appear here as you add daily records."}</div>}
        </article>
      </section>

      <section className="surface-card recent-card">
        <div className="section-heading">
          <div><p className="eyebrow">LATEST ACTIVITY</p><h2>Recent records</h2></div>
          <Link to="/daily" className="text-link">View all records <ArrowUpRight size={15}/></Link>
        </div>
        {recentRecords.length ? <div className="table-scroll"><table className="data-table">
          <thead><tr><th>DATE</th><th>SUBURB</th><th>CLEANER</th><th>ACCOUNT</th><th className="align-right">PROFIT</th></tr></thead>
          <tbody>{recentRecords.map((record) => <tr key={record._id}>
            <td>{record.createdAt || record.date ? new Date(record.createdAt || record.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}</td>
            <td className="cell-strong">{record.suburbName || "—"}</td><td>{record.cleanerName || "—"}</td><td><span className="account-pill">{record.account || "—"}</span></td><td className="align-right cell-strong">{money(record.profit)}</td>
          </tr>)}</tbody>
        </table></div> : <div className="empty-state">{loading ? "Loading recent records…" : "No daily records yet. Add your first entry to get started."}<Link to="/daily" className="text-link">Go to daily records <ArrowRight size={14}/></Link></div>}
      </section>
    </div>
  );
}
