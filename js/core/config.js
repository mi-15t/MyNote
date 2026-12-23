/* =============================================================================
 * core/config.js  —  constants only (no logic, no side effects)
 * Load order: 1st (everything else depends on this file).
 *
 * All scripts in MyNote are CLASSIC scripts (no modules / no bundler).
 * Top-level `const` / `function` declarations are shared through the global
 * scope, so the <script> order in index.html IS the dependency order.
 * ========================================================================== */

/* ---- Runtime aliases (React + HTM are loaded from the CDN before this file) */
const { useState, useEffect, useRef, useMemo } = React;
const html = htm.bind(React.createElement);

/* ---- localStorage keys. NEVER rename: they hold users' existing data. ------ */
const KEY = "MyNote"; // { notes, labels }
const CALK = KEY + "-calendar"; // calendar events[]
const UIK = KEY + "-ui"; // persisted UI state (page, filters, selection…)
const HISTK = KEY + "-hist"; // undo snapshots (max 10)
const SCROLLK = KEY + "-scroll"; // scrollTop of the main body
const ONBOARDK = KEY + "-onboard"; // onboarding banner dismissed?
const THEMEK = KEY + "-theme"; // "light" | "dark"
const EVENT_COLOR_KEY = "MyNote-event-colors"; // event colour presets[]
const LANGK = "MyNote-lang"; // "en" | "vi"

/* ---- App pages / calendar repeat modes ------------------------------------ */
const PAGES = ["board", "calendar-month", "calendar-year", "labels"];
const REPEAT_MODES = ["none", "daily", "weekly", "monthly", "yearly"];

/* ---- Colour palette (shared by note labels and calendar event colours) ---- */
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

/* Event colours are managed through the EventColor worksheet. */
const DEFAULT_EVENT_COLORS = COLOR_NAMES.map((name, i) => ({
  id: i + 1,
  name,
  color: name,
}));

/* ---- Default note labels (used on first run / invalid storage) ------------ */
const DEF = [
  { id: 1, name: "Urgent", color: "Red" },
  { id: 2, name: "Pending", color: "Yellow" },
  { id: 3, name: "Planned", color: "Blue" },
  { id: 4, name: "General", color: "White" },
];
