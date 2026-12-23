/* =============================================================================
 * core/utils.js  —  small, dependency-light helpers
 * Load order: 2nd (needs config.js). Uses MONTHS (i18n) only at call time.
 *
 * Conventions
 *  - ids are positive integers.
 *  - dates are always "YYYY-MM-DD" strings; use parseIsoDate()/iso() to convert.
 * ========================================================================== */

/* ---- ids ------------------------------------------------------------------ */
const toIntId = (v, fallback = null) => {
  const n = Number(String(v ?? "").trim());
  return Number.isInteger(n) && n > 0 ? n : fallback;
};
const nextNumId = (...lists) => {
  let max = 0;
  lists.flat().forEach((item) => {
    const id = toIntId(item && item.id, 0);
    if (id > max) max = id;
  });
  return max + 1;
};
/** Next free integer id across one or more lists of {id} objects. */
const uid = (...lists) => nextNumId(...lists);

/* ---- dates ---------------------------------------------------------------- */
const pad = (n) => String(n).padStart(2, "0");
/** Date -> "YYYY-MM-DD" (local time). */
const iso = (d) =>
  d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
/** "YYYY-MM-DD" -> { y, m, d } (m is 1-12). */
const parts = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return { y, m, d };
};
/** "YYYY-MM-DD" -> Date at local midnight. */
const parseIsoDate = (s) => {
  const { y, m, d } = parts(s);
  return new Date(y, m - 1, d);
};
/** Display format, e.g. "March - 05 - 2025" (language aware via MONTHS). */
const fmt = (s) => {
  const p = parts(s);
  return MONTHS[p.m - 1] + " - " + pad(p.d) + " - " + p.y;
};
/** ISO date string for today + n days. */
const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return iso(d);
};

/* ---- colours -------------------------------------------------------------- */
const normColorName = (v) => {
  if (!v) return "White";
  const s = String(v).trim();
  const found = COLOR_NAMES.find((k) => k.toLowerCase() === s.toLowerCase());
  if (found) return found;
  const byHex = COLOR_NAMES.find(
    (k) => COLOR_PALETTE[k].bg.toLowerCase() === s.toLowerCase(),
  );
  return byHex || "White";
};
/** Colour name -> { bg, fg, border }. */
const styleOfColor = (name) => COLOR_PALETTE[normColorName(name)];

const defaultEventColorId = (colors) =>
  (
    colors.find((c) => c.color === "Blue") ||
    colors[0] ||
    DEFAULT_EVENT_COLORS[2]
  ).id;
const eventColorById = (colors, id) =>
  colors.find((c) => c.id === toIntId(id, null)) ||
  colors.find((c) => c.id === defaultEventColorId(colors)) ||
  DEFAULT_EVENT_COLORS[2];
/** Event colour id -> { bg, fg, border }. */
const styleOfEventColor = (colors, id) =>
  styleOfColor(eventColorById(colors, id).color);

/* ---- environment ---------------------------------------------------------- */
const isMobile = () => window.matchMedia("(max-width: 820px)").matches;

/* ---- icons ---------------------------------------------------------------- */
/** SVG path data. Add new icons here, then use <${Ic} n="name" />. */
const P = {
  copy: "M8 8h12v12H8zM4 16H3V3h13v1",
  plus: "M12 5v14M5 12h14",
  menu: "M4 6h16M4 12h16M4 18h16",
  trash: "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6",
  edit: "M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z",
  search: "M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.3-4.3",
  down: "M7 10l5 5 5-5",
  right: "M9 6l6 6-6 6",
  grip: "M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01",
  up: "M12 3v12M7 8l5-5 5 5M5 21h14",
  dl: "M12 15V3M7 10l5 5 5-5M5 21h14",
  undo: "M3 7v6h6M3 13a9 9 0 0115-5.5 9 9 0 012 6.5",
  tag: "M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8zM7.5 7.5h.01",
  board: "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z",
  check: "M5 12l5 5 9-9",
  x: "M6 6l12 12M18 6L6 18",
  left: "M15 6l-6 6 6 6",
  cal: "M3 4h18v18H3zM16 2v4M8 2v4M3 10h18",
  filter: "M4 6h16M7 12h10M10 18h4",
  sun: "M12 3v2M12 19v2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M3 12h2M19 12h2M5.6 18.4l1.4-1.4M17 7l1.4-1.4M12 8a4 4 0 100 8 4 4 0 000-8z",
  moon: "M21 14.5A8.5 8.5 0 0110.5 3a7 7 0 108.5 11.5z",
};
/** Icon component: <${Ic} n="plus" s=${16} /> */
const Ic = ({ n, s = 16 }) =>
  html`<svg
    width=${s}
    height=${s}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d=${P[n]} />
  </svg>`;
