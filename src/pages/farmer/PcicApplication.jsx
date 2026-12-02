import React, { useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { logActivity } from "../../lib/activity";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import PcicPaper from "../../components/PcicPaper.jsx";
import { prefillFromFarmer, validate, toRecords, valuesFromSaved, emptyValues } from "../../lib/pcicForm";
import { tr } from "../../lib/i18n";

/**
 * Register Crop — the screen IS the PCIC "Application for Crop Insurance"
 * (one long bond sheet). Saving it registers the crop (one record per lot)
 * and files the insurance application for it.
 */
export default function PcicApplication({ onCancel, onSaved }) {
  const { farmer } = useAuth();
  const { showToast } = useToast();
  const [values, setValues] = useState(() => prefillFromFarmer(farmer));
  const [errList, setErrList] = useState([]);
  const [saving, setSaving] = useState(false);
  // after the first try, a field stays red only until it is filled in
  const liveErrors = errList.length ? validate(values) : [];
  const errors = Object.fromEntries(liveErrors.map((e) => [e.key, true]));
  // a server/save error has no box to highlight, so keep showing it until the next try
  const shownErrors = errList.some((e) => e.key === "_save") ? errList : liveErrors;

  const focusFirstBad = () => {
    // the boxes that still need filling in turn red; jump to the first one
    setTimeout(() => {
      const el = document.querySelector(".pp .bad");
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      const f = el.matches("input,select,textarea") ? el : el.querySelector("input,select,textarea");
      f?.focus?.({ preventScroll: true });
    }, 80);
  };
  const showErrors = (list) => {
    setErrList(list);
    focusFirstBad();
  };
  const cancel = () => { if (confirm(tr("Close the form without saving?"))) onCancel(); };
  const clearForm = () => { if (confirm(tr("Clear all entries in this form?"))) { setValues(emptyValues()); setErrList([]); } };

  async function save() {
    const list = validate(values);
    if (list.length) return showErrors(list);
    if (!farmer?.id) return showErrors([{ key: "_save", msg: "Your farmer profile could not be loaded. Please sign in again." }]);

    const { insurance, crops } = toRecords(values, farmer.id);
    setSaving(true);

    // Insurance first: the database refuses a second ACTIVE policy for the same crop,
    // so a rejected application never leaves duplicate crop records behind.
    const { error: insErr } = await supabase.from("insurance_registrations").insert(insurance);
    if (insErr) {
      setSaving(false);
      const msg = /pcic_application/.test(insErr.message)
        ? `${insErr.message} — run supabase/migrations/pcic_application.sql in the Supabase SQL editor first.`
        : insErr.message.replace(/^.*insurance_registrations: /, "");
      showErrors([{ key: "_save", msg }]);
      return showToast(msg, "fa-triangle-exclamation");
    }
    const { data: newCrops, error: cropErr } = await supabase.from("crop_registrations").insert(crops).select("id");
    setSaving(false);
    if (cropErr) {
      const msg = `Insurance application saved, but the crop registration failed: ${cropErr.message}`;
      showErrors([{ key: "_save", msg }]);
      return showToast(msg, "fa-triangle-exclamation");
    }
    // make sure every admin is told (bell icon + Notifications page)
    try { await Promise.all((newCrops || []).map((c) => supabase.rpc("notify_admin_crop", { p_crop: c.id, p_kind: "registered" }))); } catch (_) { /* the database trigger also notifies */ }
    logActivity(`Registered crop ${insurance.crop_name} (PCIC application)`, "crop");
    showToast(tr("Crop registered and sent to the admin for approval (Pending)."), "fa-shield-heart");
    onSaved();
  }

  return (
    <section className="pp">
      <div className="pp-bar pp-topbar">
        <button className="pp-btn" type="button" onClick={cancel}>{tr("← Back")}</button>
        <b>{tr("PCIC — Application for Crop Insurance")}</b>
        <div className="pp-btns"><button className="pp-btn" type="button" onClick={() => window.print()}>{tr("Print")}</button></div>
      </div>

      {shownErrors.length > 0 && (
        <div className="pp-help-errs no-print" role="alert">
          <div>
            <b><i className="fa-solid fa-circle-exclamation"></i> {tr("Please check the form again")}</b>
            <span>{
              shownErrors[0].key === "_save"
                ? shownErrors[0].msg
                : `${shownErrors.length} ${shownErrors.length === 1 ? tr("box is") : tr("boxes are")} ${tr("marked in red below.")} ${shownErrors[0].msg}`
            }</span>
          </div>
          {shownErrors[0].key !== "_save" && (
            <button className="pp-btn" type="button" onClick={focusFirstBad}>{tr("Go to first box")}</button>
          )}
        </div>
      )}

      <PcicPaper values={values} setValues={setValues} errors={errors} />

      <div className="pp-bar pp-actions no-print">
        <div className="pp-btns">
          <button className="pp-btn" type="button" onClick={cancel}>{tr("Cancel")}</button>
          <button className="pp-btn" type="button" onClick={clearForm}>{tr("Clear Form")}</button>
          <button className="pp-btn pri" type="button" onClick={save} disabled={saving}>{saving ? tr("Saving…") : tr("Save Application")}</button>
        </div>
      </div>
    </section>
  );
}

// View / Print a saved application (the exact form the farmer filled in).
export function PcicView({ saved, onBack }) {
  return (
    <section className="pp">
      <div className="pp-bar pp-topbar">
        <button className="pp-btn" type="button" onClick={onBack}>{tr("← Back")}</button>
        <b>{tr("PCIC — Application for Crop Insurance")}</b>
        <div className="pp-btns"><button className="pp-btn pri" type="button" onClick={() => window.print()}>{tr("Print (1 long bond sheet)")}</button></div>
      </div>
      <PcicPaper values={valuesFromSaved(saved)} readOnly />
    </section>
  );
}
