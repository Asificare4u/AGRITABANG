import React, { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { supabase } from "../../lib/supabaseClient";
import LoginAbout from "../../components/LoginAbout.jsx";
import PasswordField from "../../components/PasswordField.jsx";
import SavedAccounts from "../../components/SavedAccounts.jsx";
import ForgotPassword from "../../components/ForgotPassword.jsx";
import DataPrivacyModal from "../../components/DataPrivacyModal.jsx";
import { saveAccount } from "../../lib/savedAccounts";

export default function Login() {
  const { login, logout, session, role, loading, profileError } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [remember, setRemember] = useState(true);
  const [savedTick, setSavedTick] = useState(0);
  const [mode, setMode] = useState("login"); // "login" or "reset" (forgot password)
  const [notice, setNotice] = useState("");
  const [privacyOpen, setPrivacyOpen] = useState(false);
  // The saved accounts list is hidden. It floats under the Password box only while the user is in that box.
  const [savedFor, setSavedFor] = useState(null);   // "password" or null (hidden)
  const floatRef = useRef(null);
  const quietRef = useRef(false);                   // true for a moment after an account is picked, so the list does not pop open again

  // the Password box of this form (sits inside a [data-field="password"] wrapper)
  const isPasswordBox = (t) => !!t && t.tagName === "INPUT" && t.closest("[data-field]")?.dataset.field === "password" && t.type !== "checkbox";

  // close the floating list: click anywhere else, move to another control, or press Esc
  useEffect(() => {
    if (!savedFor) return undefined;
    const inside = (t) => !!t && ((floatRef.current && floatRef.current.contains(t)) || isPasswordBox(t));
    const away = (e) => { if (!inside(e.target)) setSavedFor(null); };
    const esc = (e) => { if (e.key === "Escape") setSavedFor(null); };
    document.addEventListener("mousedown", away);
    document.addEventListener("touchstart", away);
    document.addEventListener("focusin", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("touchstart", away);
      document.removeEventListener("focusin", away);
      document.removeEventListener("keydown", esc);
    };
  }, [savedFor]);

  // keep the floating list inside the login card: it is only as tall as the space left under its box (it scrolls if needed)
  useEffect(() => {
    const el = floatRef.current;
    const card = el && el.closest(".login-card");
    if (!el || !card) return;
    const room = card.getBoundingClientRect().bottom - el.getBoundingClientRect().top - 14;
    el.style.maxHeight = `${Math.max(150, Math.min(300, room))}px`;
  }, [savedFor]);

  function openSaved(e) {
    if (quietRef.current || !isPasswordBox(e.target)) return;
    setSavedFor("password");
  }
  function pickAccount(a) {
    setEmail(a.email); setPassword(""); setError("");
    setSavedFor(null);
    quietRef.current = true;
    setTimeout(() => {
      document.getElementById("login-password")?.focus();
      setTimeout(() => { quietRef.current = false; }, 300);
    }, 0);
  }

  if (!loading && session && role) return <Navigate to={`/${role}`} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await login(email, password);
      // The account's own role decides where it goes: Farmer, ADMIN or Association President.
      const { data: profileRow, error: profileErr } = await supabase
        .from("profiles").select("role, full_name").eq("id", data.user.id).single();
      if (profileErr || !profileRow) {
        await supabase.auth.signOut();
        setError("Could not verify this account's role. Please try again.");
        return;
      }
      if (remember) { saveAccount({ email, role: profileRow.role, name: profileRow.full_name }); setSavedTick((t) => t + 1); }
      // AuthContext's onAuthStateChange picks up the session and fills in `role`;
      // the <Navigate> at the top then opens the right page automatically.
    } catch (err) {
      const m = err.message || "Invalid email or password.";
      setError(/invalid login/i.test(m) ? `${m}. Farmer forgot the password? Tap "Forgot password?" and ask the ADMIN for a reset token.` : m);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-screen">
      <div className="login-split">
      <LoginAbout />
      <div className="login-card">
        <div className="login-brand">
          <img src="/agritabang-logo.png" alt="AgriTabang" width="56" height="56" style={{ objectFit: "contain" }} />
          <div>
            <span className="login-brand-name">Agri<em>Tabang</em></span>
            <span className="login-brand-tag">Farmer Profiling &amp; Assistance Management System</span>
          </div>
        </div>

        {!loading && session && !role && profileError && (
          <div className="hint-text" style={{ color: "var(--danger)", background: "var(--cream)", border: "1px solid var(--cream-2)", borderRadius: 8, padding: "10px 12px", marginBottom: 14 }}>
            <i className="fa-solid fa-triangle-exclamation"></i> {profileError}
            <div style={{ marginTop: 8 }}>
              <button type="button" className="btn-ghost" onClick={async () => { await logout(); }}>Sign out and try again</button>
            </div>
          </div>
        )}

        {notice && mode === "login" && (
          <p className="hint-text" style={{ color: "var(--forest-deep)", background: "var(--sage-pale)", borderRadius: 8, padding: "10px 12px", marginBottom: 12 }}><i className="fa-solid fa-circle-check"></i> {notice}</p>
        )}

        {mode === "reset" ? (
          <ForgotPassword
            defaultEmail={email}
            onBack={() => setMode("login")}
            onDone={(doneEmail) => { setEmail(doneEmail); setPassword(""); setError(""); setNotice("Password changed. Sign in with your new password."); setMode("login"); }}
          />
        ) : (
          <>
          <style>{`
            .login-saved-float{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:40;max-height:300px;overflow-y:auto;
              background:var(--white);border:1px solid var(--sage-pale);border-radius:14px;box-shadow:var(--shadow-lift);padding:12px 12px 4px;}
            .login-saved-float:empty{display:none;}
          `}</style>

          <form onSubmit={handleSubmit} className="modal-body" onFocus={openSaved} onClick={openSaved}>
            <div data-field="email" style={{ position: "relative" }}>
              <label>Email <input type="email" name="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="e.g. renante.salvana@example.com" required /></label>
            </div>
            <div data-field="password" style={{ position: "relative" }}>
              <PasswordField value={password} onChange={(e) => setPassword(e.target.value)} />
              {savedFor === "password" && <div className="login-saved-float" ref={floatRef}><SavedAccounts refreshKey={savedTick} onPick={pickAccount} /></div>}
            </div>
            <label className="remember-row"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember this account on this device</label>
            <button type="button" className="login-forgot" onClick={() => { setError(""); setNotice(""); setMode("reset"); }}>Forgot password? (Farmers)</button>
            {error && <p className="hint-text" style={{ color: "var(--danger)" }}><i className="fa-solid fa-triangle-exclamation"></i> {error}</p>}
            <button type="submit" className="btn-primary login-submit" disabled={submitting}>
              {submitting ? <><i className="fa-solid fa-spinner fa-spin"></i> Signing in…</> : <><i className="fa-solid fa-right-to-bracket"></i> Sign In</>}
            </button>
          </form>

          </>
        )}

        <div className="login-security-note">
          <i className="fa-solid fa-shield-halved"></i>
          <div>
            <span>Protected by Supabase Authentication &amp; Row-Level Security (RLS) — each role only accesses the modules it is authorized for.</span>
            <div>
              <button type="button" className="dp-login-trigger" onClick={() => setPrivacyOpen(true)}>
                <i className="fa-solid fa-user-shield" aria-hidden="true"></i> Data Privacy Statement
              </button>
            </div>
          </div>
        </div>
      </div>
      </div>
      <DataPrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
}