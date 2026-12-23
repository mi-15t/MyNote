/* =============================================================================
 * modules/notes/notes.service.js  —  pure note logic (no React, no DOM)
 * Load order: 5th (needs config.js, utils.js, i18n for fmt()).
 *
 * Note shape: { id, date:"YYYY-MM-DD", order, labelId, done, title, content }
 * `order` is the 1-based position of a note inside its own day.
 * None of these functions mutate their arguments; they return new arrays.
 * ========================================================================== */

/** Sort by date (stable) and renumber `order` 1..n inside each day. */
const reindex = (a) => {
  const s = [...a].sort((x, y) =>
      x.date < y.date ? -1 : x.date > y.date ? 1 : 0,
    ),
    c = {};
  return s.map((n) => ({ ...n, order: (c[n.date] = (c[n.date] || 0) + 1) }));
};

/** Sort by date then `order`, then renumber. Use after adding/importing notes. */
const normalize = (a) =>
  reindex(
    [...a].sort((x, y) =>
      x.date < y.date ? -1 : x.date > y.date ? 1 : x.order - y.order,
    ),
  );

/** Build a new note object with a fresh id (unique within `existing`). */
const createNote = (date, title, content, labelId, done, existing = []) => ({
  id: uid(existing),
  date,
  order: 0,
  labelId: toIntId(labelId, 1),
  done: !!done,
  title,
  content,
});

/**
 * Move note `id`:
 *  - before = id of the card to drop on  -> note takes that card's date/position
 *  - otherwise `date`                    -> note goes to the end of that day
 */
const moveNote = (ns, id, before, date) => {
  const n = ns.find((x) => x.id === id);
  if (!n) return ns;
  const r = ns.filter((x) => x.id !== id);
  const tgt = before ? r.find((x) => x.id === before) : null;
  const m = { ...n, date: tgt ? tgt.date : date };
  let i = tgt ? r.findIndex((x) => x.id === before) : -1;
  if (i < 0) {
    let last = -1;
    r.forEach((x, k) => {
      if (x.date === m.date) last = k;
    });
    i = last < 0 ? r.length : last + 1;
  }
  r.splice(i, 0, m);
  return reindex(r);
};

/**
 * Copy of `source` ready to be appended (new id, "(copy)" suffix, not done).
 * Caller appends it with normalize([...notes, copy]).
 */
const duplicateNote = (source, existing, untitledText, copySuffix) => ({
  ...source,
  id: uid(existing),
  title: (source.title || untitledText) + " " + copySuffix,
  order: 1e6,
  done: false,
});

/** Does the note fall inside the timeline selection { y?, m?, d? }? */
const inScope = (n, sel) => {
  const p = parts(n.date);
  return (
    (!sel.y || p.y === sel.y) &&
    (!sel.m || p.m === sel.m) &&
    (!sel.d || p.d === sel.d)
  );
};

/**
 * Apply the active filters. Every key is optional:
 *   sel = timeline scope { y, m, d }   fl = labelId   fs = "all"|"open"|"done"
 *   q   = free-text search over title + content + formatted date
 */
const filterNotes = (notes, { sel, fl, fs = "all", q = "" } = {}) =>
  notes.filter(
    (n) =>
      (!sel || inScope(n, sel)) &&
      (!fl || n.labelId === fl) &&
      (fs === "all" || (fs === "done") === n.done) &&
      (!q ||
        (n.title + " " + n.content + " " + fmt(n.date))
          .toLowerCase()
          .includes(q.toLowerCase())),
  );

/** Label lookup by id; falls back to the first label (never undefined). */
const labelOf = (labels, id) =>
  labels.find((l) => l.id === toIntId(id, null)) || labels[0];
