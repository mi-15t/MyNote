/* =============================================================================
 * core/storage.js  —  localStorage access + legacy-data normalization
 * Load order: 3rd (needs config.js, utils.js).
 *
 * Every loader is defensive: corrupt / old / missing data never throws, it
 * falls back to defaults. Schemas written to localStorage must stay
 * backward compatible (see keys in config.js).
 * ========================================================================== */

/** Read + JSON.parse a key. Returns `fallback` on missing/corrupt data. */
const lsGet = (k, fallback) => {
  try {
    const v = JSON.parse(localStorage.getItem(k));
    return v == null ? fallback : v;
  } catch (e) {
    return fallback;
  }
};
/** JSON.stringify + write a key. Silently ignores quota/private-mode errors. */
const lsSet = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {}
};

/** Notes + labels (key "MyNote"). Repairs ids, label colours and dangling labelIds. */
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
      color: normColorName(l.color || l.bg), // `bg` = legacy field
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

/** Event colour presets (key "MyNote-event-colors"). */
function loadEventColors() {
  const saved = lsGet(EVENT_COLOR_KEY, null);
  return Array.isArray(saved) && saved.length
    ? saved.map((c, i) => ({
        id: toIntId(c.id, i + 1),
        name: String(c.name || "Event color"),
        color: normColorName(c.color || c.name || "Blue"),
      }))
    : DEFAULT_EVENT_COLORS;
}

/**
 * Calendar events (key "MyNote-calendar").
 * Legacy events stored a colour name in `bgColor` / `color`; they are mapped to
 * an `eventColorId` here.
 */
function loadCalendar(eventColors) {
  const v = lsGet(CALK, []);
  return Array.isArray(v)
    ? v.map((e, i) => {
        const legacy = normColorName(e.bgColor || e.color || "Blue");
        const match = eventColors.find(
          (c) =>
            c.color === legacy ||
            c.name.toLowerCase() ===
              String(e.bgColor || e.color || "")
                .trim()
                .toLowerCase(),
        );
        const color =
          eventColors.find((c) => c.id === toIntId(e.eventColorId, null)) ||
          match ||
          eventColors[0] ||
          DEFAULT_EVENT_COLORS[2];
        const { bgColor, color: legacyColor, ...rest } = e;
        return {
          ...rest,
          id: toIntId(e.id, i + 1),
          repeat: REPEAT_MODES.includes(e.repeat) ? e.repeat : "none",
          repeatUntil: e.repeatUntil || "",
          eventColorId: color.id,
        };
      })
    : [];
}

/** Undo history (key "MyNote-hist"). */
function loadHistory() {
  const h = lsGet(HISTK, []);
  return Array.isArray(h) ? h : [];
}
