/* =============================================================================
 * modules/excel/excel.service.js  —  .xlsx import / export (ExcelJS)
 * Load order: 7th (needs config.js, utils.js, i18n, notes.service.js).
 *
 * Workbook layout (4 sheets): Notes, Labels, EventColor, Calendar.
 * Import stays tolerant of legacy columns (date, repeatUntil, bgColor, …).
 * No React / state here: importWorkbook() returns parsed data and the UI
 * decides what to do with it.
 * ========================================================================== */

const dateOf = (v) => {
  if (!v) return null;
  if (v instanceof Date && !isNaN(v)) return iso(v);
  if (typeof v === "object" && v.text) v = v.text;
  const m = String(v)
    .trim()
    .match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  return m ? m[1] + "-" + pad(+m[2]) + "-" + pad(+m[3]) : null;
};
const cellVal = (v) => {
  if (v == null) return "";
  if (typeof v === "object") {
    if (Array.isArray(v.richText))
      return v.richText.map((x) => x.text).join("");
    if (v.text != null) return String(v.text);
    if (v.result != null) return String(v.result);
  }
  return String(v);
};
function sheetToRows(ws) {
  if (!ws) return [];
  const headers = [];
  const rows = [];
  ws.eachRow((row, rowNum) => {
    if (rowNum === 1) {
      row.eachCell({ includeEmpty: true }, (cell, colNum) => {
        headers[colNum] = cellVal(cell.value).trim();
      });
      return;
    }
    const obj = {};
    let hasAny = false;
    row.eachCell({ includeEmpty: true }, (cell, colNum) => {
      const key = headers[colNum];
      if (!key) return;
      const val =
        cell.value instanceof Date ? iso(cell.value) : cellVal(cell.value);
      if (val !== "") hasAny = true;
      obj[key] = val;
    });
    if (hasAny) rows.push(obj);
  });
  return rows;
}
function parseLabels(ws, fallback) {
  if (!ws) return fallback.map((l, i) => ({ ...l, id: toIntId(l.id, i + 1) }));
  const raw = sheetToRows(ws).filter((r) => String(r.name || "").trim() !== "");
  const used = [];
  const ls = raw
    .map((r, i) => {
      const id = toIntId(r.id) || uid(fallback, used);
      const item = {
        o: Number(r.order) || i + 1,
        id,
        name: String(r.name).trim(),
        color: normColorName(r.color || r.colorName || r.bg),
      };
      used.push(item);
      return item;
    })
    .sort((a, b) => a.o - b.o)
    .map(({ o, ...l }) => l);
  return ls.length
    ? ls
    : fallback.map((l, i) => ({ ...l, id: toIntId(l.id, i + 1) }));
}

function parseEventColors(ws, fallback = DEFAULT_EVENT_COLORS) {
  if (!ws) return fallback.map((c, i) => ({ ...c, id: toIntId(c.id, i + 1) }));
  const used = [];
  const rows = sheetToRows(ws).filter(
    (r) => String(r.name || "").trim() !== "",
  );
  const colors = rows
    .map((r, i) => {
      let id = toIntId(r.id) || uid(fallback, used);
      if (used.some((c) => c.id === id)) id = uid(fallback, used);
      const item = {
        id,
        name: String(r.name).trim(),
        color: normColorName(r.color || r.name || "Blue"),
        order: Number(r.order) || i + 1,
      };
      used.push(item);
      return item;
    })
    .sort((a, b) => a.order - b.order)
    .map(({ order, ...c }) => c);
  return colors.length
    ? colors
    : fallback.map((c, i) => ({ ...c, id: toIntId(c.id, i + 1) }));
}

