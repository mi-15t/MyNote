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
