import React, { useEffect, useMemo, useRef, useState } from "react";
import { useToast } from "../context/ToastContext.jsx";
import { POLICY_ACCEPT, POLICY_FILE_MAX, POLICY_MAX_MB, fileIcon, fmtSize, preparePolicyFile } from "../lib/policyFiles";
import { tr } from "../lib/i18n";

// President's form: attach supporting documents or pictures to a policy.
//   files / onChange                     = NEW files chosen now (File[])
//   existing / onExistingChange          = files already saved on the policy (when editing)
export default function PolicyFilePicker({ files, onChange, existing = [], onExistingChange, disabled }) {
  const { showToast } = useToast();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const previews = useMemo(() => files.map((f) => (f.type.startsWith("image/") ? URL.createObjectURL(f) : null)), [files]);
  useEffect(() => () => previews.forEach((u) => u && URL.revokeObjectURL(u)), [previews]);
  const total = files.length + existing.length;

  async function pick(e) {
    const list = Array.from(e.target.files || []);
    e.target.value = "";
    if (!list.length) return;
    const room = POLICY_FILE_MAX - total;
    setBusy(true);
    const added = [];
    for (const f of list.slice(0, Math.max(room, 0))) {
      try { added.push(await preparePolicyFile(f)); } catch (err) { showToast(err.message, "fa-triangle-exclamation"); }
    }
    if (added.length) onChange([...files, ...added]);
    if (list.length > room) showToast(`You can attach up to ${POLICY_FILE_MAX} files only.`, "fa-circle-info");
    setBusy(false);
  }

  const row = (key, icon, thumb, name, size, onRemove) => (
    <div key={key} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", border: "1px solid var(--sage-pale)", borderRadius: 10 }}>
      {thumb
        ? <img src={thumb} alt="" style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 8 }} />
        : <i className={`fa-solid ${icon}`} style={{ fontSize: "1.5rem", width: 40, textAlign: "center", color: "var(--forest)" }}></i>}
      <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", fontSize: ".85rem" }}>{name} <small style={{ color: "var(--ink-soft)" }}>· {fmtSize(size)}</small></span>
      <button type="button" className="btn-ghost" disabled={disabled} onClick={onRemove} aria-label={tr("Remove file")} title={tr("Remove file")} style={{ padding: "4px 10px" }}><i className="fa-solid fa-xmark"></i></button>
    </div>
  );

  return (
    <div>
      <b style={{ display: "block", marginBottom: 6 }}>{tr("Supporting files")} <span className="req-note">{tr("(optional)")}</span></b>
      <p className="hint-text" style={{ margin: "0 0 10px" }}>
        <i className="fa-solid fa-circle-info"></i> {tr("Attach a picture, PDF, Word or Excel file that supports this policy. Up to 5 files, 10 MB each.")}
      </p>
      <div style={{ display: "grid", gap: 8, marginBottom: 10 }}>
        {existing.map((a, i) => row(`e-${a.path}`, fileIcon(a.type, a.name), null, a.name, a.size, () => onExistingChange?.(existing.filter((_, j) => j !== i))))}
        {files.map((f, i) => row(`n-${i}-${f.name}`, fileIcon(f.type, f.name), previews[i], f.name, f.size, () => onChange(files.filter((_, j) => j !== i))))}
      </div>
      {total < POLICY_FILE_MAX && (
        <button type="button" className="btn-ghost" disabled={busy || disabled} onClick={() => inputRef.current?.click()}>
          <i className={`fa-solid ${busy ? "fa-spinner fa-spin" : "fa-paperclip"}`}></i> {busy ? tr("Preparing…") : tr("Add file or picture")}
        </button>
      )}
      <input ref={inputRef} type="file" accept={POLICY_ACCEPT} multiple hidden onChange={pick} />
    </div>
  );
}