function parseNotes(ws, ls) {
  const rows = sheetToRows(ws);
  const labels = ls.map((l) => ({ ...l })),
    ns = [];
  const pd = (r) => {
    const y = Number(r.year),
      m = Number(r.month),
      d = Number(r.day);
    if (
      Number.isInteger(y) &&
      y >= 1000 &&
      y <= 9999 &&
      Number.isInteger(m) &&
      m >= 1 &&
      m <= 12 &&
      Number.isInteger(d) &&
      d >= 1 &&
      d <= 31
    ) {
      const dt = new Date(y, m - 1, d);
      if (
        dt.getFullYear() === y &&
        dt.getMonth() === m - 1 &&
        dt.getDate() === d
      )
        return y + "-" + pad(m) + "-" + pad(d);
    }
    let legacy = dateOf(r.date);
    if (legacy) return legacy;
    const md = String(r.monthDayYear || "").match(
      /([A-Za-z]+)\s*-\s*(\d{1,2})\s*-\s*(\d{4})/,
    );
    if (md) {
      const k = MONTHS.findIndex((x) =>
        x.toLowerCase().startsWith(md[1].slice(0, 3).toLowerCase()),
      );
      if (k >= 0) return md[3] + "-" + pad(k + 1) + "-" + pad(+md[2]);
    }
    return null;
  };
  rows.forEach((r, i) => {
    const date = pd(r);
    if (!date) return;
    const reqLabId = toIntId(r.labelId, null);
    let l =
      (reqLabId != null && labels.find((x) => x.id === reqLabId)) ||
      labels.find((x) => x.name === String(r.labelName || ""));
    if (!l) {
      if (String(r.labelName || "").trim() || reqLabId != null) {
        l = {
          id: reqLabId || uid(labels, ns),
          name: String(r.labelName || "Imported").trim(),
          color: normColorName(r.labelColor || r.color || "White"),
        };
        labels.push(l);
      } else l = labels[0] || DEF[0];
    }
    ns.push({
      id: toIntId(r.id) || uid(labels, ns),
      date,
      order:
        isNaN(Number(r.order)) || r.order === "" ? 1e6 + i : Number(r.order),
      labelId: l.id,
      done: r.done === true || /^(true|1|yes)$/i.test(String(r.done)),
      title: String(r.title || ""),
      content: String(r.content || ""),
    });
  });
  return { notes: ns, labels };
}
const readCalendarDateParts = (r, prefix = "") => {
  const y = Number(prefix ? r[prefix + "Year"] : r.year);
  const m = Number(prefix ? r[prefix + "Month"] : r.month);
  const d = Number(prefix ? r[prefix + "Day"] : r.day);
  if (
    !Number.isInteger(y) ||
    y < 1000 ||
    y > 9999 ||
    !Number.isInteger(m) ||
    m < 1 ||
    m > 12 ||
    !Number.isInteger(d) ||
    d < 1 ||
    d > 31
  )
    return null;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d
    ? iso(dt)
    : null;
};
function parseCalendar(ws, eventColors = DEFAULT_EVENT_COLORS) {
  const out = [];
  sheetToRows(ws).forEach((r) => {
    // New workbooks use year/month/day columns; older workbooks with date remain supported.
    const date = readCalendarDateParts(r) || dateOf(r.date);
    if (!date) return;
    const repeat = REPEAT_MODES.includes(
      String(r.repeat || "")
        .trim()
        .toLowerCase(),
    )
      ? String(r.repeat).trim().toLowerCase()
      : "none";
    const repeatUntil =
      readCalendarDateParts(r, "repeatUntil") || dateOf(r.repeatUntil) || "";
    const legacyColor = normColorName(r.bgColor || r.color || "Blue");
    const legacyMatch = eventColors.find(
      (c) =>
        c.color === legacyColor ||
        c.name.toLowerCase() ===
          String(r.bgColor || r.color || "")
            .trim()
            .toLowerCase(),
    );
    const requestedColorId = toIntId(r.eventColorId, null);
    const color =
      eventColors.find((c) => c.id === requestedColorId) ||
      legacyMatch ||
      eventColors[0] ||
      DEFAULT_EVENT_COLORS[2];
    out.push({
      id: toIntId(r.id) || uid(out),
      date,
      repeat,
      repeatUntil,
      eventColorId: color.id,
      title: String(r.title || "").trim(),
    });
  });
  return out;
}

/* ---- export --------------------------------------------------------------- */

const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** Trigger a browser download of an ExcelJS workbook. */
const downloadExcelJsWorkbook = async (wb, filename) => {
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: XLSX_MIME });
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/**
 * Build the 4-sheet workbook from app data and download it.
 * Throws Error(t("libMissing")) when ExcelJS did not load.
 */
