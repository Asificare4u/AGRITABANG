import React, { useEffect } from "react";
import { tr } from "../lib/i18n";
import "./dataPrivacy.css";

const PILLARS = [
  { icon: "fa-ban", title: "Never sold", desc: "Not used for ads" },
  { icon: "fa-key", title: "Role-based access", desc: "Each role sees only its own pages" },
  { icon: "fa-lock", title: "Secure connection", desc: "HTTPS" },
  { icon: "fa-user", title: "You are in control", desc: "Ask to see or fix your data" },
];

const COLLECTED_GROUPS = [
  {
    icon: "fa-user",
    tone: "green",
    title: "About you",
    desc: "Name, sex, birth date, address, mobile number, email, photo, signature",
  },
  {
    icon: "fa-id-card",
    tone: "gold",
    title: "RSBSA details",
    desc: "Mother's maiden name, spouse, education, civil status, government ID, 4Ps / PWD / IP status",
  },
  {
    icon: "fa-seedling",
    tone: "leaf",
    title: "Farm, crops & harvest",
    desc: "Farm parcels, land area, tenure, registered crops, planting & harvest records, yield reports",
  },
  {
    icon: "fa-hand-holding-dollar",
    tone: "blue",
    title: "Assistance & crop insurance",
    desc: "Assistance applications and releases, PCIC insurance applications, damage claim forms, proof photos",
  },
  {
    icon: "fa-desktop",
    tone: "soil",
    title: "Security & activity logs",
    desc: "Sign-in history, device and browser info, active sessions, and page or action logs for account safety",
  },
];

export default function DataPrivacyModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-overlay dp-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dp-modal-title"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal dp-modal">
        <div className="dp-head">
          <h3 id="dp-modal-title">
            <i className="fa-solid fa-user-shield" aria-hidden="true"></i> {tr("Data Privacy Statement")}
          </h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label={tr("Close")}>&times;</button>
        </div>

        <div className="dp-scroll">
          <div className="dp-hero">
            <div className="dp-hero-badge" aria-hidden="true">
              <i className="fa-solid fa-shield-halved"></i>
            </div>
            <div className="dp-hero-text">
              <h4>
                {tr("Your data is safe with")} <em>AgriTabang</em>
              </h4>
              <p>
                {tr("Barangay Lindaban, Manolo Fortich, Bukidnon · Data Privacy Act of 2012 (Republic Act No. 10173)")}
              </p>
            </div>
          </div>

          <div className="dp-pillars">
            {PILLARS.map((p) => (
              <div className="dp-pillar" key={p.title}>
                <div className="dp-pillar-icon" aria-hidden="true">
                  <i className={`fa-solid ${p.icon}`}></i>
                </div>
                <b>{tr(p.title)}</b>
                <span>{tr(p.desc)}</span>
              </div>
            ))}
          </div>

          <div className="dp-section">
            <h5 className="dp-sec-title">
              <span className="dp-num">1</span> {tr("What we collect")}
            </h5>
            {COLLECTED_GROUPS.map((g) => (
              <div className="dp-item" key={g.title}>
                <div className={`dp-item-icon ${g.tone}`} aria-hidden="true">
                  <i className={`fa-solid ${g.icon}`}></i>
                </div>
                <div className="dp-item-body">
                  <b>{tr(g.title)}</b>
                  <p>{tr(g.desc)}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="dp-section">
            <h5 className="dp-sec-title">
              <span className="dp-num">2</span> {tr("Why we use your data")}
            </h5>
            <ul className="dp-bullets">
              <li>{tr("To verify farmer profiles and RSBSA enrollment in Barangay Lindaban.")}</li>
              <li>{tr("To review crop registrations, track harvests, and assess assistance eligibility fairly and transparently.")}</li>
              <li>{tr("To process PCIC crop insurance applications and damage claim records.")}</li>
              <li>{tr("To protect accounts with authentication, active session checks, and activity logs.")}</li>
            </ul>
          </div>

          <div className="dp-section">
            <h5 className="dp-sec-title">
              <span className="dp-num">3</span> {tr("Who can see your data")}
            </h5>
            <ul className="dp-bullets">
              <li><b>{tr("You (Farmer):")}</b> {tr("Only your own profile, crops, harvests, eligibility, assistance, and insurance records.")}</li>
              <li><b>{tr("Barangay Agricultural Technician (Admin):")}</b> {tr("Registered farmer records in Barangay Lindaban for validation, approvals, and assistance or insurance processing.")}</li>
              <li><b>{tr("Association President:")}</b> {tr("Member profiles, qualification checks, assistance distribution, and transparency reports.")}</li>
              <li><b>{tr("Authorized agencies only:")}</b> {tr("Shared with partner offices such as DA / RSBSA and PCIC only when needed for enrollment or insurance — never sold or shared for ads.")}</li>
            </ul>
          </div>

          <div className="dp-section">
            <h5 className="dp-sec-title">
              <span className="dp-num">4</span> {tr("Your rights under RA 10173")}
            </h5>
            <ul className="dp-bullets">
              <li>{tr("You have the right to be informed how your personal information is collected and used.")}</li>
              <li>{tr("You may ask to view your saved profile or request corrections to any inaccurate details.")}</li>
              <li>{tr("For privacy questions or data requests, contact your Barangay Agricultural Technician (Admin) in Barangay Lindaban, Manolo Fortich, Bukidnon.")}</li>
            </ul>
          </div>
        </div>

        <div className="dp-foot">
          <button type="button" className="btn-primary" onClick={onClose}>
            {tr("I understand")}
          </button>
        </div>
      </div>
    </div>
  );
}
