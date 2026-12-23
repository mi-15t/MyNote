/* =============================================================================
 * ui/Topbar.view.js  —  top toolbar + active-filter chips
 *   Topbar    : nav toggle, search (press "/" to focus, Esc to clear), status
 *               filter, card density, theme, language, Undo, Import, Export,
 *               New note
 *   FilterBar : chips for the active search / label / status filters
 * Both are presentational; state lives in AppContainer.
 * ========================================================================== */

/**
 * props: navHidden, setNavHidden, q, setQ, fs, setFs, density, setDensity,
 *        theme, toggleTheme, lang, toggleLang, hist, undo,
 *        dataFile (ref of the hidden <input type=file>), onImportFile(file),
 *        exportData(), onNewNote()
 */
function Topbar({
  navHidden,
  setNavHidden,
  q,
  setQ,
  fs,
  setFs,
  density,
  setDensity,
  theme,
  toggleTheme,
  lang,
  toggleLang,
  hist,
  undo,
  dataFile,
  onImportFile,
  exportData,
  onNewNote,
}) {
  const searchRef = useRef(null);

  // Global shortcuts: "/" focuses search, Esc (inside search) clears it.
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

  return html`<div className="top">
    <button
      className="btn nav-toggle"
      title=${navHidden ? t("showNav") : t("hideNav")}
      onClick=${() => setNavHidden((v) => !v)}
    >
      <${Ic} n="menu" /><span className="lbl"
        >${navHidden ? t("showNav") : t("hideNav")}</span
      >
    </button>
    <div className="srch">
      <${Ic} n="search" s=${15} />
      <input
        ref=${searchRef}
        placeholder=${t("searchPh")}
        value=${q}
        onChange=${(e) => setQ(e.target.value)}
      />
      ${q &&
      html`<button
        className="ib"
        title=${t("clearSearch")}
        onClick=${() => setQ("")}
      >
        <${Ic} n="x" s=${14} />
      </button>`}
    </div>
    <select value=${fs} onChange=${(e) => setFs(e.target.value)}>
      <option value="all">${t("allStatus")}</option>
      <option value="open">${t("open")}</option>
      <option value="done">${t("done")}</option>
    </select>
    <div className="density-toggle" title=${t("density")}>
      <button
        className=${density === "comfortable" ? "on" : ""}
        onClick=${() => setDensity("comfortable")}
      >
        <span className="ico">▭</span><span className="lbl">${t("comfort")}</span>
      </button>
      <button
        className=${density === "compact" ? "on" : ""}
        onClick=${() => setDensity("compact")}
      >
        <span className="ico">≡</span><span className="lbl">${t("compact")}</span>
      </button>
    </div>
    <button
      className="theme-btn"
      title=${theme === "dark" ? t("toLight") : t("toDark")}
      onClick=${toggleTheme}
    >
      <${Ic} n=${theme === "dark" ? "sun" : "moon"} s=${18} />
    </button>
    <button
      className="btn lang-btn"
      onClick=${toggleLang}
      title="Tiếng Việt / English"
    >
      🌐 ${lang.toUpperCase()}
    </button>
    <button className="btn" disabled=${!hist.length} onClick=${undo}>
      <${Ic} n="undo" /><span className="lbl">${t("undo")}</span>
    </button>
    <button
      className="btn"
      title="Import .xlsx"
      onClick=${() => dataFile.current.click()}
    >
      <${Ic} n="up" /><span className="lbl">${t("import")}</span>
    </button>
    <button className="btn" title="Export .xlsx" onClick=${exportData}>
      <${Ic} n="dl" /><span className="lbl">${t("export")}</span>
    </button>
    <button className="btn p" onClick=${onNewNote}>
      <${Ic} n="plus" /><span className="lbl">${t("newNote")}</span>
    </button>
    <input
      ref=${dataFile}
      type="file"
      accept=".xlsx"
      style=${{ display: "none" }}
      onChange=${(e) => {
        const f = e.target.files[0];
        e.target.value = "";
        f && onImportFile(f);
      }}
    />
  </div>`;
}

/** props: q, setQ, fl, setFl, fs, setFs, L(labelId), clearAllFilters() */
function FilterBar({ q, setQ, fl, setFl, fs, setFs, L, clearAllFilters }) {
  return html`<div className="filter-bar">
    <span
      style=${{
        color: "var(--mu)",
        fontWeight: 600,
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
      }}
    >
      <${Ic} n="filter" s=${13} /><span className="lbl"
        >${t("activeFilters")}</span
      >
    </span>
    ${q.trim() &&
    html`<span className="fchip"
      >🔍 "${q.trim()}"
      <button onClick=${() => setQ("")}><${Ic} n="x" s=${12} /></button
    ></span>`}
    ${fl &&
    html`<span className="fchip"
      >🏷️ ${L(fl).name}
      <button onClick=${() => setFl(null)}><${Ic} n="x" s=${12} /></button
    ></span>`}
    ${fs !== "all" &&
    html`<span className="fchip"
      >📌 ${fs === "done" ? t("done") : t("open")}
      <button onClick=${() => setFs("all")}><${Ic} n="x" s=${12} /></button
    ></span>`}
    <button
      className="btn sm"
      style=${{ marginLeft: "auto" }}
      onClick=${clearAllFilters}
    >
      ${t("clearAll")}
    </button>
  </div>`;
}
