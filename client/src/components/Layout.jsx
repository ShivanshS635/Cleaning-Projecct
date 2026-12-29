import { NavLink, Outlet, useLocation } from "react-router-dom";
import { LayoutDashboard, ClipboardList, ReceiptText, Menu, X, ArrowUpRight } from "lucide-react";
import { useState } from "react";

const navItems = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/daily", label: "Daily records", icon: ClipboardList },
  { to: "/expenses", label: "Expenses", icon: ReceiptText },
];

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const current = navItems.find((item) => item.to === location.pathname);
  const pageName = current?.label || "Overview";

  return (
    <div className="app-shell">
      {mobileOpen && <button className="mobile-scrim" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand-lockup">
          <img className="brand-logo" src="/shine-group-emblem.png" alt="Shine Group" />
          <div className="brand-name">SHINE <span>GROUP</span><small>OF SERVICES</small></div>
          <button className="mobile-close icon-button" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={19}/></button>
        </div>

        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="sidebar-nav">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
              {to === "/" && <span className="nav-dot" />}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span className="note-mark">◈</span>
            <p>Clarity in every<br/>part of your business.</p>
          </div>
          <div className="sidebar-footer">
            <div className="avatar">SG</div>
            <div className="sidebar-user"><strong>Business workspace</strong><span>Shine Group account</span></div>
            <ArrowUpRight size={15} className="sidebar-external"/>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={20}/></button>
          <div className="breadcrumb"><span>WORKSPACE</span><i>/</i><strong>{pageName.toUpperCase()}</strong></div>
          <div className="topbar-right"><span className="status-indicator"/><span>YOUR BUSINESS OVERVIEW</span></div>
        </header>
        <div className="page-container"><Outlet /></div>
        <footer className="app-footer"><span>© {new Date().getFullYear()} SHINE GROUP</span><span>BUILT FOR BETTER BUSINESS DAYS.</span></footer>
      </main>

      <nav className="mobile-bottom-nav" aria-label="Primary mobile navigation">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `mobile-bottom-link ${isActive ? "active" : ""}`}
          >
            <Icon size={19} strokeWidth={1.9} />
            <span>{label === "Daily records" ? "Daily" : label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
