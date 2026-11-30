import React, { useEffect } from "react";

// Phone helper for the PCIC crop registration form.
// The paper form is an 8.5-inch sheet shrunk to fit a phone, so its fields are tiny. Tapping a field opens it
// here instead, in a big readable box. What you type or choose goes into the SAME form field, so the form itself
// does not change (it still prints exactly the same).
//
// cfg = { type: "text" | "number" | "date" | "phone" | "radio" | "check", label, text?, options?, step?,
//         get(), set(value), from: the tapped element }
export default function FieldZoom({ cfg, inputRef, onClose, onStep }) {
  const from = cfg?.from;
  useEffect(() => {
    if (!from) return undefined;
    from.classList.add("fz-active");
    return () => from.classList.remove("fz-active");
  }, [from]);
  if (!cfg) return null;

  const val = cfg.get();
  const key = (e) => { if (e.key === "Enter") { e.preventDefault(); onStep(1); } };

  return (
    <>
      <div className="fz-backdrop no-print" onClick={onClose} />
      <div className="fz-panel no-print" role="dialog" aria-modal="true" aria-label={cfg.label}>
        <div className="fz-head">
          <b>{cfg.label}</b>
          <button type="button" className="fz-x" onClick={onClose} aria-label="Close"><i className="fa-solid fa-xmark"></i></button>
        </div>

        {cfg.type === "radio" && (
          <div className="fz-opts">
            {cfg.options.map((o) => (
              <button key={o} type="button" className={`fz-opt${val === o ? " on" : ""}`} onClick={() => cfg.set(o)}>
                <span className="fz-dot"></span>{o}
              </button>
            ))}
          </div>
        )}

        {cfg.type === "check" && (
          <>
            {cfg.text && <p className="fz-text">{cfg.text}</p>}
            <button type="button" className={`fz-opt${val ? " on" : ""}`} onClick={() => cfg.set(!val)}>
              <span className="fz-box"><i className="fa-solid fa-check"></i></span>{val ? "Ticked (tap to untick)" : "Not ticked (tap to tick)"}
            </button>
          </>
        )}

        {cfg.type === "phone" && (
          <div className="fz-phone">
            <span>09</span>
            <input ref={inputRef} className="fz-input" inputMode="numeric" maxLength={9} placeholder="9 more digits" autoComplete="off" value={val}
              onChange={(e) => cfg.set(e.target.value.replace(/\D/g, "").slice(0, 9))} onKeyDown={key} />
          </div>
        )}

        {(cfg.type === "text" || cfg.type === "number" || cfg.type === "date") && (
          <input
            ref={inputRef}
            className="fz-input"
            type={cfg.type}
            inputMode={cfg.type === "number" ? "decimal" : undefined}
            step={cfg.step}
            min={cfg.type === "number" ? 0 : undefined}
            autoComplete="off"
            value={val ?? ""}
            onChange={(e) => cfg.set(e.target.value)}
            onKeyDown={key}
          />
        )}

        <div className="fz-foot">
          <button type="button" className="fz-nav" onClick={() => onStep(-1)}><i className="fa-solid fa-chevron-left"></i> Back</button>
          <button type="button" className="fz-nav" onClick={() => onStep(1)}>Next <i className="fa-solid fa-chevron-right"></i></button>
          <button type="button" className="fz-done" onClick={onClose}><i className="fa-solid fa-check"></i> Done</button>
        </div>
      </div>
    </>
  );
}
