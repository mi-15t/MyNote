const { useState, useEffect, useRef, useMemo } = React;
const html = htm.bind(React.createElement);
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const REPEAT_MODES = ["none", "daily", "weekly", "monthly", "yearly"];
const REPEAT_LABELS = {
  none: "No repeat",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
};

const COLOR_PALETTE = {
  Red: { bg: "#fee2e2", fg: "#7f1d1d", border: "#ef4444" },
  Yellow: { bg: "#fef9c3", fg: "#713f12", border: "#eab308" },
  Blue: { bg: "#dbeafe", fg: "#1e3a8a", border: "#3b82f6" },
  White: { bg: "#ffffff", fg: "#1f2937", border: "#9ca3af" },
  Green: { bg: "#dcfce7", fg: "#14532d", border: "#22c55e" },
  Orange: { bg: "#ffedd5", fg: "#7c2d12", border: "#f97316" },
  Purple: { bg: "#f3e8ff", fg: "#581c87", border: "#a855f7" },
  Teal: { bg: "#ccfbf1", fg: "#134e4a", border: "#14b8a6" },
  Gray: { bg: "#f3f4f6", fg: "#1f2937", border: "#6b7280" },
};
const COLOR_NAMES = Object.keys(COLOR_PALETTE);
// Event colors are managed through the EventColor worksheet.
const DEFAULT_EVENT_COLORS = COLOR_NAMES.map((name, i) => ({
  id: i + 1,
  name,
  color: name,
}));
const EVENT_COLOR_KEY = "MyNote-event-colors";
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
const styleOfEventColor = (colors, id) =>
  styleOfColor(eventColorById(colors, id).color);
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
const styleOfColor = (name) => COLOR_PALETTE[normColorName(name)];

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
const uid = (...lists) => nextNumId(...lists);

const pad = (n) => String(n).padStart(2, "0");
const iso = (d) =>
  d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const parts = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return { y, m, d };
};
const parseIsoDate = (s) => {
  const { y, m, d } = parts(s);
  return new Date(y, m - 1, d);
};
const fmt = (s) => {
  const p = parts(s);
  return MONTHS[p.m - 1] + " - " + pad(p.d) + " - " + p.y;
};
const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return iso(d);
};

const KEY = "MyNote",
  CALK = KEY + "-calendar",
  UIK = KEY + "-ui",
  HISTK = KEY + "-hist",
  SCROLLK = KEY + "-scroll",
  ONBOARDK = KEY + "-onboard",
  THEMEK = KEY + "-theme";
const lsGet = (k, fallback) => {
  try {
    const v = JSON.parse(localStorage.getItem(k));
    return v == null ? fallback : v;
  } catch (e) {
    return fallback;
  }
};
const lsSet = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {}
};

const PAGES = ["board", "calendar-month", "calendar-year", "labels"];
const DEF = [
  { id: 1, name: "Urgent", color: "Red" },
  { id: 2, name: "Pending", color: "Yellow" },
  { id: 3, name: "Planned", color: "Blue" },
  { id: 4, name: "General", color: "White" },
];

const reindex = (a) => {
  const s = [...a].sort((x, y) =>
      x.date < y.date ? -1 : x.date > y.date ? 1 : 0,
    ),
    c = {};
  return s.map((n) => ({ ...n, order: (c[n.date] = (c[n.date] || 0) + 1) }));
};
const norm = (a) =>
  reindex(
    [...a].sort((x, y) =>
      x.date < y.date ? -1 : x.date > y.date ? 1 : x.order - y.order,
    ),
  );
const mk = (date, title, content, labelId, done, existing = []) => ({
  id: uid(existing),
  date,
  order: 0,
  labelId: toIntId(labelId, 1),
  done: !!done,
  title,
  content,
});

function load() {
  const j = lsGet(KEY, null);
  if (
    j &&
    Array.isArray(j.notes) &&
    Array.isArray(j.labels) &&
    j.labels.length
  ) {
    const labels = j.labels.map((l, i) => ({
      id: toIntId(l.id, i + 1),
      name: String(l.name || "Label"),
      color: normColorName(l.color || l.bg),
    }));
    const defLabId = labels[0].id;
    const notes = j.notes.map(({ updatedAt, ...n }, i) => ({
      ...n,
      id: toIntId(n.id, i + 1),
      labelId: labels.some((l) => l.id === toIntId(n.labelId, null))
        ? toIntId(n.labelId, defLabId)
        : defLabId,
    }));
    return { notes, labels };
  }
  return { labels: DEF, notes: [] };
}

const P = {
  copy: "M8 8h12v12H8zM4 16H3V3h13v1",
  plus: "M12 5v14M5 12h14",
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
