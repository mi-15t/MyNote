/* =============================================================================
 * ui/Sidebar.view.js  —  left navigation
 *   - page links (Dashboard / Calendar month / Calendar year / Labels)
 *   - collapsible Timeline tree (year > month > day) that is also a drop target
 *   - Labels list: click = filter, drop a note card on it = assign that label
 * Presentational: all state and handlers come from AppContainer via props.
 * ========================================================================== */

/** One row of the timeline tree. `date` (days only) makes the row a drop target. */
function TimelineNode({
  lvl,
  text,
  count,
  active,
  open: o,
  onOpen,
  onSel,
  date,
  over,
  setOver,
  dropDay,
}) {
  return html`<button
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
}

/**
 * props: page, setPage, notes, labels, sel, setSel, open, setOpen,
 *        tlCollapsed, setTlCollapsed, fl, setFl, over, setOver,
 *        dropDay(date), dropLab(labelId), closeDrawer()
 */
function Sidebar({
  page,
  setPage,
  notes,
  labels,
  sel,
  setSel,
  open,
  setOpen,
  tlCollapsed,
  setTlCollapsed,
  fl,
  setFl,
  over,
  setOver,
  dropDay,
  dropLab,
  closeDrawer,
}) {
  const years = [...new Set(notes.map((n) => parts(n.date).y))].sort();
  const cnt = (f) => notes.filter((n) => inScope(n, f)).length;
  // shared props for every timeline row
  const dnd = { over, setOver, dropDay };

  return html`<aside
    className="side"
    onClick=${(e) => {
      if (e.target.closest("button.nav")) closeDrawer();
    }}
  >
    <div className="brand">
      <div className="logo"><${Ic} n="board" s=${17} /></div>
      MyNote
      <span className="ver">v1</span>
    </div>

    <button
      className=${"nav" + (page === "board" ? " on" : "")}
      onClick=${() => setPage("board")}
    >
      <${Ic} n="board" />${t("dashboard")}<span className="c"
        >${notes.length}</span
      >
    </button>
    <button
      className=${"nav" + (page === "calendar-month" ? " on" : "")}
      onClick=${() => setPage("calendar-month")}
    >
      <${Ic} n="cal" />${t("calMonth")}
    </button>
    <button
      className=${"nav" + (page === "calendar-year" ? " on" : "")}
      onClick=${() => setPage("calendar-year")}
    >
      <${Ic} n="cal" />${t("calYear")}
    </button>
    <button
      className=${"nav" + (page === "labels" ? " on" : "")}
      onClick=${() => setPage("labels")}
    >
      <${Ic} n="tag" />${t("labelSettings")}<span className="c"
        >${labels.length}</span
      >
    </button>

    <div className="sec">
      ${t("timeline")}
      <span
        className="toggle"
        title=${tlCollapsed ? t("expandTl") : t("collapseTl")}
        onClick=${() => setTlCollapsed((v) => !v)}
      >
        <${Ic} n=${tlCollapsed ? "right" : "down"} s=${14} />
      </span>
    </div>
    ${!tlCollapsed &&
    html`<div className="timeline-wrap">
      <${TimelineNode}
        ...${dnd}
        lvl=${0}
        text=${t("allDates")}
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
            <${TimelineNode}
              ...${dnd}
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
                      <${TimelineNode}
                        ...${dnd}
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
                            return html`<${TimelineNode}
                              ...${dnd}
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

    <div className="sec">${t("labelsDrop")}</div>
    ${labels.map((l) => {
      const st = styleOfColor(l.color),
        isOver = over === "l" + l.id;
      return html`<button
        key=${l.id}
        className=${"nav" + (fl === l.id ? " on" : "") + (isOver ? " drop" : "")}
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
              >${t("assign")}</span
            >`
          : html`<span className="c"
              >${notes.filter((n) => n.labelId === l.id).length}</span
            >`}
      </button>`;
    })}
  </aside>`;
}
