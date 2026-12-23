/* =============================================================================
 * ui/App.container.js  —  the ONLY stateful component
 * Load order: after every service and view (see index.html).
 *
 * Responsibilities
 *   1. React state (notes, labels, calendar, eventColors, UI prefs …)
 *   2. Persistence effects (localStorage) — keys are listed in core/config.js
 *   3. Undo: snap() pushes a snapshot (max 10); undo() restores the last one
 *   4. Handlers that combine services + state (add / move / delete / import…)
 *   5. Wiring: passes data + handlers to the presentational views
 *
 * Business rules live in modules/*.service.js (pure functions); markup lives in
 * ui/*.view.js. Keep this file as glue only.
 * ========================================================================== */
function AppContainer() {
  /* ---------------------------------------------------------------- state */
  const init = useMemo(load, []);
  const ui = useMemo(() => lsGet(UIK, {}), []);

  // data
  const [notes, setNotes] = useState(init.notes);
  const [labels, setLabels] = useState(init.labels);
  const [eventColors, setEventColors] = useState(loadEventColors);
  const [calendar, setCalendar] = useState(() => loadCalendar(eventColors));
  const [hist, setHist] = useState(loadHistory);

  // timeline selection / filters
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

  // navigation / layout
  const [page, setPage] = useState(() =>
    ui.page === "calendar"
      ? "calendar-year"
      : PAGES.includes(ui.page)
        ? ui.page
        : "board",
  );
  const [navHidden, setNavHidden] = useState(!!ui.navHidden);
  const [drawer, setDrawer] = useState(false);
  const [tlCollapsed, setTlCollapsed] = useState(() => !!ui.tlCollapsed);
  const [density, setDensity] = useState(() =>
    ui.density === "compact" ? "compact" : "comfortable",
  );

  // overlays
  const [edit, setEdit] = useState(() =>
    ui.edit && init.notes.some((n) => n.id === toIntId(ui.edit, null))
      ? toIntId(ui.edit, null)
      : null,
  );
  const [evModal, setEvModal] = useState(null);
  const [dayModal, setDayModal] = useState(null);
  const [toast, setToast] = useState(null);
  const { dlg, setDlg, ask } = useConfirm();

  // calendar position
  const [calYear, setCalYear] = useState(() =>
    Number.isInteger(ui.calYear) ? ui.calYear : new Date().getFullYear(),
  );
  const [calMonth, setCalMonth] = useState(() =>
    Number.isInteger(ui.calMonth) && ui.calMonth >= 0 && ui.calMonth <= 11
      ? ui.calMonth
      : new Date().getMonth(),
  );
  const [todayIso, setTodayIso] = useState(() => iso(new Date()));

  // misc
  const [over, setOver] = useState(null); // current drag-over target id
  const [re, setRe] = useState(() => ui.re || {}); // label delete reassignment map
  const [showOnboard, setShowOnboard] = useState(() => !lsGet(ONBOARDK, false));
  const [lang, setLangSt] = useState(LANG);
  const [theme, setTheme] = useState(() => {
    const saved = lsGet(THEMEK, null);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  });

  const drag = useRef(null); // { kind: "note" | "event", id }
  const dataFile = useRef(null); // hidden <input type="file"> for import
  const bodyRef = useRef(null);
  const scrollT = useRef(null);

  /* -------------------------------------------------------------- effects */
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    // icon-only buttons keep an accessible name / long-press tooltip
    document.querySelectorAll("button:not([title])").forEach((b) => {
      const l = b.querySelector(".lbl");
      if (l) b.setAttribute("title", l.textContent.trim());
    });
  });
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    lsSet(THEMEK, theme);
  }, [theme]);

  // keep "today" correct when the app stays open past midnight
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

  // persistence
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

  // restore + remember scroll position
  useEffect(() => {
    const v = Number(lsGet(SCROLLK, 0));
    if (v > 0)
      setTimeout(() => {
        if (bodyRef.current) bodyRef.current.scrollTop = v;
      }, 60);
  }, []);
  const onScroll = (e) => {
    const top = e.currentTarget.scrollTop;
    clearTimeout(scrollT.current);
    scrollT.current = setTimeout(() => lsSet(SCROLLK, top), 200);
  };

  // toast auto-dismiss
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  /* --------------------------------------------------------- tiny helpers */
  const L = (id) => labelOf(labels, id);
  const flash = (msg, undo) => setToast({ msg, undo });
  const toggleTheme = () => setTheme((cur) => (cur === "dark" ? "light" : "dark"));
  const toggleLang = () => {
    const l = LANG === "vi" ? "en" : "vi";
    setLang(l);
    setLangSt(l);
  };

  /* ----------------------------------------------------------------- undo */
  // Snapshot BEFORE a destructive change; keeps the last 10 snapshots.
  const snap = () =>
    setHist((h) => [...h.slice(-9), { notes, labels, calendar, eventColors }]);
  const undo = () => {
    const h = hist[hist.length - 1];
    if (!h) return;
    setNotes(h.notes);
    setLabels(h.labels);
    if (h.calendar) setCalendar(h.calendar);
    if (h.eventColors) setEventColors(h.eventColors);
    setHist(hist.slice(0, -1));
    flash(t("undone"));
  };

  /* ---------------------------------------------------------------- notes */
  const move = (id, before, date) =>
    setNotes((ns) => moveNote(ns, id, before, date));
  const upd = (id, p) => {
    const { date, ...rest } = p;
    setNotes((ns) => ns.map((n) => (n.id === id ? { ...n, ...rest } : n)));
    if (date) move(id, null, date);
  };
  const add = (date) => {
    const note = {
      ...createNote(date, "", "", fl || labels[0].id, false, notes),
      order: 1e6,
    };
    setNotes((ns) => normalize([...ns, note]));
    setEdit(note.id);
  };
  const del = (id) => {
    const n = notes.find((x) => x.id === id);
    if (!n) return;
    ask(t("confirmDelNote"), () => {
      snap();
      setNotes((ns) => reindex(ns.filter((x) => x.id !== id)));
      setEdit(null);
      flash(t("noteDeleted"), true);
    });
  };
  const duplicate = (id) => {
    const source = notes.find((n) => n.id === id);
    if (!source) return;
    const copy = duplicateNote(source, notes, t("untitled"), t("copySfx"));
    snap();
    setNotes((ns) => normalize([...ns, copy]));
    setEdit(copy.id);
    flash(t("noteDup"), true);
  };
  const setLab = (id, labelId) =>
    upd(id, { labelId: toIntId(labelId, labels[0].id) });

  /* -------------------------------------------------------- drag and drop */
  const moveEventToDate = (eventId, dateStr) => {
    const base = calendar.find((x) => x.id === eventId);
    if (!base || !dateStr) return;
    if (base.repeat && base.repeat !== "none") {
      flash(t("repMove"));
      return;
    }
    if (base.date === dateStr) return;
    snap();
    setCalendar((cs) =>
      cs.map((x) => (x.id === eventId ? { ...x, date: dateStr } : x)),
    );
    flash(t("evMoved", fmt(dateStr)), true);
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
      flash(t("noteMoved", L(lid).name));
    }
    setOver(null);
  };

  /* -------------------------------------------------------------- filters */
  const newDate = () =>
    sel.d ? sel.y + "-" + pad(sel.m) + "-" + pad(sel.d) : addDays(0);
  const hasActiveFilters = Boolean(q.trim() || fl || fs !== "all");
  const clearAllFilters = () => {
    setQ("");
    setFl(null);
    setFs("all");
  };
  const clickStat = (type) => {
    if (type === "all") setFs("all");
    else if (type === "done") setFs(fs === "done" ? "all" : "done");
    else if (type === "open") setFs(fs === "open" ? "all" : "open");
  };

  /* ------------------------------------------------------------- calendar */
  const rangeStart = calYear + "-01-01";
  const rangeEnd = calYear + "-12-31";
  const expandedEvents = useMemo(
    () => expandEvents(calendar, rangeStart, rangeEnd),
    [calendar, rangeStart, rangeEnd],
  );
  // calendar pages ignore the timeline scope, but honour label/status/search
  const calVisible = filterNotes(notes, { fl, fs, q });
  const calFor = (dt) => calVisible.filter((n) => n.date === dt);
  const eventFor = (dt) =>
    expandedEvents.filter(
      (e) =>
        e.occurrenceDate === dt &&
        (!q || (e.title || "").toLowerCase().includes(q.toLowerCase())),
    );
  const yearOptions = useMemo(
    () => buildYearOptions(notes, calendar, calYear),
    [notes, calendar, calYear],
  );
  const goToday = () => {
    const now = new Date();
    setCalYear(now.getFullYear());
    setCalMonth(now.getMonth());
  };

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
      eventColorId: toIntId(base.eventColorId, defaultEventColorId(eventColors)),
    });
  };
  const saveEvent = () => {
    if (!evModal || !evModal.date) return;
    snap();
    const payload = normalizeEventPayload(
      evModal,
      calendar,
      eventColors,
      t("event"),
    );
    setCalendar((cs) =>
      evModal.id
        ? cs.map((x) => (x.id === evModal.id ? payload : x))
        : [...cs, payload],
    );
    setEvModal(null);
    flash(evModal.id ? t("evUpdated") : t("evAdded"), true);
  };
  const deleteEvent = (id) => {
    if (!id) return;
    snap();
    setCalendar((cs) => cs.filter((x) => x.id !== id));
    setEvModal(null);
    flash(t("evDeleted"), true);
  };

  /* ---------------------------------------------------------- import/export */
  const exportData = async () => {
    try {
      await exportWorkbook({ notes, labels, eventColors, calendar });
      flash(
        t(
          "exported",
          notes.length,
          labels.length,
          eventColors.length,
          calendar.length,
        ),
      );
    } catch (e) {
      console.error(e);
      flash(t("exportFailed") + (e.message || t("tryAgain")));
    }
  };
  const importData = async (f) => {
    try {
      const imp = await importWorkbook(f, { labels, eventColors });
      const { notes: ns, labels: ls, eventColors: ecs, calendar: cal } = imp;
      const wsEC = imp.hasEventColors;
      const msg =
        t("replaceAsk") +
        "\n" +
        (ns ? t("impNotes", ns.length, ls.length) : t("notesSame")) +
        "\n" +
        (wsEC ? t("impColors", ecs.length) : t("colorsSame")) +
        "\n" +
        (cal ? t("impCal", cal.length) : t("calSame"));
      ask(msg, () => {
        snap();
        if (ns) {
          setLabels(ls);
          setNotes(normalize(ns));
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
          t("imported") +
            (ns ? t("nNotes", ns.length) : "") +
            (wsEC ? t("nColors", ecs.length) : "") +
            (cal ? t("nEvents", cal.length) : ""),
          true,
        );
      });
    } catch (e) {
      console.error(e);
      flash(t("importFailed") + (e.message || t("badBook")));
    }
  };

  /* --------------------------------------------------------------- labels */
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
        ? t("delLabelUsed", L(id).name, affected, L(to).name)
        : t("delLabelUnused", L(id).name);
    ask(msg, () => {
      snap();
      setNotes((ns) =>
        ns.map((n) => (n.labelId === id ? { ...n, labelId: to } : n)),
      );
      setLabels((ls) => ls.filter((l) => l.id !== id));
      if (fl === id) setFl(null);
      flash(t("labelDeleted", affected, L(to).name), true);
    });
  };
  const updLab = (id, p) =>
    setLabels((ls) => ls.map((l) => (l.id === id ? { ...l, ...p } : l)));
  const addLabel = () =>
    setLabels((ls) => [
      ...ls,
      { id: uid(ls), name: t("newLabel"), color: "Green" },
    ]);

  /* ----------------------------------------------------------------- view */
  const en = notes.find((n) => n.id === edit); // note open in the edit drawer

  return html`<div
    className=${"app" +
    (navHidden ? " nav-hidden" : "") +
    (drawer ? " drawer-open" : "")}
  >
    <div className="side-ov" onClick=${() => setDrawer(false)} />
    <${Sidebar}
      page=${page}
      setPage=${setPage}
      notes=${notes}
      labels=${labels}
      sel=${sel}
      setSel=${setSel}
      open=${open}
      setOpen=${setOpen}
      tlCollapsed=${tlCollapsed}
      setTlCollapsed=${setTlCollapsed}
      fl=${fl}
      setFl=${setFl}
      over=${over}
      setOver=${setOver}
      dropDay=${dropDay}
      dropLab=${dropLab}
      closeDrawer=${() => setDrawer(false)}
    />

    <main className="main">
      <${Topbar}
        navHidden=${navHidden}
        setNavHidden=${setNavHidden}
        q=${q}
        setQ=${setQ}
        fs=${fs}
        setFs=${setFs}
        density=${density}
        setDensity=${setDensity}
        theme=${theme}
        toggleTheme=${toggleTheme}
        lang=${lang}
        toggleLang=${toggleLang}
        hist=${hist}
        undo=${undo}
        dataFile=${dataFile}
        onImportFile=${importData}
        exportData=${exportData}
        onNewNote=${() => add(newDate())}
      />

      ${hasActiveFilters &&
      html`<${FilterBar}
        q=${q}
        setQ=${setQ}
        fl=${fl}
        setFl=${setFl}
        fs=${fs}
        setFs=${setFs}
        L=${L}
        clearAllFilters=${clearAllFilters}
      />`}

      <div className="body" ref=${bodyRef} onScroll=${onScroll}>
        ${page === "board"
          ? html`<${BoardView}
              notes=${notes}
              labels=${labels}
              L=${L}
              sel=${sel}
              setSel=${setSel}
              fl=${fl}
              fs=${fs}
              q=${q}
              hasActiveFilters=${hasActiveFilters}
              clearAllFilters=${clearAllFilters}
              clickStat=${clickStat}
              density=${density}
              todayIso=${todayIso}
              over=${over}
              setOver=${setOver}
              drag=${drag}
              showOnboard=${showOnboard}
              dismissOnboard=${() => {
                setShowOnboard(false);
                lsSet(ONBOARDK, true);
              }}
              newDate=${newDate}
              add=${add}
              upd=${upd}
              setLab=${setLab}
              setEdit=${setEdit}
              duplicate=${duplicate}
              del=${del}
              dropCard=${dropCard}
              dropDay=${dropDay}
              dataFile=${dataFile}
            />`
          : page === "calendar-month"
            ? html`<${MonthView}
                calYear=${calYear}
                setCalYear=${setCalYear}
                calMonth=${calMonth}
                setCalMonth=${setCalMonth}
                yearOptions=${yearOptions}
                goToday=${goToday}
                todayIso=${todayIso}
                over=${over}
                setOver=${setOver}
                drag=${drag}
                eventColors=${eventColors}
                L=${L}
                eventFor=${eventFor}
                calFor=${calFor}
                openNewEvent=${openNewEvent}
                openEditEvent=${openEditEvent}
                add=${add}
                setEdit=${setEdit}
                setDayModal=${setDayModal}
                dropDay=${dropDay}
              />`
            : page === "calendar-year"
              ? html`<${YearView}
                  calYear=${calYear}
                  setCalYear=${setCalYear}
                  setCalMonth=${setCalMonth}
                  setPage=${setPage}
                  yearOptions=${yearOptions}
                  todayIso=${todayIso}
                  eventColors=${eventColors}
                  expandedEvents=${expandedEvents}
                  eventFor=${eventFor}
                  calFor=${calFor}
                  openNewEvent=${openNewEvent}
                  setDayModal=${setDayModal}
                />`
              : html`<${LabelsView}
                  labels=${labels}
                  re=${re}
                  setRe=${setRe}
                  updLab=${updLab}
                  delLabel=${delLabel}
                  addLabel=${addLabel}
                />`}
      </div>
    </main>

    <nav className="tabbar">
      ${[
        ["board", "board", "tabBoard"],
        ["calendar-month", "cal", "tabMonth"],
        ["calendar-year", "cal", "tabYear"],
        ["labels", "tag", "tabLabels"],
      ].map(
        ([p, ic, k]) =>
          html`<button
            key=${p}
            className=${page === p ? "on" : ""}
            onClick=${() => setPage(p)}
          >
            <${Ic} n=${ic} s=${22} /><span>${t(k)}</span>
          </button>`,
      )}
      <button onClick=${() => setDrawer(true)}>
        <${Ic} n="menu" s=${22} /><span>${t("tabMenu")}</span>
      </button>
    </nav>

    ${page === "board" &&
    html`<button
      className="fab"
      title=${t("newNote")}
      onClick=${() => add(newDate())}
    >
      <${Ic} n="plus" s=${22} />
    </button>`}
    ${en &&
    html`<${EditNoteDrawer}
      en=${en}
      labels=${labels}
      upd=${upd}
      setLab=${setLab}
      setEdit=${setEdit}
      duplicate=${duplicate}
      del=${del}
    />`}
    ${evModal &&
    html`<${EventModal}
      evModal=${evModal}
      setEvModal=${setEvModal}
      eventColors=${eventColors}
      saveEvent=${saveEvent}
      deleteEvent=${deleteEvent}
    />`}
    ${dayModal &&
    html`<${DayModal}
      dayModal=${dayModal}
      setDayModal=${setDayModal}
      todayIso=${todayIso}
      L=${L}
      eventColors=${eventColors}
      eventFor=${eventFor}
      calFor=${calFor}
      openNewEvent=${openNewEvent}
      openEditEvent=${openEditEvent}
      add=${add}
      setEdit=${setEdit}
      setSel=${setSel}
      setPage=${setPage}
    />`}
    ${dlg && html`<${ConfirmDialog} dlg=${dlg} setDlg=${setDlg} />`}
    ${toast && html`<${Toast} toast=${toast} hist=${hist} undo=${undo} />`}
  </div>`;
}