async function exportWorkbook({ notes, labels, eventColors, calendar }) {
  if (!window.ExcelJS) throw new Error(t("libMissing"));
  const wb = new ExcelJS.Workbook();
  const wsN = wb.addWorksheet("Notes");
  wsN.columns = [
    { header: "id", key: "id", width: 10 },
    { header: "year", key: "year", width: 8 },
    { header: "month", key: "month", width: 8 },
    { header: "day", key: "day", width: 8 },
    { header: "order", key: "order", width: 8 },
    { header: "labelId", key: "labelId", width: 10 },
    { header: "labelName", key: "labelName", width: 16 },
    { header: "labelColor", key: "labelColor", width: 14 },
    { header: "done", key: "done", width: 10 },
    { header: "title", key: "title", width: 28 },
    { header: "content", key: "content", width: 42 },
  ];
  notes.forEach((n, idx) => {
    const p = parts(n.date),
      l = labelOf(labels, n.labelId);
    wsN.addRow({
      id: toIntId(n.id, idx + 1),
      year: p.y,
      month: p.m,
      day: p.d,
      order: n.order,
      labelId: toIntId(l.id, 1),
      labelName: l.name,
      labelColor: normColorName(l.color),
      done: n.done,
      title: n.title,
      content: n.content,
    });
  });
  const wsL = wb.addWorksheet("Labels");
  wsL.columns = [
    { header: "id", key: "id", width: 10 },
    { header: "name", key: "name", width: 18 },
    { header: "color", key: "color", width: 14 },
    { header: "order", key: "order", width: 8 },
  ];
  labels.forEach((l, i) =>
    wsL.addRow({
      id: toIntId(l.id, i + 1),
      name: l.name,
      color: normColorName(l.color),
      order: i + 1,
    }),
  );
  const wsEC = wb.addWorksheet("EventColor");
  wsEC.columns = [
    { header: "id", key: "id", width: 10 },
    { header: "name", key: "name", width: 18 },
    { header: "color", key: "color", width: 14 },
    { header: "order", key: "order", width: 8 },
  ];
  eventColors.forEach((c, i) =>
    wsEC.addRow({
      id: toIntId(c.id, i + 1),
      name: c.name,
      color: normColorName(c.color),
      order: i + 1,
    }),
  );
  const wsC = wb.addWorksheet("Calendar");
  wsC.columns = [
    { header: "id", key: "id", width: 10 },
    { header: "year", key: "year", width: 8 },
    { header: "month", key: "month", width: 8 },
    { header: "day", key: "day", width: 8 },
    { header: "repeat", key: "repeat", width: 12 },
    { header: "repeatUntilYear", key: "repeatUntilYear", width: 16 },
    { header: "repeatUntilMonth", key: "repeatUntilMonth", width: 17 },
    { header: "repeatUntilDay", key: "repeatUntilDay", width: 15 },
    { header: "eventColorId", key: "eventColorId", width: 16 },
    { header: "title", key: "title", width: 36 },
  ];
  [...calendar]
    .sort((a, b) => a.date.localeCompare(b.date))
    .forEach((e, idx) => {
      const p = parts(e.date),
        rp = e.repeatUntil ? parts(e.repeatUntil) : { y: "", m: "", d: "" };
      wsC.addRow({
        id: toIntId(e.id, idx + 1),
        year: p.y,
        month: p.m,
        day: p.d,
        repeat: e.repeat || "none",
        repeatUntilYear: rp.y,
        repeatUntilMonth: rp.m,
        repeatUntilDay: rp.d,
        eventColorId: toIntId(e.eventColorId, defaultEventColorId(eventColors)),
        title: e.title || "",
      });
    });
  await downloadExcelJsWorkbook(wb, "MyNote-data-" + addDays(0) + ".xlsx");
}

/* ---- import --------------------------------------------------------------- */

/**
 * Read an uploaded .xlsx File and parse it. Does NOT touch app state.
 * `current` = { labels, eventColors } (fallbacks for sheets that are missing).
 * Returns { notes|null, labels, eventColors, hasEventColors, calendar|null }.
 * Throws Error with a translated message when the file is unusable.
 */
async function importWorkbook(file, current) {
  if (!window.ExcelJS) throw new Error(t("libMissing"));
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await file.arrayBuffer());
  const wsN = wb.getWorksheet("Notes"),
    wsL = wb.getWorksheet("Labels"),
    wsEC = wb.getWorksheet("EventColor"),
    wsC = wb.getWorksheet("Calendar");
  if (!wsN && !wsC && !wsEC) throw new Error(t("needSheet"));
  let ls = parseLabels(wsL, current.labels),
    ecs = parseEventColors(wsEC, current.eventColors),
    ns = null,
    cal = null;
  if (wsN) {
    const r = parseNotes(wsN, ls);
    ns = r.notes;
    ls = r.labels;
    if (!ns.length) throw new Error(t("noRows"));
  }
  if (wsC) cal = parseCalendar(wsC, ecs);
  return {
    notes: ns,
    labels: ls,
    eventColors: ecs,
    hasEventColors: !!wsEC,
    calendar: cal,
  };
}
