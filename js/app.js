function App() {
  const init = useMemo(load, []);
  const ui = useMemo(() => lsGet(UIK, {}), []);
  const [notes, setNotes] = useState(init.notes);
  const [labels, setLabels] = useState(init.labels);
  const [eventColors, setEventColors] = useState(() => {
    const saved = lsGet(EVENT_COLOR_KEY, null);
    return Array.isArray(saved) && saved.length
      ? saved.map((c, i) => ({
          id: toIntId(c.id, i + 1),
          name: String(c.name || "Event color"),
          color: normColorName(c.color || c.name || "Blue"),
        }))
      : DEFAULT_EVENT_COLORS;
  });
  const [calendar, setCalendar] = useState(() => {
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
  });
  const [sel, setSel] = useState(() =>
    ui.sel && typeof ui.sel === "object" ? ui.sel : {},
  );
  const [open, setOpen] = useState(() => ui.open || {});
  const [fl, setFl] = useState(() =>
    ui.fl && init.labels.some((l) => l.id === toIntId(ui.fl, null))
      ? toIntId(ui.fl, null)
      : null,
  );
  const [fs, setFs] = useState(ui.fs || "all");
  const [q, setQ] = useState(ui.q || "");
  const [page, setPage] = useState(() =>
    ui.page === "calendar"
      ? "calendar-year"
      : PAGES.includes(ui.page)
        ? ui.page
        : "board",
  );
  const [edit, setEdit] = useState(() =>
    ui.edit && init.notes.some((n) => n.id === toIntId(ui.edit, null))
      ? toIntId(ui.edit, null)
      : null,
  );
  const [evModal, setEvModal] = useState(null);
  const [dayModal, setDayModal] = useState(null);
  const [hist, setHist] = useState(() => {
    const h = lsGet(HISTK, []);
    return Array.isArray(h) ? h : [];
  });
  const [toast, setToast] = useState(null);
  const [over, setOver] = useState(null);
  const [re, setRe] = useState(() => ui.re || {});
  const [navHidden, setNavHidden] = useState(!!ui.navHidden);
  const [todayIso, setTodayIso] = useState(() => iso(new Date()));
  const [calYear, setCalYear] = useState(() =>
    Number.isInteger(ui.calYear) ? ui.calYear : new Date().getFullYear(),
  );
  const [calMonth, setCalMonth] = useState(() =>
    Number.isInteger(ui.calMonth) && ui.calMonth >= 0 && ui.calMonth <= 11
      ? ui.calMonth
      : new Date().getMonth(),
  );
  const [density, setDensity] = useState(() =>
    ui.density === "compact" ? "compact" : "comfortable",
  );
  const [showOnboard, setShowOnboard] = useState(() => !lsGet(ONBOARDK, false));
  const [tlCollapsed, setTlCollapsed] = useState(() => !!ui.tlCollapsed);

  // Theme
  const [theme, setTheme] = useState(() => {
    const saved = lsGet(THEMEK, null);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  });
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    lsSet(THEMEK, theme);
  }, [theme]);
  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  const drag = useRef(null);
  const dataFile = useRef(null);
  const bodyRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const syncToday = () =>
      setTodayIso((prev) => {
        const cur = iso(new Date());
        return cur !== prev ? cur : prev;
      });
    syncToday();
    const timer = setInterval(syncToday, 60000);
    window.addEventListener("focus", syncToday);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", syncToday);
    };
  }, []);

  useEffect(() => {
    lsSet(KEY, { notes, labels });
  }, [notes, labels]);
  useEffect(() => {
    lsSet(CALK, calendar);
  }, [calendar]);
  useEffect(() => {
    lsSet(EVENT_COLOR_KEY, eventColors);
  }, [eventColors]);
  useEffect(() => {
    lsSet(HISTK, hist);
  }, [hist]);
  useEffect(() => {
    lsSet(UIK, {
      page,
      sel,
      open,
      fl,
      fs,
      q,
      navHidden,
      calYear,
      calMonth,
      edit,
      re,
      density,
      tlCollapsed,
    });
  }, [
    page,
    sel,
    open,
    fl,
    fs,
    q,
    navHidden,
    calYear,
    calMonth,
    edit,
    re,
    density,
    tlCollapsed,
  ]);
  useEffect(() => {
    const v = Number(lsGet(SCROLLK, 0));
    if (v > 0)
      setTimeout(() => {
        if (bodyRef.current) bodyRef.current.scrollTop = v;
      }, 60);
  }, []);
  const scrollT = useRef(null);
  const onScroll = (e) => {
    const t = e.currentTarget.scrollTop;
    clearTimeout(scrollT.current);
    scrollT.current = setTimeout(() => lsSet(SCROLLK, t), 200);
  };
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (e.target.tagName || "").toLowerCase();
        if (tag === "input" || tag === "textarea" || tag === "select") return;
        e.preventDefault();
        if (searchRef.current) searchRef.current.focus();
      }
      if (e.key === "Escape") {
        if (document.activeElement === searchRef.current) {
          setQ("");
          searchRef.current.blur();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const L = (id) => labels.find((l) => l.id === toIntId(id, null)) || labels[0];
  const snap = () =>
    setHist((h) => [...h.slice(-9), { notes, labels, calendar, eventColors }]);
  const flash = (msg, undo) => setToast({ msg, undo });
  const undo = () => {
    const h = hist[hist.length - 1];
    if (!h) return;
    setNotes(h.notes);
    setLabels(h.labels);
    if (h.calendar) setCalendar(h.calendar);
    if (h.eventColors) setEventColors(h.eventColors);
    setHist(hist.slice(0, -1));
    flash("Undone");
  };
  const inScope = (n) => {
    const p = parts(n.date);
    return (
      (!sel.y || p.y === sel.y) &&
      (!sel.m || p.m === sel.m) &&
      (!sel.d || p.d === sel.d)
    );
  };
  const visible = notes.filter(
    (n) =>
      inScope(n) &&
      (!fl || n.labelId === fl) &&
      (fs === "all" || (fs === "done") === n.done) &&
      (!q ||
        (n.title + " " + n.content + " " + fmt(n.date))
          .toLowerCase()
          .includes(q.toLowerCase())),
  );
  const days = [...new Set(visible.map((n) => n.date))].sort();

  const move = (id, before, date) =>
    setNotes((ns) => {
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
    });
  const upd = (id, p) => {
    const { date, ...rest } = p;
    setNotes((ns) => ns.map((n) => (n.id === id ? { ...n, ...rest } : n)));
    if (date) move(id, null, date);
  };
  const add = (date) => {
    const id = uid(notes);
    setNotes((ns) =>
      norm([
        ...ns,
        {
          ...mk(date, "", "", fl || labels[0].id, false, notes),
          id,
          order: 1e6,
        },
      ]),
    );
    setEdit(id);
  };
  const del = (id) => {
    const n = notes.find((x) => x.id === id);
    if (!n) return;
    if (
      !window.confirm("Delete this note? This action can be undone with Undo.")
    )
      return;
    snap();
    setNotes((ns) => reindex(ns.filter((x) => x.id !== id)));
    setEdit(null);
    flash("Note deleted", true);
  };
  const duplicate = (id) => {
    const source = notes.find((n) => n.id === id);
    if (!source) return;
    const copy = {
      ...source,
      id: uid(notes),
      title: (source.title || "Untitled") + " (copy)",
      order: 1e6,
      done: false,
    };
    snap();
    setNotes((ns) => norm([...ns, copy]));
    setEdit(copy.id);
    flash("Note duplicated", true);
  };
  const setLab = (id, labelId) =>
    upd(id, { labelId: toIntId(labelId, labels[0].id) });

  const moveEventToDate = (eventId, dateStr) => {
    const base = calendar.find((x) => x.id === eventId);
    if (!base || !dateStr) return;
    if (base.repeat && base.repeat !== "none") {
      flash("Repeating events cannot be moved to a single date");
      return;
    }
    if (base.date === dateStr) return;
    snap();
    setCalendar((cs) =>
      cs.map((x) => (x.id === eventId ? { ...x, date: dateStr } : x)),
    );
    flash("Event moved to " + fmt(dateStr), true);
  };
  const dropCard = (id) => {
    if (drag.current && drag.current.kind === "note" && drag.current.id !== id)
      move(drag.current.id, id);
    setOver(null);
  };
  const dropDay = (date) => {
    if (!drag.current) {
      setOver(null);
      return;
    }
    if (drag.current.kind === "note") move(drag.current.id, null, date);
    else if (drag.current.kind === "event")
      moveEventToDate(drag.current.id, date);
    setOver(null);
  };
  const dropLab = (lid) => {
    if (drag.current && drag.current.kind === "note") {
      setLab(drag.current.id, lid);
      flash("Moved note to " + L(lid).name);
    }
    setOver(null);
  };

  const newDate = () =>
    sel.d ? sel.y + "-" + pad(sel.m) + "-" + pad(sel.d) : addDays(0);

  const hasActiveFilters = Boolean(q.trim() || fl || fs !== "all");
  const clearAllFilters = () => {
    setQ("");
    setFl(null);
    setFs("all");
  };

  const clickStat = (type) => {
    if (type === "all") {
      setFs("all");
      return;
    }
    if (type === "done") {
      setFs(fs === "done" ? "all" : "done");
      return;
    }
    if (type === "open") {
      setFs(fs === "open" ? "all" : "open");
      return;
    }
  };

  const rangeStart = calYear + "-01-01";
  const rangeEnd = calYear + "-12-31";
  const expandedEvents = useMemo(
    () => expandEvents(calendar, rangeStart, rangeEnd),
    [calendar, rangeStart, rangeEnd],
  );
  const calVisible = notes.filter(
    (n) =>
      (!fl || n.labelId === fl) &&
      (fs === "all" || (fs === "done") === n.done) &&
      (!q ||
        (n.title + " " + n.content + " " + fmt(n.date))
          .toLowerCase()
          .includes(q.toLowerCase())),
  );
  const calFor = (dt) => calVisible.filter((n) => n.date === dt);
  const eventFor = (dt) =>
    expandedEvents.filter(
      (e) =>
        e.occurrenceDate === dt &&
        (!q || (e.title || "").toLowerCase().includes(q.toLowerCase())),
    );

  const openNewEvent = (dateStr = "") =>
    setEvModal({
      id: null,
      title: "",
      date: dateStr || addDays(0),
      repeat: "none",
      repeatUntil: "",
      eventColorId: defaultEventColorId(eventColors),
    });
  const openEditEvent = (ev) => {
    const base = calendar.find((x) => x.id === ev.id) || ev;
    setEvModal({
      id: base.id,
      title: base.title || "",
      date: base.date,
      repeat: base.repeat || "none",
      repeatUntil: base.repeatUntil || "",
      eventColorId: toIntId(
        base.eventColorId,
        defaultEventColorId(eventColors),
      ),
    });
  };
  const saveEvent = () => {
    if (!evModal || !evModal.date) return;
    snap();
    const payload = {
      id: toIntId(evModal.id) || uid(calendar),
      title: evModal.title.trim() || "Event",
      date: evModal.date,
      repeat: REPEAT_MODES.includes(evModal.repeat) ? evModal.repeat : "none",
      repeatUntil: evModal.repeat === "none" ? "" : evModal.repeatUntil || "",
      eventColorId: toIntId(
        evModal.eventColorId,
        defaultEventColorId(eventColors),
      ),
    };
    setCalendar((cs) =>
      evModal.id
        ? cs.map((x) => (x.id === evModal.id ? payload : x))
        : [...cs, payload],
    );
    setEvModal(null);
    flash(evModal.id ? "Event updated" : "Event added", true);
  };
  const deleteEvent = (id) => {
    if (!id) return;
    snap();
    setCalendar((cs) => cs.filter((x) => x.id !== id));
    setEvModal(null);
    flash("Event deleted", true);
  };

  const yearMonths = Array.from({ length: 12 }, (_, m) => {
    const first = new Date(calYear, m, 1),
      offset = first.getDay(),
      days = new Date(calYear, m + 1, 0).getDate();
    return { month: m, offset, days };
  });
  const goToday = () => {
    const t = new Date();
    setCalYear(t.getFullYear());
    setCalMonth(t.getMonth());
  };

  // Year range for dropdown
  const yearOptions = useMemo(() => {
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
  }, [notes, calendar, calYear]);

  const downloadExcelJsWorkbook = async (wb, filename) => {
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const exportData = async () => {
    try {
      if (!window.ExcelJS) throw new Error("ExcelJS library is not loaded");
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
          l = L(n.labelId);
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
            eventColorId: toIntId(
              e.eventColorId,
              defaultEventColorId(eventColors),
            ),
            title: e.title || "",
          });
        });
      await downloadExcelJsWorkbook(wb, "MyNote-data-" + addDays(0) + ".xlsx");
      flash(
        "Exported " +
          notes.length +
          " notes, " +
          labels.length +
          " labels, " +
          eventColors.length +
          " event colors, " +
          calendar.length +
          " calendar events",
      );
    } catch (e) {
      console.error(e);
      flash("Export failed: " + (e.message || "please try again"));
    }
  };
  const importData = async (f) => {
    try {
      if (!window.ExcelJS) throw new Error("ExcelJS library is not loaded");
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(await f.arrayBuffer());
      const wsN = wb.getWorksheet("Notes"),
        wsL = wb.getWorksheet("Labels"),
        wsEC = wb.getWorksheet("EventColor"),
        wsC = wb.getWorksheet("Calendar");
      if (!wsN && !wsC && !wsEC)
        throw new Error(
          "File must contain a Notes, Calendar, or EventColor sheet",
        );
      let ls = parseLabels(wsL, labels),
        ecs = parseEventColors(wsEC, eventColors),
        ns = null,
        cal = null;
      if (wsN) {
        const r = parseNotes(wsN, ls);
        ns = r.notes;
        ls = r.labels;
        if (!ns.length) throw new Error("No valid note rows");
      }
      if (wsC) cal = parseCalendar(wsC, ecs);
      const msg =
        "Replace current data with the imported file?\n" +
        (ns
          ? "• " + ns.length + " notes, " + ls.length + " labels\n"
          : "• Notes: unchanged\n") +
        (wsEC
          ? "• " + ecs.length + " event colors\n"
          : "• Event colors: unchanged\n") +
        (cal
          ? "• " + cal.length + " calendar events"
          : "• Calendar: unchanged");
      if (!window.confirm(msg)) return;
      snap();
      if (ns) {
        setLabels(ls);
        setNotes(norm(ns));
        setSel({});
        setFl(null);
        setEdit(null);
      }
      if (wsEC) setEventColors(ecs);
      if (cal) {
        setCalendar(cal);
        const yrs = cal.map((e) => Number(e.date.slice(0, 4))).filter(Boolean);
        if (!ns && yrs.length) setCalYear(Math.min(...yrs));
      }
      flash(
        "Imported " +
          (ns ? ns.length + " notes, " : "") +
          (wsEC ? ecs.length + " event colors, " : "") +
          (cal ? cal.length + " calendar events" : ""),
        true,
      );
    } catch (e) {
      console.error(e);
      flash("Import failed: " + (e.message || "invalid workbook"));
    }
  };

  const delLabel = (id) => {
    const targetId = toIntId(re[id], null);
    const to = (
      labels.find((l) => l.id === targetId && l.id !== id) ||
      labels.find((l) => l.id === 4 && l.id !== id) ||
      labels.find((l) => l.id !== id)
    ).id;
    const affected = notes.filter((n) => n.labelId === id).length;
    const msg =
      affected > 0
        ? `Delete label "${L(id).name}" and reassign ${affected} note(s) to "${L(to).name}"?`
        : `Delete unused label "${L(id).name}"?`;
    if (!window.confirm(msg)) return;
    snap();
    setNotes((ns) =>
      ns.map((n) => (n.labelId === id ? { ...n, labelId: to } : n)),
    );
    setLabels((ls) => ls.filter((l) => l.id !== id));
    if (fl === id) setFl(null);
    flash(
      "Label deleted, " + affected + " note(s) moved to " + L(to).name,
      true,
    );
  };
  const updLab = (id, p) =>
    setLabels((ls) => ls.map((l) => (l.id === id ? { ...l, ...p } : l)));

  const years = [...new Set(notes.map((n) => parts(n.date).y))].sort();
  const cnt = (f) =>
    notes.filter((n) => {
      const p = parts(n.date);
      return (
        (!f.y || p.y === f.y) && (!f.m || p.m === f.m) && (!f.d || p.d === f.d)
      );
    }).length;

  const Node = ({ lvl, text, count, active, open: o, onOpen, onSel, date }) =>
    html`<button
      className=${"nav" +
      (active ? " on" : "") +
      (over === "t" + date ? " drop" : "")}
      style=${{ paddingLeft: 8 + lvl * 14 }}
      onClick=${onSel}
      onDragOver=${date
        ? (e) => {
            e.preventDefault();
            setOver("t" + date);
          }
        : null}
      onDragLeave=${() => setOver(null)}
      onDrop=${date
        ? (e) => {
            e.preventDefault();
            dropDay(date);
          }
        : null}
    >
      ${onOpen
        ? html`<span
            onClick=${(e) => {
              e.stopPropagation();
              onOpen();
            }}
            style=${{ display: "inline-flex" }}
            ><${Ic} n=${o ? "down" : "right"} s=${14}
          /></span>`
        : html`<span style=${{ width: 14 }} />`}
      ${text}<span className="c">${count}</span>
    </button>`;

  const sc = notes.filter(inScope);
  const dn = sc.filter((n) => n.done).length;
  const gk = sel.d
    ? (n) => n.labelId
    : !sel.y
      ? (n) => parts(n.date).y
      : !sel.m
        ? (n) => parts(n.date).m
        : (n) => parts(n.date).d;
  const gt = (k) =>
    sel.d
      ? L(k).name
      : !sel.y
        ? k
        : !sel.m
          ? MONTHS[k - 1]
          : MONTHS[sel.m - 1] + " - " + pad(k) + " - " + sel.y;
  const gs = (k) =>
    sel.d
      ? {}
      : !sel.y
        ? { y: k }
        : !sel.m
          ? { y: sel.y, m: k }
          : { y: sel.y, m: sel.m, d: k };
  const gm = new Map();
  sc.forEach((n) => {
    const k = gk(n);
    const g = gm.get(k) || { t: 0, d: 0 };
    g.t++;
    if (n.done) g.d++;
    gm.set(k, g);
  });
  const bd = [...gm.entries()].sort((a, b) => (sel.d ? 0 : a[0] - b[0]));
  const crumb = !sel.y
    ? "All notes"
    : sel.d
      ? fmt(sel.y + "-" + pad(sel.m) + "-" + pad(sel.d))
      : sel.m
        ? MONTHS[sel.m - 1] + " " + sel.y
        : String(sel.y);

  const card = (n) => {
    const l = L(n.labelId),
      st = styleOfColor(l.color);
    return html`<div
      key=${n.id}
      className=${"card" +
      (n.done ? " done" : "") +
      (over === n.id ? " over" : "")}
      draggable="true"
      style=${{ background: st.bg, color: st.fg, borderColor: st.border }}
      onDragStart=${(e) => {
        drag.current = { kind: "note", id: n.id };
        e.dataTransfer.setData("text/plain", String(n.id));
        e.dataTransfer.effectAllowed = "move";
      }}
      onDragEnd=${() => {
        drag.current = null;
        setOver(null);
      }}
      onDragOver=${(e) => {
        e.preventDefault();
        e.stopPropagation();
        setOver(n.id);
      }}
      onDrop=${(e) => {
        e.preventDefault();
        e.stopPropagation();
        dropCard(n.id);
      }}
      onClick=${() => setEdit(n.id)}
    >
      <div style=${{ display: "flex", gap: 8, alignItems: "flex-start" }}>
        <button
          className="ck"
          title="Toggle done"
          onClick=${(e) => {
            e.stopPropagation();
            upd(n.id, { done: !n.done });
          }}
        >
          ${n.done && html`<${Ic} n="check" s=${12} />`}
        </button>
        <div className="t" style=${{ flex: 1 }}>${n.title || "Untitled"}</div>
        <span style=${{ opacity: 0.45, display: "inline-flex" }}
          ><${Ic} n="grip" s=${14}
        /></span>
      </div>
      ${n.content && html`<div className="p">${n.content}</div>`}
      <div className="ft" onClick=${(e) => e.stopPropagation()}>
        <select
          value=${n.labelId}
          onChange=${(e) => setLab(n.id, Number(e.target.value))}
        >
          ${labels.map(
            (x) => html`<option key=${x.id} value=${x.id}>${x.name}</option>`,
          )}
        </select>
        <span style=${{ flex: 1 }} />
        <button
          className="ib"
          title="Duplicate"
          onClick=${() => duplicate(n.id)}
        >
          <${Ic} n="copy" s=${15} />
        </button>
        <button className="ib" title="Edit" onClick=${() => setEdit(n.id)}>
          <${Ic} n="edit" s=${15} />
        </button>
        <button className="ib" title="Delete" onClick=${() => del(n.id)}>
          <${Ic} n="trash" s=${15} />
        </button>
      </div>
    </div>`;
  };

  /* ===== Calendar Month View with Dropdowns ===== */
  const monthView = () => {
    const offset = new Date(calYear, calMonth, 1).getDay(),
      dim = new Date(calYear, calMonth + 1, 0).getDate(),
      total = Math.ceil((offset + dim) / 7) * 7;
    const cells = Array.from(
      { length: total },
      (_, i) => new Date(calYear, calMonth, 1 - offset + i),
    );
    return html`<div className="cal-head">
        <div className="cal-title">${MONTHS[calMonth]} ${calYear}</div>
        <div className="cal-selects">
          <select
            value=${calMonth}
            onChange=${(e) => setCalMonth(Number(e.target.value))}
            title="Select month"
          >
            ${MONTHS.map(
              (m, i) => html`<option key=${i} value=${i}>${m}</option>`,
            )}
          </select>
          <select
            value=${calYear}
            onChange=${(e) => setCalYear(Number(e.target.value))}
            title="Select year"
          >
            ${yearOptions.map(
              (y) => html`<option key=${y} value=${y}>${y}</option>`,
            )}
          </select>
          <button className="btn" onClick=${goToday}>Today</button>
          <button
            className="btn p"
            onClick=${() =>
              openNewEvent(calYear + "-" + pad(calMonth + 1) + "-01")}
          >
            <${Ic} n="plus" s=${14} />Add event
          </button>
        </div>
      </div>
      <div className="cal-grid">
        ${WEEKDAYS.map(
          (w) => html`<div key=${w} className="cal-week">${w}</div>`,
        )}
        ${cells.map((d) => {
          const dt = iso(d),
            isToday = dt === todayIso,
            ev = eventFor(dt),
            nn = calFor(dt);
          const items = [
              ...ev.map((e) => ({ k: "e", e })),
              ...nn.map((n) => ({ k: "n", n })),
            ],
            shown = items.slice(0, 3),
            more = items.length - shown.length;
          const isCurrentMonth = d.getMonth() === calMonth;
          return html`<div
            key=${dt}
            className=${"cal-cell" +
            (isToday ? " today-cell" : "") +
            (over === "c" + dt ? " over" : "")}
            style=${!isCurrentMonth ? { opacity: 0.45 } : undefined}
            onDragOver=${(e) => {
              e.preventDefault();
              setOver("c" + dt);
            }}
            onDragLeave=${(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setOver(null);
            }}
            onDrop=${(e) => {
              e.preventDefault();
              dropDay(dt);
            }}
          >
            <div className="cal-date">
              <span
                className="num"
                style=${{ cursor: "pointer" }}
                title="Open day details"
                onClick=${() => setDayModal(dt)}
                >${d.getDate()}</span
              >
              <span style=${{ display: "inline-flex", gap: 2 }}>
                <button
                  className="cal-add"
                  title="Add event"
                  onClick=${() => openNewEvent(dt)}
                >
                  Event
                </button>
                <button
                  className="cal-add"
                  title="Add note"
                  onClick=${() => add(dt)}
                >
                  <${Ic} n="plus" s=${13} />Note
                </button>
              </span>
            </div>
            ${shown.map((it, i) => {
              if (it.k === "e") {
                const st = styleOfEventColor(eventColors, it.e.eventColorId);
                const isNonRepeat = !it.e.repeat || it.e.repeat === "none";
                const repTag = !isNonRepeat
                  ? " (" + REPEAT_LABELS[it.e.repeat] + ")"
                  : "";
                return html`<button
                  key=${"e" + i + "-" + dt}
                  className="cal-item"
                  draggable=${isNonRepeat ? "true" : "false"}
                  title=${(it.e.title || "Event") +
                  repTag +
                  (isNonRepeat ? " · Drag to move" : "")}
                  style=${{ background: st.bg, color: st.fg }}
                  onDragStart=${(e) => {
                    if (!isNonRepeat) {
                      e.preventDefault();
                      return;
                    }
                    drag.current = { kind: "event", id: it.e.id };
                    e.dataTransfer.setData("text/plain", "event:" + it.e.id);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragEnd=${() => {
                    drag.current = null;
                    setOver(null);
                  }}
                  onClick=${() => openEditEvent(it.e)}
                >
                  ${(it.e.title || "Event") + repTag}
                </button>`;
              }
              const l = L(it.n.labelId),
                st = styleOfColor(l.color);
              return html`<button
                key=${it.n.id}
                className=${"cal-item" + (it.n.done ? " done" : "")}
                draggable="true"
                title=${(it.n.title || "Untitled") + " · Drag to move"}
                style=${{ background: st.bg, color: st.fg }}
                onDragStart=${(e) => {
                  drag.current = { kind: "note", id: it.n.id };
                  e.dataTransfer.setData("text/plain", "note:" + it.n.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragEnd=${() => {
                  drag.current = null;
                  setOver(null);
                }}
                onClick=${() => setEdit(it.n.id)}
              >
                ${it.n.title || "Untitled"}
              </button>`;
            })}
            ${more > 0 &&
            html`<button className="cal-more" onClick=${() => setDayModal(dt)}>
              +${more} more
            </button>`}
          </div>`;
        })}
      </div>`;
  };

  const yearView = () =>
    html`<div className="year-tools">
        <div className="year-label">Calendar · ${calYear}</div>
        <div className="cal-selects">
          <select
            value=${calYear}
            onChange=${(e) => setCalYear(Number(e.target.value))}
            title="Select year"
          >
            ${yearOptions.map(
              (y) => html`<option key=${y} value=${y}>${y}</option>`,
            )}
          </select>
          <button
            className="btn"
            onClick=${() => setCalYear(new Date().getFullYear())}
          >
            This year
          </button>
          <button
            className="btn p"
            onClick=${() => openNewEvent(calYear + "-01-01")}
          >
            <${Ic} n="plus" s=${14} />Add event
          </button>
        </div>
      </div>
      <div className="year-grid">
        ${yearMonths.map((m) => {
          const mPrefix = calYear + "-" + pad(m.month + 1) + "-";
          const mEvents = expandedEvents.filter((e) =>
            e.occurrenceDate.startsWith(mPrefix),
          );
          return html`<section className="month-box" key=${m.month}>
            <h3
              className="month-name"
              title="Open month view"
              onClick=${() => {
                setCalMonth(m.month);
                setPage("calendar-month");
              }}
            >
              ${MONTHS[m.month]}
            </h3>
            <div className="month-mini">
              ${WEEKDAYS.map(
                (w) => html`<div class="wd" key=${w}>${w[0]}</div>`,
              )}
              ${Array.from(
                { length: m.offset },
                (_, i) =>
                  html`<span
                    className="month-day blank"
                    key=${"b" + i}
                  ></span>`,
              )}
              ${Array.from({ length: m.days }, (_, i) => {
                const dt = calYear + "-" + pad(m.month + 1) + "-" + pad(i + 1);
                const isToday = dt === todayIso;
                const ev = eventFor(dt),
                  notesOnDay = calFor(dt);
                const tip =
                  (isToday ? "Today · " : "") +
                  ([
                    ...ev.map((x) => x.title),
                    ...notesOnDay.map((x) => x.title || "Untitled"),
                  ]
                    .filter(Boolean)
                    .join(" · ") || dt);
                const st = ev[0]
                  ? styleOfEventColor(eventColors, ev[0].eventColorId)
                  : null;
                const dayStyle = isToday
                  ? undefined
                  : st
                    ? {
                        background: st.bg,
                        color: st.fg,
                        borderColor: st.border,
                        fontWeight: 700,
                      }
                    : undefined;
                return html`<button
                  key=${dt}
                  className=${"month-day" + (isToday ? " today" : "")}
                  style=${dayStyle}
                  title=${tip}
                  onClick=${() => setDayModal(dt)}
                >
                  ${i + 1}${notesOnDay.length > 0 &&
                  html`<span className="ndot" />`}
                </button>`;
              })}
            </div>
            ${mEvents.length > 0 &&
            html`<div className="cal-note">
              ${mEvents.length} calendar event(s)
            </div>`}
          </section>`;
        })}
      </div>
      <p style=${{ color: "var(--mu)", fontSize: 12, marginTop: 14 }}>
        Click a month name to open Calendar month. Click any date to inspect or
        add events and notes.
      </p>`;

  const en = notes.find((n) => n.id === edit);

  return html`<div className=${"app" + (navHidden ? " nav-hidden" : "")}>
    <aside className="side">
      <div className="brand">
        <div className="logo"><${Ic} n="board" s=${17} /></div>
        MyNote
        <span className="ver">v1</span>
      </div>

      <button
        className=${"nav" + (page === "board" ? " on" : "")}
        onClick=${() => setPage("board")}
      >
        <${Ic} n="board" />Dashboard<span className="c">${notes.length}</span>
      </button>
      <button
        className=${"nav" + (page === "calendar-month" ? " on" : "")}
        onClick=${() => setPage("calendar-month")}
      >
        <${Ic} n="cal" />Calendar month
      </button>
      <button
        className=${"nav" + (page === "calendar-year" ? " on" : "")}
        onClick=${() => setPage("calendar-year")}
      >
        <${Ic} n="cal" />Calendar year
      </button>
      <button
        className=${"nav" + (page === "labels" ? " on" : "")}
        onClick=${() => setPage("labels")}
      >
        <${Ic} n="tag" />Label settings<span className="c"
          >${labels.length}</span
        >
      </button>

      <div className="sec">
        Timeline
        <span
          className="toggle"
          title=${tlCollapsed ? "Expand timeline" : "Collapse timeline"}
          onClick=${() => setTlCollapsed((v) => !v)}
        >
          <${Ic} n=${tlCollapsed ? "right" : "down"} s=${14} />
        </span>
      </div>
      ${!tlCollapsed &&
      html`<div className="timeline-wrap">
        <${Node}
          lvl=${0}
          text="All dates"
          count=${notes.length}
          active=${!sel.y}
          onSel=${() => {
            setSel({});
            setPage("board");
          }}
        />
        ${years.map(
          (y) =>
            html`<div className="tl-year" key=${y}>
              <${Node}
                lvl=${0}
                text=${y}
                count=${cnt({ y })}
                active=${sel.y === y && !sel.m}
                open=${open[y] !== false}
                onOpen=${() => setOpen({ ...open, [y]: open[y] === false })}
                onSel=${() => {
                  setSel({ y });
                  setPage("board");
                }}
              />
              ${open[y] !== false &&
              html`<div className="tl-months">
                ${[
                  ...new Set(
                    notes
                      .filter((n) => parts(n.date).y === y)
                      .map((n) => parts(n.date).m),
                  ),
                ]
                  .sort((a, b) => a - b)
                  .map(
                    (m) =>
                      html`<div key=${m}>
                        <${Node}
                          lvl=${1}
                          text=${MONTHS[m - 1]}
                          count=${cnt({ y, m })}
                          active=${sel.y === y && sel.m === m && !sel.d}
                          open=${open[y + "-" + m] !== false}
                          onOpen=${() =>
                            setOpen({
                              ...open,
                              [y + "-" + m]: open[y + "-" + m] === false,
                            })}
                          onSel=${() => {
                            setSel({ y, m });
                            setPage("board");
                          }}
                        />
                        ${open[y + "-" + m] !== false &&
                        html`<div className="tl-days">
                          ${[
                            ...new Set(
                              notes
                                .filter((n) => {
                                  const p = parts(n.date);
                                  return p.y === y && p.m === m;
                                })
                                .map((n) => n.date),
                            ),
                          ]
                            .sort()
                            .map((dt) => {
                              const p = parts(dt);
                              return html`<${Node}
                                key=${dt}
                                lvl=${2}
                                date=${dt}
                                text=${fmt(dt)}
                                count=${cnt(p)}
                                active=${sel.y === p.y &&
                                sel.m === p.m &&
                                sel.d === p.d}
                                onSel=${() => {
                                  setSel(p);
                                  setPage("board");
                                }}
                              />`;
                            })}
                        </div>`}
                      </div>`,
                  )}
              </div>`}
            </div>`,
        )}
      </div>`}

      <div className="sec">Labels · drop card to assign</div>
      ${labels.map((l) => {
        const st = styleOfColor(l.color),
          isOver = over === "l" + l.id;
        return html`<button
          key=${l.id}
          className=${"nav" +
          (fl === l.id ? " on" : "") +
          (isOver ? " drop" : "")}
          onClick=${() => {
            setFl(fl === l.id ? null : l.id);
            setPage("board");
          }}
          onDragOver=${(e) => {
            e.preventDefault();
            setOver("l" + l.id);
          }}
          onDragLeave=${() => setOver(null)}
          onDrop=${(e) => {
            e.preventDefault();
            dropLab(l.id);
          }}
        >
          <span
            className="dot"
            style=${{ background: st.bg, borderColor: st.border }}
          />
          ${l.name}
          ${isOver
            ? html`<span className="drop-hint" style=${{ marginLeft: "auto" }}
                >Assign</span
              >`
            : html`<span className="c"
                >${notes.filter((n) => n.labelId === l.id).length}</span
              >`}
        </button>`;
      })}
    </aside>

    <main className="main">
      <div className="top">
        <button
          className="btn"
          title=${navHidden ? "Show navigation" : "Hide navigation"}
          onClick=${() => setNavHidden((v) => !v)}
        >
          <${Ic} n="board" />${navHidden ? "Show nav" : "Hide nav"}
        </button>
        <div className="srch">
          <${Ic} n="search" s=${15} />
          <input
            ref=${searchRef}
            placeholder="Search title, content or date…  (press / )"
            value=${q}
            onChange=${(e) => setQ(e.target.value)}
          />
          ${q &&
          html`<button
            className="ib"
            title="Clear search"
            onClick=${() => setQ("")}
          >
            <${Ic} n="x" s=${14} />
          </button>`}
        </div>
        <select value=${fs} onChange=${(e) => setFs(e.target.value)}>
          <option value="all">All status</option>
          <option value="open">Open</option>
          <option value="done">Done</option>
        </select>
        <div className="density-toggle" title="Card density">
          <button
            className=${density === "comfortable" ? "on" : ""}
            onClick=${() => setDensity("comfortable")}
          >
            Comfort
          </button>
          <button
            className=${density === "compact" ? "on" : ""}
            onClick=${() => setDensity("compact")}
          >
            Compact
          </button>
        </div>
        <button
          className="theme-btn"
          title=${theme === "dark"
            ? "Switch to light mode"
            : "Switch to dark mode"}
          onClick=${toggleTheme}
        >
          <${Ic} n=${theme === "dark" ? "sun" : "moon"} s=${18} />
        </button>
        <button className="btn" disabled=${!hist.length} onClick=${undo}>
          <${Ic} n="undo" />Undo
        </button>
        <button
          className="btn"
          title="Import .xlsx"
          onClick=${() => dataFile.current.click()}
        >
          <${Ic} n="up" />Import
        </button>
        <button className="btn" title="Export .xlsx" onClick=${exportData}>
          <${Ic} n="dl" />Export
        </button>
        <button className="btn p" onClick=${() => add(newDate())}>
          <${Ic} n="plus" />New note
        </button>
        <input
          ref=${dataFile}
          type="file"
          accept=".xlsx"
          style=${{ display: "none" }}
          onChange=${(e) => {
            const f = e.target.files[0];
            e.target.value = "";
            f && importData(f);
          }}
        />
      </div>

      ${hasActiveFilters &&
      html`<div className="filter-bar">
        <span
          style=${{
            color: "var(--mu)",
            fontWeight: 600,
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
          }}
        >
          <${Ic} n="filter" s=${13} /> Active filters:
        </span>
        ${q.trim() &&
        html`<span className="fchip"
          >Search: "${q.trim()}"
          <button onClick=${() => setQ("")}><${Ic} n="x" s=${12} /></button
        ></span>`}
        ${fl &&
        html`<span className="fchip"
          >Label: ${L(fl).name}
          <button onClick=${() => setFl(null)}><${Ic} n="x" s=${12} /></button
        ></span>`}
        ${fs !== "all" &&
        html`<span className="fchip"
          >Status: ${fs}
          <button onClick=${() => setFs("all")}><${Ic} n="x" s=${12} /></button
        ></span>`}
        <button
          className="btn sm"
          style=${{ marginLeft: "auto" }}
          onClick=${clearAllFilters}
        >
          Clear all
        </button>
      </div>`}

      <div className="body" ref=${bodyRef} onScroll=${onScroll}>
        ${page === "board"
          ? html`
              ${showOnboard &&
              html`<div className="onboard">
                <div>
                  <b>MyNote v1</b>
                  <div style=${{ fontSize: 13, color: "var(--mu)" }}>
                    Drag cards to reorder · Drop on a label to recolor · Press
                    <kbd
                      style=${{
                        background: "var(--bd)",
                        padding: "1px 5px",
                        borderRadius: 4,
                      }}
                      >/</kbd
                    >
                    to search · Toggle theme with the moon/sun button
                  </div>
                </div>
                <button
                  className="btn sm"
                  onClick=${() => {
                    setShowOnboard(false);
                    lsSet(ONBOARDK, true);
                  }}
                >
                  Got it
                </button>
              </div>`}

              <h1 className="crumb">
                ${crumb}
                ${fl &&
                html` ·
                  <span style=${{ color: "var(--ac)" }}>${L(fl).name}</span>`}
                ${hasActiveFilters &&
                html`<span
                  style=${{
                    fontSize: 14,
                    fontWeight: 500,
                    color: "var(--mu)",
                    marginLeft: 8,
                  }}
                  >· ${visible.length}
                  result${visible.length !== 1 ? "s" : ""}</span
                >`}
              </h1>

              <div className="stats">
                <div
                  className=${"stat" + (fs === "all" && !fl ? " active" : "")}
                  onClick=${() => clickStat("all")}
                  title="Show all notes"
                >
                  <b>${sc.length}</b><span>Total notes</span>
                </div>
                <div
                  className=${"stat" + (fs === "done" ? " active" : "")}
                  onClick=${() => clickStat("done")}
                  title="Filter completed"
                >
                  <b>${dn}</b><span>Completed</span>
                </div>
                <div
                  className=${"stat" + (fs === "open" ? " active" : "")}
                  onClick=${() => clickStat("open")}
                  title="Filter open notes"
                >
                  <b>${sc.length - dn}</b><span>Open</span>
                </div>
                <div className="stat" style=${{ cursor: "default" }}>
                  <b>${sc.length ? Math.round((dn / sc.length) * 100) : 0}%</b
                  ><span>Progress</span>
                </div>
              </div>

              ${bd.length > 0 &&
              html`<div className="bd">
                ${bd.map(([k, g]) => {
                  const barColor = sel.d
                    ? styleOfColor(L(k).color).border
                    : undefined;
                  return html`<div
                    key=${k}
                    className="row"
                    onClick=${() => !sel.d && setSel(gs(k))}
                  >
                    <span>${gt(k)}</span>
                    <div className="bar">
                      <i
                        style=${{
                          width: (g.d / g.t) * 100 + "%",
                          background: barColor,
                        }}
                      />
                    </div>
                    <span>${g.d}/${g.t}</span>
                  </div>`;
                })}
              </div>`}
              ${days.length === 0
                ? html` <div className="empty">
                    <div className="empty-icon">📋</div>
                    <h3>
                      ${hasActiveFilters
                        ? "No notes match your filters"
                        : "No notes yet"}
                    </h3>
                    <p>
                      ${hasActiveFilters
                        ? "Try clearing filters or adjusting the search."
                        : "Create your first note or import an existing .xlsx workbook to get started."}
                    </p>
                    <div className="empty-actions">
                      ${hasActiveFilters
                        ? html`<button
                            className="btn"
                            onClick=${clearAllFilters}
                          >
                            Clear filters
                          </button>`
                        : html`<button
                              className="btn p"
                              onClick=${() => add(newDate())}
                            >
                              <${Ic} n="plus" />Create note today
                            </button>
                            <button
                              className="btn"
                              onClick=${() => dataFile.current.click()}
                            >
                              <${Ic} n="up" />Import data
                            </button>`}
                    </div>
                  </div>`
                : days.map((dt) => {
                    const list = visible.filter((n) => n.date === dt);
                    const isToday = dt === todayIso;
                    return html`<section
                      key=${dt}
                      className=${"day" +
                      (isToday ? " today-day" : "") +
                      (over === "d" + dt ? " over" : "")}
                      onDragOver=${(e) => {
                        e.preventDefault();
                        setOver("d" + dt);
                      }}
                      onDragLeave=${(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget))
                          setOver(null);
                      }}
                      onDrop=${(e) => {
                        e.preventDefault();
                        dropDay(dt);
                      }}
                    >
                      <div className="dh">
                        ${fmt(dt)}
                        ${isToday &&
                        html`<span className="today-badge">Today</span>`}
                        <small
                          >${list.filter((n) => n.done).length}/${list.length}
                          done</small
                        >
                        <button
                          className="ib"
                          title="Add to this day"
                          onClick=${() => add(dt)}
                        >
                          <${Ic} n="plus" />
                        </button>
                      </div>
                      <div
                        className=${"cards" +
                        (density === "compact" ? " compact" : "")}
                      >
                        ${list.map(card)}
                      </div>
                    </section>`;
                  })}
            `
          : page === "calendar-month"
            ? monthView()
            : page === "calendar-year"
              ? yearView()
              : html`<h1 className="crumb">Label settings</h1>
                  <p style=${{ color: "var(--mu)", marginTop: 0 }}>
                    Rename labels, choose a color, add new ones, or delete
                    (notes move to the label you pick).
                  </p>
                  <div className="wrap">
                    <table className="lt">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Preview</th>
                          <th>Name</th>
                          <th>Color</th>
                          <th>Notes → on delete</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        ${labels.map((l) => {
                          const cname = normColorName(l.color),
                            st = styleOfColor(cname);
                          const defaultTarget =
                            labels.find((x) => x.id === 4 && x.id !== l.id) ||
                            labels.find((x) => x.id !== l.id);
                          return html`<tr key=${l.id}>
                            <td style=${{ color: "var(--mu)", fontSize: 12 }}>
                              #${l.id}
                            </td>
                            <td>
                              <span
                                className="chip"
                                style=${{
                                  background: st.bg,
                                  color: st.fg,
                                  borderColor: st.border,
                                }}
                                >${l.name || "—"}</span
                              >
                            </td>
                            <td>
                              <input
                                type="text"
                                value=${l.name}
                                onChange=${(e) =>
                                  updLab(l.id, { name: e.target.value })}
                              />
                            </td>
                            <td>
                              <select
                                value=${cname}
                                onChange=${(e) =>
                                  updLab(l.id, { color: e.target.value })}
                              >
                                ${COLOR_NAMES.map(
                                  (cn) =>
                                    html`<option key=${cn} value=${cn}>
                                      ${cn}
                                    </option>`,
                                )}
                              </select>
                            </td>
                            <td>
                              <select
                                value=${re[l.id] || ""}
                                onChange=${(e) =>
                                  setRe({ ...re, [l.id]: e.target.value })}
                              >
                                <option value="">
                                  Default
                                  (${defaultTarget ? defaultTarget.name : "—"})
                                </option>
                                ${labels
                                  .filter((x) => x.id !== l.id)
                                  .map(
                                    (x) =>
                                      html`<option key=${x.id} value=${x.id}>
                                        ${x.name}
                                      </option>`,
                                  )}
                              </select>
                            </td>
                            <td>
                              <button
                                className="btn"
                                disabled=${labels.length < 2}
                                onClick=${() => delLabel(l.id)}
                              >
                                <${Ic} n="trash" />Delete
                              </button>
                            </td>
                          </tr>`;
                        })}
                      </tbody>
                    </table>
                  </div>
                  <p>
                    <button
                      className="btn p"
                      onClick=${() =>
                        setLabels((ls) => [
                          ...ls,
                          { id: uid(ls), name: "New label", color: "Green" },
                        ])}
                    >
                      <${Ic} n="plus" />Add label
                    </button>
                  </p>`}
      </div>
    </main>

    ${page === "board" &&
    html`<button
      className="fab"
      title="New note"
      onClick=${() => add(newDate())}
    >
      <${Ic} n="plus" s=${22} />
    </button>`}
    ${en &&
    html`<div className="ov" onClick=${() => setEdit(null)}>
      <div className="dr" onClick=${(e) => e.stopPropagation()}>
        <div className="dr-head">
          <b style=${{ flex: 1, fontSize: 16 }}
            >Edit note
            <span style=${{ color: "var(--mu)", fontWeight: 400, fontSize: 12 }}
              >#${en.id}</span
            ></b
          >
          <button className="btn sm p" onClick=${() => setEdit(null)}>
            Done
          </button>
          <button className="ib" onClick=${() => setEdit(null)}>
            <${Ic} n="x" />
          </button>
        </div>
        <div className="dr-body">
          <div>
            <label>Title</label
            ><input
              type="text"
              autofocus
              value=${en.title}
              onChange=${(e) => upd(en.id, { title: e.target.value })}
            />
          </div>
          <div className="content-editor">
            <label>Content</label
            ><textarea
              rows="12"
              value=${en.content}
              onChange=${(e) => upd(en.id, { content: e.target.value })}
            />
          </div>
          <div className="grid2">
            <div>
              <label>Date · ${fmt(en.date)}</label
              ><input
                type="date"
                value=${en.date}
                onChange=${(e) =>
                  e.target.value && upd(en.id, { date: e.target.value })}
              />
            </div>
            <div>
              <label>Label</label
              ><select
                value=${en.labelId}
                onChange=${(e) => setLab(en.id, Number(e.target.value))}
              >
                ${labels.map(
                  (l) =>
                    html`<option key=${l.id} value=${l.id}>${l.name}</option>`,
                )}
              </select>
            </div>
          </div>
          <label
            style=${{
              display: "flex",
              gap: 8,
              alignItems: "center",
              color: "var(--tx)",
              fontSize: 14,
            }}
          >
            <input
              type="checkbox"
              checked=${en.done}
              onChange=${(e) => upd(en.id, { done: e.target.checked })}
            />Completed
          </label>
        </div>
        <div className="dr-foot">
          <button className="btn" onClick=${() => duplicate(en.id)}>
            <${Ic} n="copy" />Duplicate
          </button>
          <button className="btn p" onClick=${() => setEdit(null)}>Done</button>
          <button className="btn" onClick=${() => del(en.id)}>
            <${Ic} n="trash" />Delete
          </button>
        </div>
      </div>
    </div>`}
    ${evModal &&
    html`<div className="ov" onClick=${() => setEvModal(null)}>
      <div className="dr" onClick=${(e) => e.stopPropagation()}>
        <div className="dr-head">
          <b style=${{ flex: 1, fontSize: 16 }}
            >${evModal.id
              ? "Edit calendar event #" + evModal.id
              : "New calendar event"}</b
          >
          <button className="ib" onClick=${() => setEvModal(null)}>
            <${Ic} n="x" />
          </button>
        </div>
        <div className="dr-body">
          <div>
            <label>Title</label
            ><input
              type="text"
              autofocus
              value=${evModal.title}
              onChange=${(e) =>
                setEvModal({ ...evModal, title: e.target.value })}
            />
          </div>
          <div className="grid2">
            <div>
              <label>Start date</label
              ><input
                type="date"
                value=${evModal.date}
                onChange=${(e) =>
                  setEvModal({ ...evModal, date: e.target.value })}
              />
            </div>
            <div>
              <label>Background color</label
              ><select
                value=${evModal.eventColorId}
                onChange=${(e) =>
                  setEvModal({
                    ...evModal,
                    eventColorId: Number(e.target.value),
                  })}
              >
                ${eventColors.map(
                  (c) =>
                    html`<option key=${c.id} value=${c.id}>${c.name}</option>`,
                )}
              </select>
            </div>
          </div>
          <div className="grid2">
            <div>
              <label>Repeat</label
              ><select
                value=${evModal.repeat}
                onChange=${(e) =>
                  setEvModal({ ...evModal, repeat: e.target.value })}
              >
                ${REPEAT_MODES.map(
                  (rm) =>
                    html`<option key=${rm} value=${rm}>
                      ${REPEAT_LABELS[rm]}
                    </option>`,
                )}
              </select>
            </div>
            <div>
              <label>Repeat until (optional)</label
              ><input
                type="date"
                disabled=${evModal.repeat === "none"}
                value=${evModal.repeatUntil}
                onChange=${(e) =>
                  setEvModal({ ...evModal, repeatUntil: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label>Preview</label>
            <div
              className="cal-item"
              style=${{
                background: styleOfEventColor(eventColors, evModal.eventColorId)
                  .bg,
                color: styleOfEventColor(eventColors, evModal.eventColorId).fg,
                cursor: "default",
              }}
            >
              ${evModal.title || "Event"}
            </div>
          </div>
        </div>
        <div className="dr-foot">
          <button className="btn p" onClick=${saveEvent}>Save event</button>
          ${evModal.id &&
          html`<button className="btn" onClick=${() => deleteEvent(evModal.id)}>
            <${Ic} n="trash" />Delete
          </button>`}
          <button className="btn" onClick=${() => setEvModal(null)}>
            Cancel
          </button>
        </div>
      </div>
    </div>`}
    ${dayModal &&
    (() => {
      const dayEvs = eventFor(dayModal),
        dayNotes = calFor(dayModal);
      const p = parts(dayModal);
      const isToday = dayModal === todayIso;
      return html`<div className="ov" onClick=${() => setDayModal(null)}>
        <div className="dr" onClick=${(e) => e.stopPropagation()}>
          <div className="dr-head">
            <b style=${{ flex: 1, fontSize: 16 }}>
              ${fmt(dayModal)}
              ${isToday &&
              html`<span
                className="today-badge"
                style=${{ marginLeft: 8, verticalAlign: "middle" }}
                >Today</span
              >`}
            </b>
            <button className="ib" onClick=${() => setDayModal(null)}>
              <${Ic} n="x" />
            </button>
          </div>
          <div className="dr-body">
            <div className="day-sec">
              <h4>Calendar events (${dayEvs.length})</h4>
              <button
                className="btn sm p"
                onClick=${() => {
                  const d = dayModal;
                  setDayModal(null);
                  openNewEvent(d);
                }}
              >
                <${Ic} n="plus" s=${13} />Add event
              </button>
            </div>
            ${dayEvs.length === 0 &&
            html`<div style=${{ color: "var(--mu)", fontSize: 13 }}>
              No calendar events on this day.
            </div>`}
            ${dayEvs.map((ev, idx) => {
              const st = styleOfEventColor(eventColors, ev.eventColorId);
              return html`<div
                key=${"de" + idx}
                className="day-row"
                style=${{
                  background: st.bg,
                  color: st.fg,
                  borderColor: st.border,
                }}
                onClick=${() => {
                  setDayModal(null);
                  openEditEvent(ev);
                }}
              >
                <div style=${{ flex: 1, fontWeight: 600 }}>
                  ${ev.title || "Event"}
                </div>
                <span className="meta"
                  >${REPEAT_LABELS[ev.repeat || "none"]}</span
                >
              </div>`;
            })}
            <div className="day-sec" style=${{ marginTop: 10 }}>
              <h4>Notes (${dayNotes.length})</h4>
              <button
                className="btn sm"
                onClick=${() => {
                  const d = dayModal;
                  setDayModal(null);
                  add(d);
                }}
              >
                <${Ic} n="plus" s=${13} />Add note
              </button>
            </div>
            ${dayNotes.length === 0 &&
            html`<div style=${{ color: "var(--mu)", fontSize: 13 }}>
              No notes on this day.
            </div>`}
            ${dayNotes.map((n) => {
              const l = L(n.labelId),
                st = styleOfColor(l.color);
              return html`<div
                key=${n.id}
                className="day-row"
                style=${{
                  background: st.bg,
                  color: st.fg,
                  borderColor: st.border,
                }}
                onClick=${() => {
                  setDayModal(null);
                  setEdit(n.id);
                }}
              >
                <div
                  style=${{
                    flex: 1,
                    fontWeight: 600,
                    textDecoration: n.done ? "line-through" : "none",
                  }}
                >
                  ${n.title || "Untitled"}
                </div>
                <span className="meta"
                  >${l.name}${n.done ? " · Done" : ""}</span
                >
              </div>`;
            })}
          </div>
          <div className="dr-foot">
            <button
              className="btn"
              onClick=${() => {
                setSel({ y: p.y, m: p.m, d: p.d });
                setDayModal(null);
                setPage("board");
              }}
            >
              Open day in Dashboard
            </button>
            <button
              className="btn p"
              style=${{ marginLeft: "auto" }}
              onClick=${() => setDayModal(null)}
            >
              Close
            </button>
          </div>
        </div>
      </div>`;
    })()}
    ${toast &&
    html`<div className="toast">
      ${toast.msg}
      ${toast.undo &&
      hist.length > 0 &&
      html`<button onClick=${undo}>Undo</button>`}
    </div>`}
  </div>`;
}

ReactDOM.createRoot(document.getElementById("root")).render(html`<${App} />`);
