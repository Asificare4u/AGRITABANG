import React, { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import Sidebar, { NAV } from "./Sidebar.jsx";
import { logPageView } from "../lib/activity";
import Topbar from "./Topbar.jsx";
import DataPrivacyModal from "./DataPrivacyModal.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { tr } from "../lib/i18n";
import "./backBar.css";
import { useSessionGuard } from "../lib/sessions";
import useTableCards from "../lib/useTableCards";

const ROLE_LABEL = { farmer: "Registered Farmer", admin: "MAO Personnel", president: "Association President" };
const PROFILE_PATH = { farmer: "/farmer/profile", admin: "/admin/profile", president: "/president/profile" };

// "/admin/crops" -> "Crop Approval" (the sidebar label); falls back to the path
function pageLabel(role, pathname) {
  const flat = (NAV[role] || []).flatMap((i) => (i.group ? i.items : [i]));
  const hit = flat.filter((i) => pathname === i.to || pathname.startsWith(`${i.to}/`)).sort((a, b) => b.to.length - a.to.length)[0];
  return hit ? hit.label : pathname;
}

// "← Back" at the upper-left of every page except the dashboard: returns to the page you came from
// (dashboard -> Recent Assistance -> Back = dashboard). With no history it goes to the dashboard.
function BackBar({ role }) {
  const navigate = useNavigate();
  const location = useLocation();
  if (location.pathname.replace(/\/+$/, "") === `/${role}`) return null;
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(`/${role}`));
  return (
    <div className="back-bar">
      <button type="button" className="back-btn" onClick={goBack}><i className="fa-solid fa-arrow-left"></i> {tr("Back")}</button>
    </div>
  );
}

export default function Layout({ role }) {
  useSessionGuard(); // registers this device's session; signs out if it was terminated elsewhere
  useTableCards(role === "farmer"); // farmer tables become cards on phones (all columns visible)
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => { logPageView(location.pathname, pageLabel(role, location.pathname)); }, [location.pathname, role]);

  return (
    <div className="app">
      <Sidebar
        role={role}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((v) => !v)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onOpenPrivacy={() => { setMobileOpen(false); setPrivacyOpen(true); }}
        onLogout={async () => { await logout(); navigate("/login"); }}
      />
      <div className="main-wrap">
        <Topbar
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenPrivacy={() => setPrivacyOpen(true)}
          roleLabel={tr(ROLE_LABEL[role])}
          profilePath={PROFILE_PATH[role]}
        />
        <main className="content">
          <BackBar role={role} />
          <Outlet />
        </main>
      </div>
      <DataPrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
}
