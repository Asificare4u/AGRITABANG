import React, { useEffect, useState } from "react";
import { signedUrls } from "../lib/proofs";
import { tr } from "../lib/i18n";

// Shows the proof pictures a farmer attached to an assistance application (proof_paths).
// Click a picture to open it full size in a new tab.
//   <ProofImages paths={row.proof_paths} size={120} />      size = thumbnail size in px (default 84)
export default function ProofImages({ paths, size = 84 }) {
  const [items, setItems] = useState(null);
  const key = JSON.stringify(paths || []);
  useEffect(() => {
    let off = false;
    setItems(null);
    signedUrls(paths || []).then((r) => { if (!off) setItems(r); });
    return () => { off = true; };
  }, [key]);

  if (!paths || paths.length === 0) return <span style={{ color: "var(--ink-soft)" }}>{tr("No picture attached")}</span>;
  if (items === null) return <span style={{ color: "var(--ink-soft)" }}><i className="fa-solid fa-spinner fa-spin"></i> {tr("Loading pictures…")}</span>;
  if (items.length === 0) return <span style={{ color: "var(--ink-soft)" }}>{tr("The pictures could not be loaded.")}</span>;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
      {items.map((it, i) => (
        <a key={it.path} href={it.url} target="_blank" rel="noreferrer" title={tr("Open picture")}>
          <img src={it.url} alt={`${tr("Proof")} ${i + 1}`} style={{ width: size, height: size, objectFit: "cover", borderRadius: 10, border: "1px solid var(--sage-pale)", display: "block" }} />
        </a>
      ))}
    </div>
  );
}
