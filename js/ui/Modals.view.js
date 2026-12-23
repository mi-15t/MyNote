/* =============================================================================
 * ui/Modals.view.js  —  overlays
 *   EditNoteDrawer : edit a note (title, content, date, label, done)
 *   EventModal     : create / edit a calendar event
 *   DayModal       : events + notes of one day
 *   useConfirm     : hook giving { dlg, setDlg, ask(msg, onOk) }
 *   ConfirmDialog  : bottom-sheet confirmation rendered from `dlg`
 *   Toast          : transient message with an optional Undo button
 * Presentational: state and handlers are owned by AppContainer.
 * ========================================================================== */

/** props: en (the note being edited), labels, upd, setLab, setEdit, duplicate, del */
function EditNoteDrawer({
  en,
  labels,
  upd,
  setLab,
  setEdit,
  duplicate,
  del,
}) {
  return html`<div className="ov" onClick=${() => setEdit(null)}>
    <div className="dr" onClick=${(e) => e.stopPropagation()}>
      <div className="dr-head">
        <b style=${{ flex: 1, fontSize: 16 }}
          >${t("editNote")}
          <span style=${{ color: "var(--mu)", fontWeight: 400, fontSize: 12 }}
            >#${en.id}</span
          ></b
        >
        <button className="btn sm p" onClick=${() => setEdit(null)}>
          ${t("done")}
        </button>
        <button className="ib" onClick=${() => setEdit(null)}>
          <${Ic} n="x" />
        </button>
      </div>
      <div className="dr-body">
        <div>
          <label>${t("title")}</label
          ><input
            type="text"
            autofocus
            value=${en.title}
            onChange=${(e) => upd(en.id, { title: e.target.value })}
          />
        </div>
        <div className="content-editor">
          <label>${t("content")}</label
          ><textarea
            rows="12"
            value=${en.content}
            onChange=${(e) => upd(en.id, { content: e.target.value })}
          />
        </div>
        <div className="grid2">
          <div>
            <label>${t("date")} · ${fmt(en.date)}</label
            ><input
              type="date"
              value=${en.date}
              onChange=${(e) =>
                e.target.value && upd(en.id, { date: e.target.value })}
            />
          </div>
          <div>
            <label>${t("label")}</label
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
          />${t("completed")}
        </label>
      </div>
      <div className="dr-foot">
        <button className="btn" onClick=${() => duplicate(en.id)}>
          <${Ic} n="copy" /><span className="lbl">${t("duplicate")}</span>
        </button>
        <button className="btn p" onClick=${() => setEdit(null)}>
          ${t("done")}
        </button>
        <button className="btn" onClick=${() => del(en.id)}>
          <${Ic} n="trash" /><span className="lbl">${t("delete")}</span>
        </button>
      </div>
    </div>
  </div>`;
}

/** props: evModal (draft event), setEvModal, eventColors, saveEvent, deleteEvent(id) */
function EventModal({
  evModal,
  setEvModal,
  eventColors,
  saveEvent,
  deleteEvent,
}) {
  return html`<div className="ov" onClick=${() => setEvModal(null)}>
    <div className="dr" onClick=${(e) => e.stopPropagation()}>
      <div className="dr-head">
        <b style=${{ flex: 1, fontSize: 16 }}
          >${evModal.id ? t("editEv", evModal.id) : t("newEv")}</b
        >
        <button className="ib" onClick=${() => setEvModal(null)}>
          <${Ic} n="x" />
        </button>
      </div>
      <div className="dr-body">
        <div>
          <label>${t("title")}</label
          ><input
            type="text"
            autofocus
            value=${evModal.title}
            onChange=${(e) => setEvModal({ ...evModal, title: e.target.value })}
          />
        </div>
        <div className="grid2">
          <div>
            <label>${t("startDate")}</label
            ><input
              type="date"
              value=${evModal.date}
              onChange=${(e) =>
                setEvModal({ ...evModal, date: e.target.value })}
            />
          </div>
          <div>
            <label>${t("bgColor")}</label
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
            <label>${t("repeat")}</label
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
            <label>${t("repeatUntil")}</label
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
          <label>${t("preview")}</label>
          <div
            className="cal-item"
            style=${{
              background: styleOfEventColor(eventColors, evModal.eventColorId)
                .bg,
              color: styleOfEventColor(eventColors, evModal.eventColorId).fg,
              cursor: "default",
            }}
          >
            ${evModal.title || t("event")}
          </div>
        </div>
      </div>
      <div className="dr-foot">
        <button className="btn p" onClick=${saveEvent}>
          ${t("saveEvent")}
        </button>
        ${evModal.id &&
        html`<button className="btn" onClick=${() => deleteEvent(evModal.id)}>
          <${Ic} n="trash" /><span className="lbl">${t("delete")}</span>
        </button>`}
        <button className="btn" onClick=${() => setEvModal(null)}>
          ${t("cancel")}
        </button>
      </div>
    </div>
  </div>`;
}

