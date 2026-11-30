import React, { useEffect, useMemo, useRef, useState } from "react";
import { useToast } from "../context/ToastContext.jsx";
import { PROOF_MAX, PROOF_REQUIRED, shrinkImage } from "../lib/proofs";
import { tr } from "../lib/i18n";

// Lets the farmer add up to 3 pictures as proof for an assistance application.
// value = array of File (already shrunk); onChange(newArray).
export default function ProofPicker({ value, onChange, disabled }) {
  const { showToast } = useToast();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const previews = useMemo(() => value.map((f) => URL.createObjectURL(f)), [value]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  async function pick(e) {
    const list = Array.from(e.target.files || []);
    e.target.value = "";
    if (!list.length) return;
    const room = PROOF_MAX - value.length;
    setBusy(true);
    try {
      const added = [];
      for (const f of list.slice(0, room)) added.push(await shrinkImage(f));
      onChange([...value, ...added]);
      if (list.length > room) showToast(`You can add up to ${PROOF_MAX} pictures only.`, "fa-circle-info");
    } catch (err) {
      showToast(err.message || "Could not add the picture.", "fa-triangle-exclamation");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <b style={{ display: "block", marginBottom: 6 }}>
        {tr("Proof pictures")} {PROOF_REQUIRED ? <span className="req-note">{tr("(required)")}</span> : <span className="req-note">{tr("(optional)")}</span>}
      </b>
      <p className="hint-text" style={{ margin: "0 0 10px" }}>
        <i className="fa-solid fa-circle-info"></i> {tr("Add a clear picture that supports your application, for example your farm or crops, your ID, or your registration papers. Up to 3 pictures.")}
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        {previews.map((src, i) => (
          <div key={src} style={{ position: "relative", width: 96, height: 96 }}>
            <img src={src} alt={`${tr("Proof")} ${i + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 10, border: "1px solid var(--sage-pale)" }} />
            <button
              type="button" disabled={disabled} aria-label={tr("Remove picture")} title={tr("Remove picture")}
              onClick={() => onChange(value.filter((_, j) => j !== i))}
              style={{ position: "absolute", top: -8, right: -8, width: 26, height: 26, borderRadius: "50%", border: "none", background: "var(--danger)", color: "#fff", cursor: "pointer" }}
            ><i className="fa-solid fa-xmark"></i></button>
          </div>
        ))}
        {value.length < PROOF_MAX && (
          <button
            type="button" className="btn-ghost" disabled={busy || disabled} onClick={() => inputRef.current?.click()}
            style={{ width: 96, height: 96, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, padding: 6, fontSize: ".75rem" }}
          >
            <i className={`fa-solid ${busy ? "fa-spinner fa-spin" : "fa-camera"}`} style={{ fontSize: "1.3rem" }}></i>
            {busy ? tr("Preparing…") : tr("Add picture")}
          </button>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={pick} />
    </div>
  );
}
