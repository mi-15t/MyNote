/* =============================================================================
 * ui/Board.view.js  —  the "Dashboard" page
 *   onboarding banner, clickable stat cards, per-group progress bars,
 *   day sections and draggable note cards.
 * Presentational: AppContainer owns the state and passes handlers as props.
 * ========================================================================== */

/** A single draggable note card. `drag` is a ref: { kind:"note", id }. */
function NoteCard({
  n,
  labels,
  L,
  over,
  setOver,
  drag,
  upd,
  setLab,
  setEdit,
  duplicate,
  del,
  dropCard,
}) {
  const l = L(n.labelId),
    st = styleOfColor(l.color);
  return html`<div
    className=${"card" + (n.done ? " done" : "") + (over === n.id ? " over" : "")}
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
        title=${t("toggleDone")}
        onClick=${(e) => {
          e.stopPropagation();
          upd(n.id, { done: !n.done });
        }}
      >
        ${n.done && html`<${Ic} n="check" s=${12} />`}
      </button>
      <div className="t" style=${{ flex: 1 }}>${n.title || t("untitled")}</div>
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
        title=${t("duplicate")}
        onClick=${() => duplicate(n.id)}
      >
        <${Ic} n="copy" s=${15} />
      </button>
      <button className="ib" title=${t("edit")} onClick=${() => setEdit(n.id)}>
        <${Ic} n="edit" s=${15} />
      </button>
      <button className="ib" title=${t("delete")} onClick=${() => del(n.id)}>
        <${Ic} n="trash" s=${15} />
      </button>
    </div>
  </div>`;
}

/**
 * props:
 *  data     : notes, labels, L(labelId)
 *  filters  : sel, setSel, fl, fs, q, hasActiveFilters, clearAllFilters, clickStat(type)
 *  ui       : density, todayIso, over, setOver, drag(ref), showOnboard, dismissOnboard()
 *  actions  : newDate(), add(date), upd(id,patch), setLab(id,labelId), setEdit(id),
 *             duplicate(id), del(id), dropCard(id), dropDay(date), dataFile(ref)
 */
function BoardView({
  notes,
  labels,
  L,
  sel,
  setSel,
  fl,
  fs,
  q,
  hasActiveFilters,
  clearAllFilters,
  clickStat,
  density,
  todayIso,
  over,
  setOver,
  drag,
  showOnboard,
  dismissOnboard,
  newDate,
  add,
  upd,
  setLab,
  setEdit,
  duplicate,
  del,
  dropCard,
  dropDay,
  dataFile,
}) {
  // ---- derived data -------------------------------------------------------
  const visible = filterNotes(notes, { sel, fl, fs, q });
  const days = [...new Set(visible.map((n) => n.date))].sort();

  const sc = notes.filter((n) => inScope(n, sel)); // notes in the timeline scope
  const dn = sc.filter((n) => n.done).length;

  // Breakdown rows: group by year -> month -> day -> label as the scope narrows.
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
    ? t("allNotes")
    : sel.d
      ? fmt(sel.y + "-" + pad(sel.m) + "-" + pad(sel.d))
      : sel.m
        ? MONTHS[sel.m - 1] + " " + sel.y
        : String(sel.y);

  // ---- render -------------------------------------------------------------
  return html`
    ${showOnboard &&
    html`<div className="onboard">
      <div>
        <b>MyNote v1</b>
        <div style=${{ fontSize: 13, color: "var(--mu)" }}>
          ${t("onb1")}
          <kbd
            style=${{
              background: "var(--bd)",
              padding: "1px 5px",
              borderRadius: 4,
            }}
            >/</kbd
          >
          ${t("onb2")}
        </div>
      </div>
      <button className="btn sm" onClick=${dismissOnboard}>
        ${t("gotIt")}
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
        >· ${t("results", visible.length)}</span
      >`}
    </h1>

    <div className="stats">
      <div
        className=${"stat" + (fs === "all" && !fl ? " active" : "")}
        onClick=${() => clickStat("all")}
        title=${t("showAll")}
      >
        <b>${sc.length}</b><span>📝 ${t("totalNotes")}</span>
      </div>
      <div
        className=${"stat" + (fs === "done" ? " active" : "")}
        onClick=${() => clickStat("done")}
        title=${t("filterDone")}
      >
        <b>${dn}</b><span>✅ ${t("completed")}</span>
      </div>
      <div
        className=${"stat" + (fs === "open" ? " active" : "")}
        onClick=${() => clickStat("open")}
        title=${t("filterOpen")}
      >
        <b>${sc.length - dn}</b><span>⏳ ${t("open")}</span>
      </div>
      <div className="stat" style=${{ cursor: "default" }}>
        <b>${sc.length ? Math.round((dn / sc.length) * 100) : 0}%</b
        ><span>📈 ${t("progress")}</span>
      </div>
    </div>

    ${bd.length > 0 &&
    html`<div className="bd">
      ${bd.map(([k, g]) => {
        const barColor = sel.d ? styleOfColor(L(k).color).border : undefined;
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
          <h3>${hasActiveFilters ? t("noMatch") : t("noNotes")}</h3>
          <p>${hasActiveFilters ? t("tryClear") : t("createFirst")}</p>
          <div className="empty-actions">
            ${hasActiveFilters
              ? html`<button className="btn" onClick=${clearAllFilters}>
                  ${t("clearFilters")}
                </button>`
              : html`<button className="btn p" onClick=${() => add(newDate())}>
                    <${Ic} n="plus" />${t("createToday")}
                  </button>
                  <button
                    className="btn"
                    onClick=${() => dataFile.current.click()}
                  >
                    <${Ic} n="up" />${t("importData")}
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
              if (!e.currentTarget.contains(e.relatedTarget)) setOver(null);
            }}
            onDrop=${(e) => {
              e.preventDefault();
              dropDay(dt);
            }}
          >
            <div className="dh">
              ${fmt(dt)}
              ${isToday &&
              html`<span className="today-badge">${t("today")}</span>`}
              <small
                >✅
                ${list.filter((n) => n.done)
                  .length}/${list.length}<span className="lbl">
                  ${t("done")}</span
                ></small
              >
              <button
                className="ib"
                title=${t("addToDay")}
                onClick=${() => add(dt)}
              >
                <${Ic} n="plus" />
              </button>
            </div>
            <div
              className=${"cards" + (density === "compact" ? " compact" : "")}
            >
              ${list.map(
                (n) =>
                  html`<${NoteCard}
                    key=${n.id}
                    n=${n}
                    labels=${labels}
                    L=${L}
                    over=${over}
                    setOver=${setOver}
                    drag=${drag}
                    upd=${upd}
                    setLab=${setLab}
                    setEdit=${setEdit}
                    duplicate=${duplicate}
                    del=${del}
                    dropCard=${dropCard}
                  />`,
              )}
            </div>
          </section>`;
        })}
  `;
}
