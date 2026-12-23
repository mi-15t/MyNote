/* =============================================================================
 * modules/calendar/calendar.service.js  —  pure calendar logic (no React)
 * Load order: 6th (needs config.js, utils.js).
 * ========================================================================== */

/**
 * Expand (possibly recurring) events into concrete occurrences inside
 * [rangeStartIso, rangeEndIso]. Each result is the event plus `occurrenceDate`.
 * Monthly/yearly repeats clamp to the month's last day (31st -> 30th/28th).
 */
function expandEvents(events, rangeStartIso, rangeEndIso) {
  const out = [];
  events.forEach((ev) => {
    if (!ev || !ev.date) return;
    const repeat = REPEAT_MODES.includes(ev.repeat) ? ev.repeat : "none";
    const eventColorId = toIntId(ev.eventColorId, 3);
    const start = parseIsoDate(ev.date);
    const rStart = parseIsoDate(rangeStartIso);
    const rEnd = parseIsoDate(rangeEndIso);
    const until = ev.repeatUntil ? parseIsoDate(ev.repeatUntil) : rEnd;
    const maxEnd = until < rEnd ? until : rEnd;
    if (repeat === "none") {
      if (start >= rStart && start <= rEnd)
        out.push({
          ...ev,
          repeat: "none",
          eventColorId,
          occurrenceDate: ev.date,
        });
      return;
    }
    let cur = new Date(start.getFullYear(), start.getMonth(), start.getDate()),
      step = 0;
    while (cur <= maxEnd && step < 2000) {
      if (cur >= rStart) {
        out.push({ ...ev, repeat, eventColorId, occurrenceDate: iso(cur) });
      }
      step++;
      if (repeat === "daily")
        cur = new Date(
          start.getFullYear(),
          start.getMonth(),
          start.getDate() + step,
        );
      else if (repeat === "weekly")
        cur = new Date(
          start.getFullYear(),
          start.getMonth(),
          start.getDate() + step * 7,
        );
      else if (repeat === "monthly") {
        const targetMonth = start.getMonth() + step;
        const y = start.getFullYear() + Math.floor(targetMonth / 12);
        const m = ((targetMonth % 12) + 12) % 12;
        const lastDay = new Date(y, m + 1, 0).getDate();
        cur = new Date(y, m, Math.min(start.getDate(), lastDay));
      } else if (repeat === "yearly") {
        const y = start.getFullYear() + step;
        const lastDay = new Date(y, start.getMonth() + 1, 0).getDate();
        cur = new Date(y, start.getMonth(), Math.min(start.getDate(), lastDay));
      }
    }
  });
  return out;
}

/**
 * Month grid for the Month view: always whole weeks (Sunday-first).
 * Returns { offset, dim, total, cells } where `cells` is an array of Date
 * (including leading/trailing days of neighbouring months). `month` is 0-11.
 */
function buildMonthGrid(year, month) {
  const offset = new Date(year, month, 1).getDay(),
    dim = new Date(year, month + 1, 0).getDate(),
    total = Math.ceil((offset + dim) / 7) * 7;
  const cells = Array.from(
    { length: total },
    (_, i) => new Date(year, month, 1 - offset + i),
  );
  return { offset, dim, total, cells };
}

/** 12 mini-month descriptors for the Year view: [{ month(0-11), offset, days }]. */
function buildYearGrid(year) {
  return Array.from({ length: 12 }, (_, m) => {
    const first = new Date(year, m, 1),
      offset = first.getDay(),
      days = new Date(year, m + 1, 0).getDate();
    return { month: m, offset, days };
  });
}

/** Year numbers offered in the calendar year dropdown (covers all data). */
function buildYearOptions(notes, calendar, calYear) {
  const current = new Date().getFullYear();
  const fromData = notes
    .map((n) => parts(n.date).y)
    .concat(
      calendar.map((e) => Number(String(e.date).slice(0, 4))).filter(Boolean),
    );
  const minY = Math.min(current - 8, ...fromData, calYear);
  const maxY = Math.max(current + 4, ...fromData, calYear);
  const arr = [];
  for (let y = minY; y <= maxY; y++) arr.push(y);
  return arr;
}

/**
 * Turn the event modal's draft into the object stored in the calendar list.
 * `fallbackTitle` is used when the title is blank (the translated word "Event").
 */
function normalizeEventPayload(draft, calendar, eventColors, fallbackTitle) {
  return {
    id: toIntId(draft.id) || uid(calendar),
    title: draft.title.trim() || fallbackTitle,
    date: draft.date,
    repeat: REPEAT_MODES.includes(draft.repeat) ? draft.repeat : "none",
    repeatUntil: draft.repeat === "none" ? "" : draft.repeatUntil || "",
    eventColorId: toIntId(draft.eventColorId, defaultEventColorId(eventColors)),
  };
}
