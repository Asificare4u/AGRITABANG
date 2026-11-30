import React, { useEffect, useState } from "react";
import { fileIcon, fmtSize, policySignedUrls } from "../lib/policyFiles";
import { tr } from "../lib/i18n";

// Shows the supporting files of a policy (pictures as thumbnails, documents as links).
// Used on the president's policy cards and on the farmer's Association Policies page.
//   <PolicyFiles attachments={policy.attachments} />
export default function PolicyFiles({ attachments }) {
  const [urls, setUrls] = useState(null);
  const key = JSON.stringify((attachments || []).map((a) => a.path));
  useEffect(() => {
    let off = false;
    setUrls(null);
    policySignedUrls(attachments).then((u) => { if (!off) setUrls(u); });
    return () => { off = true; };
  }, [key]);

  if (!attachments || attachments.length === 0) return null;
  const images = attachments.filter((a) => (a.type || "").startsWith("image/"));
  const docs = attachments.filter((a) => !(a.type || "").startsWith("image/"));
  return (
    <div style={{ padding: "4px 4px 8px" }}>
      <b style={{ display: "block", marginBottom: 8, fontSize: ".85rem" }}><i className="fa-solid fa-paperclip"></i> {tr("Supporting files")}</b>
      {urls === null && <span style={{ color: "var(--ink-soft)" }}><i className="fa-solid fa-spinner fa-spin"></i> {tr("Loading files…")}</span>}
      {urls && (
        <>
          {images.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: docs.length ? 10 : 0 }}>
              {images.map((a) => urls[a.path] && (
                <a key={a.path} href={urls[a.path]} target="_blank" rel="noreferrer" title={a.name}>
                  <img src={urls[a.path]} alt={a.name} style={{ width: 96, height: 96, objectFit: "cover", borderRadius: 10, border: "1px solid var(--sage-pale)", display: "block" }} />
                </a>
              ))}
            </div>
          )}
          <div style={{ display: "grid", gap: 8 }}>
            {docs.map((a) => urls[a.path] && (
              <a key={a.path} href={urls[a.path]} target="_blank" rel="noreferrer" className="btn-ghost" style={{ display: "flex", alignItems: "center", gap: 10, textAlign: "left", overflowWrap: "anywhere" }}>
                <i className={`fa-solid ${fileIcon(a.type, a.name)}`} style={{ fontSize: "1.3rem" }}></i>
                <span style={{ flex: 1 }}>{a.name} <small style={{ color: "var(--ink-soft)" }}>· {fmtSize(a.size)}</small></span>
                <span><i className="fa-solid fa-arrow-up-right-from-square"></i> {tr("Open")}</span>
              </a>
            ))}
          </div>
          {attachments.some((a) => !urls[a.path]) && <p className="hint-text" style={{ margin: "8px 0 0" }}>{tr("Some files could not be loaded.")}</p>}
        </>
      )}
    </div>
  );
}
