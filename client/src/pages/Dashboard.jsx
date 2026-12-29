import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  Wallet,
  TrendingUp,
  Receipt,
  CheckCircle2,
  Clock3,
  RefreshCw,
  CalendarRange,
  Calculator,
  ArrowUp,
  FileSpreadsheet,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import api from "../services/api";
import Toast from "../components/Toast";
import RecoveryStatusSelect from "../components/RecoveryStatusSelect";
import {
  money,
  unwrap,
  toLocalDateParam,
  formatDisplayDate,
  getDailyDate,
  getExpenseDate,
  getRecoveryStatus,
  downloadExcelFile,
  buildExportFilename,
} from "../utils/formatters";

const PERIOD_OPTIONS = [
  { key: "daily", label: "Daily" },
  { key: "weekly", label: "Weekly" },
  { key: "monthly", label: "Monthly" },
  { key: "yearly", label: "Yearly" },
];

function CurrencyCard({ label, value, note, icon: Icon, tone = "", loading = false }) {
  return (
    <article className={`metric-card ${tone}`}>
      <div className="metric-top">
        <span>{label}</span>
        <span className="metric-icon">
          <Icon size={17} />
        </span>
      </div>
      <strong>{loading ? "—" : money(value)}</strong>
      <p>{note}</p>
    </article>
  );
}

function CountCard({ label, value, note, icon: Icon, tone = "", loading = false }) {
  return (
    <article className={`metric-card ${tone}`}>
      <div className="metric-top">
        <span>{label}</span>
        <span className="metric-icon">
          <Icon size={17} />
        </span>
      </div>
      <strong>{loading ? "—" : Number(value || 0).toLocaleString("en-IN")}</strong>
      <p>{note}</p>
    </article>
  );
}

