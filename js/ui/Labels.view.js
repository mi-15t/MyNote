/* =============================================================================
 * ui/Labels.view.js  —  "Label settings" page
 *   Table to rename labels, pick a colour, choose which label receives the
 *   notes when a label is deleted, and add / delete labels.
 * Deleting is handled by AppContainer.delLabel (it asks for confirmation and
 * reassigns notes to re.[labelId], else label #4, else the first other label).
 * ========================================================================== */

/**
 * props: labels, re (map labelId -> reassignment target id as string),
 *        setRe, updLab(id, patch), delLabel(id), addLabel()
 */
function LabelsView({ labels, re, setRe, updLab, delLabel, addLabel }) {
  return html`<h1 className="crumb">${t("labelSettings")}</h1>
    <p style=${{ color: "var(--mu)", marginTop: 0 }}>${t("labelHelp")}</p>
    <div className="wrap">
      <table className="lt">
        <thead>
          <tr>
            <th>ID</th>
            <th>${t("thPreview")}</th>
            <th>${t("thName")}</th>
            <th>${t("thColor")}</th>
            <th>${t("thOnDelete")}</th>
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
              <td style=${{ color: "var(--mu)", fontSize: 12 }}>#${l.id}</td>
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
                  onChange=${(e) => updLab(l.id, { name: e.target.value })}
                />
              </td>
              <td>
                <select
                  value=${cname}
                  onChange=${(e) => updLab(l.id, { color: e.target.value })}
                >
                  ${COLOR_NAMES.map(
                    (cn) =>
                      html`<option key=${cn} value=${cn}>
                        ${t("c_" + cn)}
                      </option>`,
                  )}
                </select>
              </td>
              <td>
                <select
                  value=${re[l.id] || ""}
                  onChange=${(e) => setRe({ ...re, [l.id]: e.target.value })}
                >
                  <option value="">
                    ${t("default")}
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
                  <${Ic} n="trash" /><span className="lbl">${t("delete")}</span>
                </button>
              </td>
            </tr>`;
          })}
        </tbody>
      </table>
    </div>
    <p>
      <button className="btn p" onClick=${addLabel}>
        <${Ic} n="plus" />${t("addLabel")}
      </button>
    </p>`;
}
