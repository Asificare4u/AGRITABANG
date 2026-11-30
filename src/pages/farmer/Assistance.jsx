import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import Modal from "../../components/Modal.jsx";
import ProofPicker from "../../components/ProofPicker.jsx";
import ProofImages from "../../components/ProofImages.jsx";
import { PROOF_REQUIRED, proofErrorText, removeProofs, uploadProofs } from "../../lib/proofs";
import { StatusBadge, SourceBadge } from "../../components/Badges.jsx";
import { ASSISTANCE_TYPES, ASSISTANCE_REQUIREMENTS } from "../../lib/businessRules";
import { releaseSummary, releaseDetailRows } from "../../lib/assistancePrograms";
import { tr } from "../../lib/i18n";

export default function FarmerAssistance() {
  const { farmer } = useAuth();
  const { showToast } = useToast();
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);
  const [type, setType] = useState(ASSISTANCE_TYPES[0]);
  const [saving, setSaving] = useState(false);
  const [detailRow, setDetailRow] = useState(null);
  const [proofFiles, setProofFiles] = useState([]);

  async function load() {
    if (!farmer?.id) return;
    const { data } = await supabase.from("assistance_records").select("*").eq("farmer_id", farmer.id).order("requested_at", { ascending: false });
    setRows(data || []);
  }
  useEffect(() => { load(); }, [farmer?.id]);

  async function submit(e) {
    e.preventDefault();
    const alreadyPending = rows.some((r) => r.assistance_type === type && (r.status === "Pending" || r.status === "Under Review" || r.status === "Incoming"));
    if (alreadyPending) {
      showToast(tr("A request of this type is already pending."), "fa-triangle-exclamation");
      return;
    }
    if (PROOF_REQUIRED && proofFiles.length === 0) {
      showToast(tr("Please add at least one picture as proof."), "fa-triangle-exclamation");
      return;
    }
    setSaving(true);
    let proof_paths = [];
    try { proof_paths = await uploadProofs(farmer.id, proofFiles); }
    catch (err) { setSaving(false); return showToast(proofErrorText(err.message), "fa-triangle-exclamation"); }
    const { error } = await supabase.from("assistance_records").insert({
      farmer_id: farmer.id, assistance_type: type, source: "MAO", status: "Pending", proof_paths,
    });
    setSaving(false);
    if (error) { await removeProofs(proof_paths); return showToast(proofErrorText(error.message), "fa-triangle-exclamation"); }
    showToast(tr("Application submitted."), "fa-file-circle-plus");
    setOpen(false);
    setProofFiles([]);
    load();
  }

  return (
    <section>
      <div className="view-head"><h2><i className="fa-solid fa-hand-holding-dollar"></i> {tr("My Assistance Records")}</h2><button className="btn-primary" onClick={() => { setProofFiles([]); setOpen(true); }}><i className="fa-solid fa-file-circle-plus"></i> {tr("Apply for Assistance")}</button></div>
      <div className="table-panel">
        <table className="data-table">
          <thead><tr><th>{tr("Program")}</th><th>{tr("Type")}</th><th>{tr("Received")}</th><th>{tr("Source")}</th><th>{tr("Requested")}</th><th>{tr("Status")}</th><th></th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} style={{ textAlign: "center", color: "var(--ink-soft)" }}>{tr("No assistance records yet.")}</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} style={{ cursor: "pointer" }} onClick={() => setDetailRow(r)}>
                <td>{r.program_title || <span style={{ color: "var(--ink-soft)" }}>{tr("Direct request")}</span>}</td><td>{tr(r.assistance_type)}</td><td>{releaseSummary(r)}</td><td><SourceBadge source={r.source} /></td>
                <td>{new Date(r.requested_at).toLocaleDateString("en-PH")}</td><td><StatusBadge status={r.status} /></td>
                <td><button className="btn-ghost" style={{ padding: "4px 8px", fontSize: ".7rem" }} onClick={(e) => { e.stopPropagation(); setDetailRow(r); }}><i className="fa-solid fa-eye"></i></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={tr("Apply for Assistance")} icon="fa-file-circle-plus">
        <form className="modal-body" onSubmit={submit}>
          <label>{tr("Assistance Type")} <select value={type} onChange={(e) => setType(e.target.value)}>{ASSISTANCE_TYPES.map((t) => <option key={t} value={t}>{tr(t)}</option>)}</select></label>
          <div className="qual-box"><p className="hint-text" style={{ margin: 0 }}>{tr(ASSISTANCE_REQUIREMENTS[type])}</p></div>
          <ProofPicker value={proofFiles} onChange={setProofFiles} disabled={saving} />
          <div className="modal-actions"><button type="button" className="btn-ghost" onClick={() => setOpen(false)}>{tr("Cancel")}</button><button type="submit" className="btn-primary" disabled={saving}><i className="fa-solid fa-floppy-disk"></i> {saving ? "Submitting…" : "Submit Application"}</button></div>
        </form>
      </Modal>

      <Modal open={!!detailRow} onClose={() => setDetailRow(null)} title={tr("Assistance Details")} icon="fa-hand-holding-dollar">
        {detailRow && (
          <div className="modal-body">
            <ul className="detail-list">
              {detailRow.program_title && <li><span>{tr("Program")}</span><b>{detailRow.program_title}</b></li>}
              <li><span>{tr("Assistance Type")}</span><b>{tr(detailRow.assistance_type)}</b></li>
              <li><span>{tr("Source")}</span><b>{tr(detailRow.source)}</b></li>
              {releaseDetailRows(detailRow).length
                ? releaseDetailRows(detailRow).map(([k, v]) => <li key={k}><span>{k}</span><b>{v}</b></li>)
                : <li><span>{tr("Details")}</span><b>{tr("Not yet specified")}</b></li>}
              <li><span>{tr("Requested")}</span><b>{new Date(detailRow.requested_at).toLocaleDateString("en-PH")}</b></li>
              <li><span>{tr("Expected Date")}</span><b>{detailRow.expected_date || "—"}</b></li>
              <li><span>{tr("Distribution Date")}</span><b>{detailRow.distribution_date || "—"}</b></li>
              <li><span>{tr("Value / Notes")}</span><b>{detailRow.value_description || "—"}</b></li>
              <li><span>{tr("Status")}</span><b>{detailRow.status}</b></li>
            </ul>
            {detailRow.proof_paths?.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <b style={{ display: "block", marginBottom: 8 }}>{tr("Proof pictures")}</b>
                <ProofImages paths={detailRow.proof_paths} />
              </div>
            )}
          </div>
        )}
      </Modal>
    </section>
  );
}
