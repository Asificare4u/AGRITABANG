import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import Modal from "../../components/Modal.jsx";
import PolicyFilePicker from "../../components/PolicyFilePicker.jsx";
import PolicyFiles from "../../components/PolicyFiles.jsx";
import PolicyInfo from "../../components/PolicyInfo.jsx";
import { policyFileErrorText, removePolicyFiles, uploadPolicyFiles } from "../../lib/policyFiles";

const empty = { title: "", body: "", association_id: "", effective_date: "", location: "" };

// The Association President adds, edits, orders and deletes policies.
// Each policy has its information (details, effective date, location)
// and its supporting files (pictures / PDF / Word / Excel).
export default function Policies() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const [rows, setRows] = useState([]);
  const [associations, setAssociations] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);   // the policy being edited, or null for a new one
  const [form, setForm] = useState(empty);
  const [newFiles, setNewFiles] = useState([]);   // files chosen now
  const [keptFiles, setKeptFiles] = useState([]); // files already saved on the policy
  const [saving, setSaving] = useState(false);

  async function load() {
    const [first, { data: assoc }] = await Promise.all([
      supabase.from("policies").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: true }),
      supabase.from("associations").select("*").order("name"),
    ]);
    let data = first.data;
    if (first.error) ({ data } = await supabase.from("policies").select("*").order("created_at", { ascending: true })); // SQL file not run yet
    setRows(data || []);
    setAssociations(assoc || []);
  }
  useEffect(() => { load(); }, []);

  const hasOrder = rows.some((r) => "sort_order" in r);
  const assocName = (p) => (p.association_id ? associations.find((a) => a.id === p.association_id)?.name || "Association" : "All associations");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function openNew() {
    setEditing(null);
    setForm({ ...empty, association_id: associations[0]?.id || "" });
    setNewFiles([]); setKeptFiles([]);
    setOpen(true);
  }
  function openEdit(p) {
    setEditing(p);
    setForm({
      title: p.title || "", body: p.body || "", association_id: p.association_id || "",
      effective_date: p.effective_date || "", location: p.location || "",
    });
    setNewFiles([]); setKeptFiles(p.attachments || []);
    setOpen(true);
  }
  const close = () => { if (!saving) setOpen(false); };

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    // 1) upload the new files  2) save the policy with the full file list
    let uploaded = [];
    try { uploaded = await uploadPolicyFiles(profile.id, newFiles); }
    catch (err) { setSaving(false); return showToast(policyFileErrorText(err.message), "fa-triangle-exclamation"); }

    const body = {
      title: form.title.trim(), body: form.body.trim(),
      association_id: form.association_id || null,           // empty = for ALL associations
      effective_date: form.effective_date || null, location: form.location.trim() || null,
      attachments: [...keptFiles, ...uploaded],
    };
    let error;
    if (editing) {
      ({ error } = await supabase.from("policies").update(body).eq("id", editing.id));
    } else {
      const next = hasOrder ? Math.max(0, ...rows.map((r) => Number(r.sort_order) || 0)) + 1 : undefined;
      ({ error } = await supabase.from("policies").insert({ ...body, icon: "fa-scroll", created_by: profile.id, ...(hasOrder ? { sort_order: next } : {}) }));
      if (!error) {
        // Notify farmers: bell notification that links to the Association Policies page
        try {
          const who = profile?.full_name || "Association President";
          const safeTitle = String(form.title.trim())
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
          const message = `<b>${who}</b> posted a new policy: ${safeTitle}`;
          let farmerQuery = supabase.from("farmers").select("id");
          if (body.association_id) farmerQuery = farmerQuery.eq("association_id", body.association_id);
          const { data: farmers } = await farmerQuery;
          if (farmers && farmers.length) {
            await supabase.from("notifications").insert(
              farmers.map((f) => ({
                recipient_id: f.id,
                icon: "fa-scroll",
                message,
                category: "policy",
              }))
            );
          }
        } catch (notifyErr) {
          // Never fail a policy publish because notification delivery failed
          console.error("Policy notification delivery failed:", notifyErr);
        }
      }
    }
    setSaving(false);
    if (error) {
      await removePolicyFiles(uploaded.map((f) => f.path)); // do not leave files behind when the policy was not saved
      return showToast(policyFileErrorText(error.message), "fa-triangle-exclamation");
    }
    if (editing) { // delete the files the president removed from this policy
      const gone = (editing.attachments || []).filter((o) => !keptFiles.some((k) => k.path === o.path)).map((o) => o.path);
      await removePolicyFiles(gone);
    }
    showToast(editing ? "Policy updated." : "Policy published.", "fa-scroll");
    setOpen(false);
    load();
  }

  async function remove(p) {
    if (!confirm(`Delete "${p.title}"?`)) return;
    const { error } = await supabase.from("policies").delete().eq("id", p.id);
    if (error) return showToast(error.message, "fa-triangle-exclamation");
    await removePolicyFiles((p.attachments || []).map((a) => a.path));
    load();
  }

  return (
    <section>
      <div className="view-head"><h2><i className="fa-solid fa-scroll"></i> Policy Management</h2><button className="btn-primary" onClick={openNew}><i className="fa-solid fa-plus"></i> New Policy</button></div>
      <p className="hint-text"><i className="fa-solid fa-circle-info"></i> Farmers can read these policies and open the supporting files you attach. Only you can add, edit or delete them.</p>
      <div className="program-grid">
        {rows.length === 0 && <p className="hint-text">No policies published yet.</p>}
        {rows.map((p, i) => (
          <div className="panel" key={p.id}>
            <div className="panel-head"><h3><i className={`fa-solid ${p.icon || "fa-scroll"}`}></i> {p.title}</h3></div>
            <div className="aa-meta"><span className="aa-badge soft"><i className="fa-solid fa-bullseye"></i> {assocName(p)}</span></div>
            <p style={{ padding: "0 4px 8px", fontSize: ".85rem", color: "var(--ink-soft)", whiteSpace: "pre-wrap" }}>{p.body}</p>
            <PolicyInfo policy={p} />
            <PolicyFiles attachments={p.attachments} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, padding: "8px 4px 2px" }}>
              <button className="btn-ghost" onClick={() => openEdit(p)} style={{ width: "100%", padding: "10px 14px", justifyContent: "center" }}><i className="fa-solid fa-pen"></i> Edit</button>
              <button className="btn-ghost" onClick={() => remove(p)} style={{ width: "100%", padding: "10px 14px", justifyContent: "center" }}><i className="fa-solid fa-trash"></i> Delete</button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={close} title={editing ? "Edit Policy" : "New Policy"} icon="fa-scroll">
        <form className="modal-body" onSubmit={submit}>
          <label>Association <select value={form.association_id} onChange={set("association_id")}>
            <option value="">All associations</option>
            {associations.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select></label>
          <label>Title <input value={form.title} onChange={set("title")} required /></label>
          <label>Details <textarea rows={4} value={form.body} onChange={set("body")} required /></label>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <label style={{ flex: "1 1 160px" }}>Effective date <input type="date" value={form.effective_date} onChange={set("effective_date")} /></label>
            <label style={{ flex: "2 1 220px" }}>Location <input value={form.location} onChange={set("location")} placeholder="e.g. Barangay Hall, Purok 3" /></label>
          </div>
          <PolicyFilePicker files={newFiles} onChange={setNewFiles} existing={keptFiles} onExistingChange={setKeptFiles} disabled={saving} />
          <div className="modal-actions">
            <button type="button" className="btn-ghost" disabled={saving} onClick={close}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}><i className="fa-solid fa-floppy-disk"></i> {saving ? "Saving…" : editing ? "Save changes" : "Publish"}</button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
