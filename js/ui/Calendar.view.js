/* =============================================================================
 * ui/Calendar.view.js  —  Calendar pages
 *   MonthView : full month grid, notes + events per day, drag to reschedule
 *   YearView  : 12 mini months, click a day for details, click a month name
 *               to jump to MonthView
 * Presentational: data/handlers come from AppContainer via props.
 * ========================================================================== */

/**
 * props: calYear, setCalYear, calMonth, setCalMonth, yearOptions, goToday(),
 *        todayIso, over, setOver, drag(ref), eventColors, L(labelId),
 *        eventFor(date), calFor(date)   // events / notes visible on a day
 *        openNewEvent(date), openEditEvent(ev), add(date) (creates a note),
 *        setEdit(noteId), setDayModal(date), dropDay(date)
 */
function MonthView({
  calYear,
  setCalYear,
  calMonth,
  setCalMonth,
  yearOptions,
  goToday,
  todayIso,
  over,
  setOver,
  drag,
  eventColors,
  L,
  eventFor,
  calFor,
  openNewEvent,
  openEditEvent,
  add,
  setEdit,
  setDayModal,
  dropDay,
}) {
  const { cells } = buildMonthGrid(calYear, calMonth);
  return html`<div className="cal-head">
      <div className="cal-title">${MONTHS[calMonth]} ${calYear}</div>
      <div className="cal-selects">
        <select
          value=${calMonth}
          onChange=${(e) => setCalMonth(Number(e.target.value))}
          title=${t("selMonth")}
        >
          ${MONTHS.map(
            (m, i) => html`<option key=${i} value=${i}>${m}</option>`,
          )}
        </select>
        <select
          value=${calYear}
          onChange=${(e) => setCalYear(Number(e.target.value))}
          title=${t("selYear")}
        >
          ${yearOptions.map(
            (y) => html`<option key=${y} value=${y}>${y}</option>`,
          )}
        </select>
        <button className="btn" onClick=${goToday}>${t("today")}</button>
        <button
          className="btn p"
          onClick=${() =>
            openNewEvent(calYear + "-" + pad(calMonth + 1) + "-01")}
        >
          <${Ic} n="plus" s=${14} /><span className="lbl"
            >${t("addEvent")}</span
          >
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
          onClick=${(e) => {
            if (isMobile() && !e.target.closest("button")) setDayModal(dt);
          }}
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
              title=${t("openDay")}
              onClick=${() => setDayModal(dt)}
              >${d.getDate()}</span
            >
            <span style=${{ display: "inline-flex", gap: 2 }}>
              <button
                className="cal-add"
                title=${t("addEvent")}
                onClick=${() => openNewEvent(dt)}
              >
                <span className="ico">📅</span
                ><span className="lbl">${t("event")}</span>
              </button>
              <button
                className="cal-add"
                title=${t("addNote")}
                onClick=${() => add(dt)}
              >
                <span className="ico">📝</span
                ><span className="lbl">${t("note")}</span>
              </button>
            </span>
          </div>
          ${shown.map((it, i) => {
            if (it.k === "e") {
              const st = styleOfEventColor(eventColors, it.e.eventColorId);
              const isNonRepeat = !it.e.repeat || it.e.repeat === "none";
              const repTag = !isNonRepeat ? " 🔁" : "";
              return html`<button
                key=${"e" + i + "-" + dt}
                className="cal-item"
                draggable=${isNonRepeat ? "true" : "false"}
                title=${(it.e.title || t("event")) +
                repTag +
                (isNonRepeat ? t("dragMove") : "")}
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
                ${(it.e.title || t("event")) + repTag}
              </button>`;
            }
            const l = L(it.n.labelId),
              st = styleOfColor(l.color);
            return html`<button
              key=${it.n.id}
              className=${"cal-item" + (it.n.done ? " done" : "")}
              draggable="true"
              title=${(it.n.title || t("untitled")) + t("dragMove")}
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
              ${it.n.title || t("untitled")}
            </button>`;
          })}
          <div className="cal-dots">
            ${items
              .slice(0, 4)
              .map(
                (it, i) =>
                  html`<i
                    key=${i}
                    style=${{
                      background:
                        it.k === "e"
                          ? styleOfEventColor(eventColors, it.e.eventColorId)
                              .border
                          : styleOfColor(L(it.n.labelId).color).border,
                    }}
                  />`,
              )}
            ${items.length > 4 && html`<b>+</b>`}
          </div>
          ${more > 0 &&
          html`<button className="cal-more" onClick=${() => setDayModal(dt)}>
            ${t("more", more)}
          </button>`}
        </div>`;
      })}
    </div>`;
}

/**
 * props: calYear, setCalYear, setCalMonth, setPage, yearOptions, todayIso,
 *        eventColors, expandedEvents, eventFor(date), calFor(date),
 *        openNewEvent(date), setDayModal(date)
 */
function YearView({
  calYear,
  setCalYear,
  setCalMonth,
  setPage,
  yearOptions,
  todayIso,
  eventColors,
  expandedEvents,
  eventFor,
  calFor,
  openNewEvent,
  setDayModal,
}) {
  const yearMonths = buildYearGrid(calYear);
  return html`<div className="year-tools">
      <div className="year-label">${t("calYearTitle", calYear)}</div>
      <div className="cal-selects">
        <select
          value=${calYear}
          onChange=${(e) => setCalYear(Number(e.target.value))}
          title=${t("selYear")}
        >
          ${yearOptions.map(
            (y) => html`<option key=${y} value=${y}>${y}</option>`,
          )}
        </select>
        <button
          className="btn"
          onClick=${() => setCalYear(new Date().getFullYear())}
        >
          ${t("thisYear")}
        </button>
        <button
          className="btn p"
          onClick=${() => openNewEvent(calYear + "-01-01")}
        >
          <${Ic} n="plus" s=${14} /><span className="lbl"
            >${t("addEvent")}</span
          >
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
            title=${t("openMonth")}
            onClick=${() => {
              setCalMonth(m.month);
              setPage("calendar-month");
            }}
          >
            ${MONTHS[m.month]}
          </h3>
          <div className="month-mini">
            ${WEEKDAYS.map(
              (w) =>
                html`<div class="wd" key=${w}>
                  ${LANG === "vi" ? w.replace("T", "") : w[0]}
                </div>`,
            )}
            ${Array.from(
              { length: m.offset },
              (_, i) =>
                html`<span className="month-day blank" key=${"b" + i}></span>`,
            )}
            ${Array.from({ length: m.days }, (_, i) => {
              const dt = calYear + "-" + pad(m.month + 1) + "-" + pad(i + 1);
              const isToday = dt === todayIso;
              const ev = eventFor(dt),
                notesOnDay = calFor(dt);
              const tip =
                (isToday ? t("today") + " · " : "") +
                ([
                  ...ev.map((x) => x.title),
                  ...notesOnDay.map((x) => x.title || t("untitled")),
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
          html`<div className="cal-note">${t("nCalEv", mEvents.length)}</div>`}
        </section>`;
      })}
    </div>
    <p style=${{ color: "var(--mu)", fontSize: 12, marginTop: 14 }}>
      ${t("yearHelp")}
    </p>`;
}
