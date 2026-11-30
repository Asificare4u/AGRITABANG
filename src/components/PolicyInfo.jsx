import React from "react";
import { fmtDate } from "../lib/assistancePrograms";
import { tr } from "../lib/i18n";

// The extra details of a policy: effective date and location.
// Used on the president's policy cards and on the farmer's Association Policies page.
export default function PolicyInfo({ policy }) {
  const items = [
    policy.effective_date && ["fa-calendar-days", `${tr("Effective")} ${fmtDate(policy.effective_date)}`],
    policy.location && ["fa-location-dot", policy.location],
  ].filter(Boolean);
  if (items.length === 0) return null;
  return (
    <p style={{ padding: "0 4px 8px", fontSize: ".85rem", color: "var(--ink-soft)" }}>
      {items.map(([icon, text], i) => (
        <span key={i} style={{ display: "inline-block", marginRight: 16 }}><i className={`fa-solid ${icon}`}></i> {text}</span>
      ))}
    </p>
  );
}