/**
 * props: dayModal (ISO date), setDayModal, todayIso, L(labelId), eventColors,
 *        eventFor(date), calFor(date), openNewEvent(date), openEditEvent(ev),
 *        add(date), setEdit(noteId), setSel, setPage
 */
function DayModal({
  dayModal,
  setDayModal,
  todayIso,
  L,
  eventColors,
  eventFor,
  calFor,
  openNewEvent,
  openEditEvent,
  add,
  setEdit,
  setSel,
  setPage,
}) {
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
            >${t("today")}</span
          >`}
        </b>
        <button className="ib" onClick=${() => setDayModal(null)}>
          <${Ic} n="x" />
        </button>
      </div>
      <div className="dr-body">
        <div className="day-sec">
          <h4>${t("dayEvents", dayEvs.length)}</h4>
          <button
            className="btn sm p"
            onClick=${() => {
              const d = dayModal;
              setDayModal(null);
              openNewEvent(d);
            }}
          >
            <${Ic} n="plus" s=${13} />${t("addEvent")}
          </button>
        </div>
        ${dayEvs.length === 0 &&
        html`<div style=${{ color: "var(--mu)", fontSize: 13 }}>
          ${t("noEvents")}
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
              ${ev.title || t("event")}
            </div>
            <span className="meta">${REPEAT_LABELS[ev.repeat || "none"]}</span>
          </div>`;
        })}
        <div className="day-sec" style=${{ marginTop: 10 }}>
          <h4>${t("dayNotes", dayNotes.length)}</h4>
          <button
            className="btn sm"
            onClick=${() => {
              const d = dayModal;
              setDayModal(null);
              add(d);
            }}
          >
            <${Ic} n="plus" s=${13} />${t("addNote")}
          </button>
        </div>
        ${dayNotes.length === 0 &&
        html`<div style=${{ color: "var(--mu)", fontSize: 13 }}>
          ${t("noNotesDay")}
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
              ${n.title || t("untitled")}
            </div>
            <span className="meta"
              >${l.name}${n.done ? " · " + t("done") : ""}</span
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
          ${t("openDayDash")}
        </button>
        <button
          className="btn p"
          style=${{ marginLeft: "auto" }}
          onClick=${() => setDayModal(null)}
        >
          ${t("close")}
        </button>
      </div>
    </div>
  </div>`;
}

/**
 * Confirmation state. `ask("message", onOk)` opens the dialog; render
 * <ConfirmDialog dlg=${dlg} setDlg=${setDlg} /> once to display it.
 */
function useConfirm() {
  const [dlg, setDlg] = useState(null);
  const ask = (msg, ok) => setDlg({ msg, ok });
  return { dlg, setDlg, ask };
}

/** props: dlg ({ msg, ok } | null), setDlg */
function ConfirmDialog({ dlg, setDlg }) {
  return html`<div className="ov sheet-ov" onClick=${() => setDlg(null)}>
    <div className="sheet" onClick=${(e) => e.stopPropagation()}>
      <p className="sheet-msg">${dlg.msg}</p>
      <div className="sheet-act">
        <button className="btn" onClick=${() => setDlg(null)}>
          <${Ic} n="x" />${t("cancel")}
        </button>
        <button
          className="btn p"
          onClick=${() => {
            const f = dlg.ok;
            setDlg(null);
            f();
          }}
        >
          <${Ic} n="check" />${t("ok")}
        </button>
      </div>
    </div>
  </div>`;
}

/** props: toast ({ msg, undo? }), hist (undo stack), undo() */
function Toast({ toast, hist, undo }) {
  return html`<div className="toast">
    ${toast.msg}
    ${toast.undo &&
    hist.length > 0 &&
    html`<button onClick=${undo}>${t("undo")}</button>`}
  </div>`;
}
