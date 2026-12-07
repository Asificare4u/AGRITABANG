import { useEffect } from "react";

// Turns every .data-table inside the farmer pages into an easy card layout on
// phones / narrow tablets (<= 800px), so ALL columns are visible at once with
// no sideways sliding. On wider screens the normal table is kept.
//
// It works by:
//   1. reading each table's column titles from its <thead>;
//   2. writing each title into every cell as data-label (so each value is named);
//   3. adding the .ft-cards class to the table's .table-panel box while narrow.
//
// The matching CSS lives in tableCards.css. Only the farmer layout calls this,
// so admin / president tables are untouched.

const WIDTH_LIMIT = 800; // px — at or below this the cards are used

function labelTables() {
  const cards = window.innerWidth <= WIDTH_LIMIT;
  document.querySelectorAll("table.data-table").forEach((table) => {
    const heads = Array.from(table.querySelectorAll("thead th")).map((th) => th.textContent.trim());
    const box = table.closest(".table-panel");
    if (box) box.classList.toggle("ft-cards", cards);

    table.querySelectorAll("tbody tr").forEach((tr) => {
      const cells = Array.from(tr.children);
      const empty = cells.length === 1 && cells[0].colSpan > 1; // "No records yet." row
      tr.classList.toggle("ft-empty", empty);
      if (empty) return;
      cells.forEach((td, i) => {
        const label = heads[i] || "";
        if (td.getAttribute("data-label") !== label) td.setAttribute("data-label", label);
        td.classList.toggle("ft-title", i === 0);
        td.classList.toggle("ft-actions", i > 0 && !label);
      });
    });
  });
}

export default function useTableCards(enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined;

    let queued = false;
    const run = () => {
      queued = false;
      labelTables();
    };
    const schedule = () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(run);
      }
    };

    // Re-label whenever the page content changes (tables load after fetch) …
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });
    // … and when the device rotates / the window is resized.
    window.addEventListener("resize", schedule);
    schedule();

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, [enabled]);
}