export default function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [period, setPeriod] = useState("monthly");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingStatusIds, setUpdatingStatusIds] = useState(() => new Set());
  const [exportingType, setExportingType] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });
  const abortRef = useRef(null);

  const loadDashboard = useCallback(async (selectedPeriod) => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError("");
    try {
      const response = await api.get("/dashboard", {
        params: { period: selectedPeriod, date: toLocalDateParam() },
        signal: controller.signal,
      });
      setDashboard(unwrap(response));
    } catch (err) {
      if (err.code === "ERR_CANCELED" || err.name === "CanceledError") return;
      setError(err.response?.data?.message || "Could not load your business overview.");
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }, []);

  const updateRecoveryStatus = async (record, nextStatus) => {
    const id = record._id;
    setUpdatingStatusIds((prev) => new Set(prev).add(id));
    try {
      await api.put(`/daily/${id}`, { accountRecoveryStatus: nextStatus });
      setToast({ message: `Recovery status updated to ${nextStatus}.`, type: "success" });
      await loadDashboard(period);
    } catch (err) {
      setToast({
        message: err.response?.data?.message || "Could not update recovery status.",
        type: "error",
      });
    } finally {
      setUpdatingStatusIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const exportPeriodExcel = async (type) => {
    const isDaily = type === "daily";
    const rowCount = isDaily
      ? Number(profitOverview.totalRecords || 0)
      : Number(expenseOverview.expenseCount || 0);

    if (!rowCount) {
      setToast({
        message: `No ${isDaily ? "daily records" : "expenses"} found for ${periodLabel.toLowerCase()}.`,
        type: "error",
      });
      return;
    }

    setExportingType(type);
    try {
      const endpoint = isDaily ? "/daily/export" : "/expenses/export";
      const periodTag = period.charAt(0).toUpperCase() + period.slice(1);
      const filename = buildExportFilename(
        isDaily ? `Shine_Daily_Ledger_${periodTag}` : `Shine_Expense_Log_${periodTag}`
      );
      await downloadExcelFile(api, endpoint, { period, refDate: toLocalDateParam() }, filename);
      setToast({
        message: `Exported ${periodLabel.toLowerCase()} ${isDaily ? "daily records" : "expenses"} to Excel.`,
        type: "success",
      });
    } catch (err) {
      setToast({ message: err.message || "Could not export Excel file.", type: "error" });
    } finally {
      setExportingType("");
    }
  };

  useEffect(() => {
    loadDashboard(period);
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, [period, loadDashboard]);

  const dateRange = dashboard?.dateRange;
  const periodLabel = dateRange?.label || PERIOD_OPTIONS.find((item) => item.key === period)?.label || "Monthly";
  const rangeText = dateRange?.rangeText || "";

  const profitOverview = dashboard?.profitOverview || {};
  const expenseOverview = dashboard?.expenseOverview || {};

  const profitChart = profitOverview.chart || [];
  const hasProfitChartData = profitChart.some((point) => Number(point.profit) !== 0 || Number(point.count) > 0);
  const accountBreakdown = profitOverview.accountBreakdown || [];
  const recentRecords = profitOverview.recentRecords || [];

  const expenseChart = expenseOverview.chart || [];
  const hasExpenseChartData = expenseChart.some((point) => Number(point.amount) > 0 || Number(point.count) > 0);
  const recentExpenses = expenseOverview.recentExpenses || [];

  return (
    <div className="page-stack">
      <section className="page-intro dashboard-intro">
        <div>
          <p className="eyebrow">YOUR BUSINESS, AT A GLANCE</p>
          <h1>
            Make every <em>number</em>
            <br />
            count.
          </h1>
          <p className="intro-copy">
            Profit and expenses reported independently for crystal-clear tracking.
          </p>
        </div>
        <button
          className="button button-secondary refresh-button"
          onClick={() => loadDashboard(period)}
          disabled={loading}
        >
          <RefreshCw size={15} className={loading ? "spin" : ""} /> Refresh overview
        </button>
      </section>

      <section className="period-toolbar" aria-label="Overview time filter">
        <div className="period-meta">
          <span className="eyebrow">TIME PERIOD</span>
          {rangeText && (
            <span className="period-range-pill">
              <CalendarRange size={13} />
              {rangeText}
            </span>
          )}
        </div>
        <div className="segmented-control period-segmented" role="group" aria-label="Select time period">
          {PERIOD_OPTIONS.map((option) => (
            <button
              key={option.key}
              type="button"
              className={period === option.key ? "selected" : ""}
              aria-pressed={period === option.key}
              onClick={() => setPeriod(option.key)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </section>

      {error && <div className="inline-alert">{error}</div>}

      {/* SECTION 1: PROFIT OVERVIEW (Independent from expenses) */}
      <section className="overview-section" aria-labelledby="profit-overview-heading">
        <div className="overview-section-head">
          <div>
            <p className="eyebrow">DAILY RECORDS · COMPLETED RECOVERIES</p>
            <h2 id="profit-overview-heading">Profit overview</h2>
          </div>
          <span className="section-badge section-badge-profit">Independent profit metric</span>
        </div>

        <div className="profit-hero">
          <div className="profit-hero-top">
            <div>
              <span className="dark-eyebrow">COMPLETED PROFIT</span>
              <span className="hero-period"> · {periodLabel.toUpperCase()}</span>
            </div>
            <span className="hero-symbol">◈</span>
          </div>
          <div className="profit-value">{loading ? "—" : money(profitOverview.totalProfit)}</div>
          <div className="profit-hero-bottom">
            <span>
              Calculated strictly from daily records with Completed recovery status
            </span>
            <span className="hero-caption">
              {loading
                ? "LOADING"
                : `${profitOverview.completedRecords || 0} COMPLETED · ${profitOverview.pendingRecords || 0} PENDING`}
            </span>
          </div>
        </div>

        <div className="metric-grid">
          <CurrencyCard
            label="COMPLETED PROFIT"
            value={profitOverview.totalProfit}
            note="From completed recoveries"
            icon={TrendingUp}
            loading={loading}
          />
          <CurrencyCard
            label="CLEANER PAYMENTS"
            value={profitOverview.totalCleanerAmount}
            note="Completed records only"
            icon={Wallet}
            loading={loading}
          />
          <CountCard
            label="COMPLETED RECORDS"
            value={profitOverview.completedRecords}
            note="Included in profit totals"
            icon={CheckCircle2}
            tone="metric-card-sage"
            loading={loading}
          />
          <CountCard
            label="PENDING RECORDS"
            value={profitOverview.pendingRecords}
            note="Excluded until completed"
            icon={Clock3}
            tone="metric-card-pending"
            loading={loading}
          />
        </div>

        <div className="content-grid">
          <article className="surface-card chart-card">
            <div className="section-heading">
              <div>
                <p className="eyebrow">COMPLETED RECOVERIES ONLY</p>
                <h2>Profit activity</h2>
              </div>
              <span className="period-range-pill">{periodLabel}</span>
            </div>
            {hasProfitChartData ? (
              <div className="chart-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  {period === "daily" ? (
                    <BarChart data={profitChart} margin={{ top: 12, right: 12, left: -12, bottom: 0 }}>
                      <CartesianGrid stroke="#EAEAE2" vertical={false} />
                      <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#858A7F", fontSize: 11 }} />
                      <YAxis tickLine={false} axisLine={false} tick={{ fill: "#858A7F", fontSize: 11 }} tickFormatter={(value) => `$${value}`} />
                      <Tooltip
                        formatter={(value) => [money(value), "Completed profit"]}
                        labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel || ""}
                        contentStyle={{ border: "1px solid #E7E7DE", borderRadius: 12, fontSize: 12 }}
                      />
                      <Bar dataKey="profit" fill="#526B45" radius={[8, 8, 0, 0]} maxBarSize={72} />
                    </BarChart>
                  ) : (
                    <AreaChart data={profitChart} margin={{ top: 12, right: 12, left: -12, bottom: 0 }}>
                      <defs>
                        <linearGradient id="profitFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#91A77D" stopOpacity={0.3} />
                          <stop offset="100%" stopColor="#91A77D" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#EAEAE2" vertical={false} />
                      <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#858A7F", fontSize: 10 }} interval="preserveStartEnd" />
                      <YAxis tickLine={false} axisLine={false} tick={{ fill: "#858A7F", fontSize: 11 }} tickFormatter={(value) => `$${value}`} />
                      <Tooltip
                        formatter={(value) => [money(value), "Completed profit"]}
                        labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel || ""}
                        contentStyle={{ border: "1px solid #E7E7DE", borderRadius: 12, fontSize: 12 }}
                      />
                      <Area
                        type="monotone"
                        dataKey="profit"
                        stroke="#526B45"
                        strokeWidth={2.5}
                        fill="url(#profitFill)"
                        activeDot={{ r: 4, fill: "#526B45" }}
                      />
                    </AreaChart>
                  )}
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="empty-chart">
                {loading
                  ? "Loading profit activity…"
                  : `No completed profit recorded for ${periodLabel.toLowerCase()}.`}
              </div>
            )}
          </article>

          <article className="surface-card account-card">
            <div className="section-heading">
              <div>
                <p className="eyebrow">COMPLETED ONLY · {periodLabel.toUpperCase()}</p>
                <h2>Account breakdown</h2>
              </div>
            </div>
            {accountBreakdown.length ? (
              <div className="account-list">
                {accountBreakdown.map((account) => (
                  <div className="account-row" key={account.account}>
                    <div className="account-row-main">
                      <span className="account-bullet" />
                      <strong>{account.account || "Unspecified"}</strong>
                    </div>
                    <div className="account-row-meta">
                      <span>{account.count || 0} completed</span>
                      <strong>{money(account.profit)}</strong>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state compact">
                {loading
                  ? "Loading accounts…"
                  : `No completed account totals for ${periodLabel.toLowerCase()}.`}
              </div>
            )}
          </article>
        </div>

        <article className="surface-card recent-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">LATEST IN {periodLabel.toUpperCase()}</p>
              <h2>Recent daily records</h2>
            </div>
            <div className="recent-meta-row">
              <button
                type="button"
                className="button button-secondary export-button"
                onClick={() => exportPeriodExcel("daily")}
                disabled={loading || exportingType === "daily"}
              >
                <FileSpreadsheet size={14} /> {exportingType === "daily" ? "Exporting…" : "Export Excel"}
              </button>
              <Link to="/daily" className="text-link">
                View all records <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>
          {recentRecords.length ? (
            <>
              <div className="desktop-table-view">
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>DATE</th>
                        <th>SUBURB</th>
                        <th>CLEANER</th>
                        <th>ACCOUNT</th>
                        <th>RECOVERY STATUS</th>
                        <th className="align-right">PROFIT</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentRecords.map((record) => {
                        const status = getRecoveryStatus(record);
                        const isPending = status === "Pending";
                        return (
                          <tr key={record._id}>
                            <td>{formatDisplayDate(getDailyDate(record))}</td>
                            <td className="cell-strong">{record.suburbName || "—"}</td>
                            <td>{record.cleanerName || "—"}</td>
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
                            <td className={`align-right cell-strong ${isPending ? "profit-excluded" : ""}`}>
                              {money(record.profit)}
                              {isPending && <span className="excluded-hint">Excluded</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="mobile-card-list" role="list">
                {recentRecords.map((record) => {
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
                          <strong>{money(record.profit)}</strong>
                          <small>{isPending ? "Excluded" : "Profit"}</small>
                        </div>
                      </div>
                      <div className="mobile-card-meta">
                        <span>{record.cleanerName || "—"}</span>
                        <span className="account-pill">{record.account || "—"}</span>
                      </div>
                      <div className="mobile-card-footer">
                        <RecoveryStatusSelect
                          status={status}
                          disabled={updatingStatusIds.has(record._id)}
                          recordLabel={record.suburbName || "record"}
                          onChange={(nextStatus) => updateRecoveryStatus(record, nextStatus)}
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="empty-state">
              {loading
                ? "Loading recent records…"
                : `No daily records found for ${periodLabel.toLowerCase()}.`}
              <Link to="/daily" className="text-link">
                Go to daily records <ArrowRight size={14} />
              </Link>
            </div>
          )}
        </article>
      </section>

      {/* SECTION 2: EXPENSE OVERVIEW (Independent from profit) */}
      <section className="overview-section overview-section-expense" aria-labelledby="expense-overview-heading">
        <div className="overview-section-head">
          <div>
            <p className="eyebrow">EXPENSE LEDGER · SEPARATE TRACKING</p>
            <h2 id="expense-overview-heading">Expense overview</h2>
          </div>
          <span className="section-badge section-badge-expense">Independent expense metric</span>
        </div>

        <div className="expense-hero">
          <div className="profit-hero-top">
            <div>
              <span className="dark-eyebrow">TOTAL EXPENSES</span>
              <span className="hero-period"> · {periodLabel.toUpperCase()}</span>
            </div>
            <span className="hero-symbol">◎</span>
          </div>
          <div className="profit-value">{loading ? "—" : money(expenseOverview.totalExpenses)}</div>
          <div className="profit-hero-bottom">
            <span>Calculated independently from expense records using expense date</span>
            <span className="hero-caption">
              {loading
                ? "LOADING"
                : `${expenseOverview.expenseCount || 0} ${expenseOverview.expenseCount === 1 ? "EXPENSE" : "EXPENSES"}`}
            </span>
          </div>
        </div>

        <div className="expense-metric-grid">
          <CountCard
            label="EXPENSE ENTRIES"
            value={expenseOverview.expenseCount}
            note={`Recorded for ${periodLabel.toLowerCase()}`}
            icon={Receipt}
            tone="expense-metric-card"
            loading={loading}
          />
          <CurrencyCard
            label="AVERAGE EXPENSE"
            value={expenseOverview.averageExpense}
            note="Per expense entry"
            icon={Calculator}
            tone="expense-metric-card"
            loading={loading}
          />
          <CurrencyCard
            label="HIGHEST EXPENSE"
            value={expenseOverview.highestExpense}
            note="Largest single entry"
            icon={ArrowUp}
            tone="expense-metric-card expense-metric-warm"
            loading={loading}
          />
        </div>

        <div className="content-grid">
          <article className="surface-card chart-card">
            <div className="section-heading">
              <div>
                <p className="eyebrow">BY EXPENSE DATE</p>
                <h2>Expense activity</h2>
              </div>
              <span className="period-range-pill">{periodLabel}</span>
            </div>
            {hasExpenseChartData ? (
              <div className="chart-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={expenseChart} margin={{ top: 12, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid stroke="#EAEAE2" vertical={false} />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#858A7F", fontSize: 10 }} interval={period === "monthly" ? "preserveStartEnd" : 0} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fill: "#858A7F", fontSize: 11 }} tickFormatter={(value) => `$${value}`} />
                    <Tooltip
                      formatter={(value) => [money(value), "Expenses"]}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel || ""}
                      contentStyle={{ border: "1px solid #E7E7DE", borderRadius: 12, fontSize: 12 }}
                    />
                    <Bar dataKey="amount" fill="#9A5B37" radius={[6, 6, 0, 0]} maxBarSize={period === "daily" ? 72 : 34} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="empty-chart">
                {loading
                  ? "Loading expense activity…"
                  : `No expenses recorded for ${periodLabel.toLowerCase()}.`}
              </div>
            )}
          </article>

          <article className="surface-card recent-card">
            <div className="section-heading">
              <div>
                <p className="eyebrow">LATEST IN {periodLabel.toUpperCase()}</p>
                <h2>Recent expenses</h2>
              </div>
              <div className="recent-meta-row">
                <button
                  type="button"
                  className="button button-secondary export-button"
                  onClick={() => exportPeriodExcel("expenses")}
                  disabled={loading || exportingType === "expenses"}
                >
                  <FileSpreadsheet size={14} /> {exportingType === "expenses" ? "Exporting…" : "Export Excel"}
                </button>
                <Link to="/expenses" className="text-link">
                  View all <ArrowUpRight size={15} />
                </Link>
              </div>
            </div>
            {recentExpenses.length ? (
              <>
                <div className="desktop-table-view">
                  <div className="table-scroll">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>EXPENSE DATE</th>
                          <th>DESCRIPTION</th>
                          <th className="align-right">AMOUNT</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentExpenses.map((expense) => (
                          <tr key={expense._id}>
                            <td>
                              {formatDisplayDate(getExpenseDate(expense))}
                              {!expense.expenseDate && expense.createdAt && (
                                <span className="legacy-date-hint">Recorded date</span>
                              )}
                            </td>
                            <td className="cell-strong">{expense.description || "—"}</td>
                            <td className="align-right cell-strong">{money(expense.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div className="mobile-card-list" role="list">
                  {recentExpenses.map((expense) => (
                    <article className="mobile-record-card" key={expense._id} role="listitem">
                      <div className="mobile-card-top">
                        <div className="mobile-card-title-group">
                          <strong>{expense.description || "—"}</strong>
                          <span>
                            {formatDisplayDate(getExpenseDate(expense))}
                            {!expense.expenseDate && expense.createdAt ? " · Recorded date" : ""}
                          </span>
                        </div>
                        <div className="mobile-card-amount">
                          <strong>{money(expense.amount)}</strong>
                          <small>Expense</small>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <div className="empty-state compact">
                {loading
                  ? "Loading expenses…"
                  : `No expenses found for ${periodLabel.toLowerCase()}.`}
                <Link to="/expenses" className="text-link">
                  Go to expenses <ArrowRight size={14} />
                </Link>
              </div>
            )}
          </article>
        </div>
      </section>
      <Toast {...toast} onClose={() => setToast({ message: "", type: "success" })} />
    </div>
  );
}
