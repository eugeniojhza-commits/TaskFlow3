/* ==========================================================================
   TASKFLOW — LÓGICA DE LA APLICACIÓN
   100% local: localStorage, sin llamadas de red.
   ========================================================================== */
(() => {
  "use strict";

  const STORAGE_KEY = "taskflow.tasks.v1";
  const THEME_KEY = "taskflow.theme.v1";
  const SEEDED_KEY = "taskflow.seeded.v1";

  const PRIORITY = {
    1: { label: "Urgente e importante", short: "Urgente e importante", icon: "🔴", cls: "p1" },
    2: { label: "Importante, no urgente", short: "Importante", icon: "🔵", cls: "p2" },
    3: { label: "Urgente, no importante", short: "Urgente (delegable)", icon: "🟠", cls: "p3" },
    4: { label: "No urgente ni importante", short: "No urgente", icon: "⚪", cls: "p4" },
  };
  const ESTADOS = {
    pendiente: "Pendiente",
    en_proceso: "En proceso",
    bloqueada: "Bloqueada",
    delegada: "Delegada",
    concluida: "Concluida",
  };

  /* ---------------- Utilidades ---------------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const uid = () => "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const todayStr = () => new Date().toISOString().slice(0, 10);

  function fmtDate(iso) {
    if (!iso) return "Sin fecha";
    const [y, m, d] = iso.split("-");
    const meses = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    return `${parseInt(d, 10)} ${meses[parseInt(m, 10) - 1]} ${y}`;
  }

  function daysUntil(iso) {
    if (!iso) return null;
    const today = new Date(todayStr() + "T00:00:00");
    const due = new Date(iso + "T00:00:00");
    return Math.round((due - today) / 86400000);
  }

  function isOverdue(task) {
    if (task.estado === "concluida" || !task.fechaLimite) return false;
    return daysUntil(task.fechaLimite) < 0;
  }
  function isDueToday(task) {
    if (task.estado === "concluida" || !task.fechaLimite) return false;
    return daysUntil(task.fechaLimite) === 0;
  }

  function escapeHtml(str) {
    return String(str ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  /* ---------------- Persistencia ---------------- */
  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : null;
    } catch (e) {
      console.error("Error al leer datos guardados:", e);
      return null;
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
      return true;
    } catch (e) {
      console.error("Error al guardar datos:", e);
      showToast("No se pudo guardar. Revisa el espacio de almacenamiento.");
      return false;
    }
  }

  function seedTasks() {
    const hoy = todayStr();
    const dPlus = (n) => {
      const d = new Date();
      d.setDate(d.getDate() + n);
      return d.toISOString().slice(0, 10);
    };
    return [
      {
        id: uid(), nombre: "Pago de afectación — Ulises", descripcion: "",
        categoria: "Pagos", prioridad: 1, fechaCreacion: hoy, fechaLimite: dPlus(2),
        responsable: "Ulises", avance: 50, proximaAccion: "Alta en sistema de proveedores, pago, recibo y orden en SAP",
        evidenciaRequerida: "Orden en SAP y recibo de pago", evidenciaObtenida: "", comentarios: "",
        estado: "en_proceso", confirmada: false, fechaConclusion: null,
      },
      {
        id: uid(), nombre: "Pago pendiente — Ernestino", descripcion: "",
        categoria: "Pagos", prioridad: 1, fechaCreacion: hoy, fechaLimite: dPlus(3),
        responsable: "Ernestino", avance: 25, proximaAccion: "Movimiento de campo y generación del pago",
        evidenciaRequerida: "Comprobante de pago", evidenciaObtenida: "", comentarios: "",
        estado: "pendiente", confirmada: false, fechaConclusion: null,
      },
      {
        id: uid(), nombre: "Pozos para toma de muestras de ERM", descripcion: "",
        categoria: "ERM", prioridad: 2, fechaCreacion: hoy, fechaLimite: dPlus(10),
        responsable: "", avance: 50, proximaAccion: "Ejecución y evidencia",
        evidenciaRequerida: "Evidencia fotográfica de la toma de muestras", evidenciaObtenida: "Visita coordinada con contratista", comentarios: "",
        estado: "en_proceso", confirmada: false, fechaConclusion: null,
      },
      {
        id: uid(), nombre: "Plano José Manuel y Lilia V1002", descripcion: "",
        categoria: "Planos", prioridad: 3, fechaCreacion: hoy, fechaLimite: dPlus(5),
        responsable: "Ing. Pedro", avance: 50, proximaAccion: "Recibir verificación",
        evidenciaRequerida: "Plano verificado", evidenciaObtenida: "KMZ enviado al Ing. Pedro", comentarios: "",
        estado: "delegada", confirmada: false, fechaConclusion: null,
      },
      {
        id: uid(), nombre: "Actividad DPM del día 7", descripcion: "",
        categoria: "DPM", prioridad: 4, fechaCreacion: hoy, fechaLimite: hoy,
        responsable: "", avance: 100, proximaAccion: "",
        evidenciaRequerida: "Evidencia de realización", evidenciaObtenida: "Realizada y entregada en tiempo", comentarios: "",
        estado: "concluida", confirmada: true, fechaConclusion: hoy,
      },
    ];
  }

  /* ---------------- Estado ---------------- */
  const state = {
    tasks: [],
    view: "inicio",
    tab: "pendientes",
    filters: { prioridad: "", estado: "", responsable: "", categoria: "", vencimiento: "", orden: "fecha" },
    search: "",
    matrixFilter: null, // cuando se toca una tarjeta de la matriz desde inicio
    editingId: null,
  };

  function init() {
    const loaded = loadTasks();
    if (loaded) {
      state.tasks = loaded;
    } else if (!localStorage.getItem(SEEDED_KEY)) {
      state.tasks = seedTasks();
      saveTasks();
    } else {
      state.tasks = [];
    }
    localStorage.setItem(SEEDED_KEY, "1");

    initTheme();
    bindNav();
    bindHeader();
    bindTaskModal();
    bindFilters();
    bindSettings();
    bindTabs();

    renderAll();
  }

  /* ---------------- Tema ---------------- */
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || "auto";
    applyTheme(saved);
  }
  function applyTheme(mode) {
    localStorage.setItem(THEME_KEY, mode);
    let effective = mode;
    if (mode === "auto") {
      effective = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    document.documentElement.setAttribute("data-theme", effective);
    const btn = $("#themeToggle");
    const isDark = effective === "dark";
    btn.setAttribute("aria-pressed", String(isDark));
    btn.setAttribute("aria-label", isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro");
    $("#iconSun").hidden = isDark;
    $("#iconMoon").hidden = !isDark;
  }
  function bindHeader() {
    $("#themeToggle").addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });
  }

  /* ---------------- Navegación ---------------- */
  function bindNav() {
    $$(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => goto(btn.dataset.goto));
    });
    $("#btnNewTask").addEventListener("click", () => openTaskModal(null));
  }

  function goto(view) {
    state.view = view;
    $$(".view").forEach((v) => (v.hidden = v.dataset.view !== view));
    $$(".nav-btn").forEach((b) => {
      const active = b.dataset.goto === view;
      b.classList.toggle("is-active", active);
      if (active) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
    if (view === "inicio") state.matrixFilter = null;
    renderAll();
  }

  /* ---------------- Cálculos ---------------- */
  function computeStats() {
    const tasks = state.tasks;
    const total = tasks.length;
    const activas = tasks.filter((t) => t.estado !== "concluida");
    const concluidas = tasks.filter((t) => t.estado === "concluida");
    const vencidas = tasks.filter(isOverdue);
    const hoy = tasks.filter(isDueToday);
    const urgentesImportantes = activas.filter((t) => t.prioridad === 1);

    const cumplimiento = total === 0 ? 0 : Math.round(tasks.reduce((s, t) => s + (t.avance || 0), 0) / total);

    return { total, activas, concluidas, vencidas, hoy, urgentesImportantes, cumplimiento };
  }

  function quadrantCounts() {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0 };
    state.tasks.forEach((t) => {
      if (t.estado !== "concluida") counts[t.prioridad] = (counts[t.prioridad] || 0) + 1;
    });
    return counts;
  }

  /* ---------------- Render: INICIO ---------------- */
  function renderInicio() {
    const stats = computeStats();
    $("#statActive").textContent = stats.activas.length;
    $("#statDone").textContent = stats.concluidas.length;
    $("#statOverdue").textContent = stats.vencidas.length;
    $("#statToday").textContent = stats.hoy.length;
    $("#statUrgent").textContent = stats.urgentesImportantes.length;
    $("#ringPercent").textContent = stats.cumplimiento + "%";

    renderRing(stats);

    // Necesita atención: vencidas primero, luego urgente+importante, luego vencen hoy
    const seen = new Set();
    const attention = [];
    [...stats.vencidas, ...stats.urgentesImportantes, ...stats.hoy].forEach((t) => {
      if (!seen.has(t.id)) { seen.add(t.id); attention.push(t); }
    });
    const attentionSorted = attention.slice(0, 6);
    const list = $("#attentionList");
    if (attentionSorted.length === 0) {
      list.innerHTML = `<div class="empty-state"><strong>Todo en orden</strong>Ninguna tarea urgente o vencida en este momento.</div>`;
    } else {
      list.innerHTML = attentionSorted.map(taskCardHTML).join("");
    }
    bindTaskCardEvents(list);

    // Matriz
    const counts = quadrantCounts();
    const cards = [1, 2, 3, 4].map((p) => {
      const info = PRIORITY[p];
      return `<button class="matrix-card matrix-card--${info.cls}" data-priority="${p}" type="button">
        <span class="matrix-card__icon" aria-hidden="true">${info.icon}</span>
        <span class="matrix-card__title">${escapeHtml(info.label)}</span>
        <span class="matrix-card__count">${counts[p]}</span>
      </button>`;
    }).join("");
    $("#matrixGrid").innerHTML = cards;
    $$(".matrix-card", $("#matrixGrid")).forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filters.prioridad = btn.dataset.priority;
        syncFilterInputs();
        goto("tareas");
      });
    });
  }

  function renderRing(stats) {
    const counts = quadrantCounts();
    const total = state.tasks.length;
    const r = 58, C = 2 * Math.PI * r;
    const colors = { 1: "var(--p1)", 2: "var(--p2)", 3: "var(--p3)", 4: "var(--p4)" };
    let offset = 0;
    const segs = [];
    if (total === 0) {
      $("#ringSegments").innerHTML = "";
    } else {
      [1, 2, 3, 4].forEach((p) => {
        const frac = counts[p] / total;
        if (frac <= 0) return;
        const len = frac * C;
        segs.push(`<circle cx="70" cy="70" r="${r}" style="stroke:${colors[p]}; stroke-dasharray:${len} ${C - len}; stroke-dashoffset:${-offset}"></circle>`);
        offset += len;
      });
      $("#ringSegments").innerHTML = segs.join("");
    }
    const legend = $("#ringLegend");
    if (total === 0) {
      legend.innerHTML = `<div class="legend-row">Aún no hay tareas registradas.</div>`;
    } else {
      legend.innerHTML = [1, 2, 3, 4].map((p) => {
        const info = PRIORITY[p];
        return `<div class="legend-row"><span class="legend-dot" style="background:${colors[p]}"></span>${info.icon} ${escapeHtml(info.short)}: ${counts[p]}</div>`;
      }).join("") + `<div class="legend-row"><span class="legend-dot" style="background:var(--done)"></span>✅ Concluidas: ${stats.concluidas.length}</div>`;
    }
  }

  /* ---------------- Tarjeta de tarea (HTML) ---------------- */
  function taskCardHTML(t) {
    const info = PRIORITY[t.prioridad];
    const done = t.estado === "concluida";
    const flagCls = done ? "done" : info.cls;
    const overdue = isOverdue(t);
    const dueToday = isDueToday(t);
    let badge = `<span class="task-card__badge badge--${done ? "done" : info.cls}">${done ? "✅ Concluida" : info.icon + " " + info.short}</span>`;
    if (overdue) badge = `<span class="task-card__badge badge--overdue">⛔ Vencida</span>` + badge;

    let dueLabel = "Sin fecha límite";
    if (t.fechaLimite) {
      if (done) dueLabel = `Límite: ${fmtDate(t.fechaLimite)}`;
      else if (overdue) dueLabel = `Venció: ${fmtDate(t.fechaLimite)}`;
      else if (dueToday) dueLabel = `Vence hoy`;
      else dueLabel = `Vence: ${fmtDate(t.fechaLimite)}`;
    }

    return `<button class="task-card" data-id="${t.id}" type="button">
      <span class="task-card__flag task-card__flag--${flagCls}"></span>
      <span class="task-card__body">
        <span class="task-card__top">
          <span class="task-card__name">${escapeHtml(t.nombre)}</span>
          ${badge}
        </span>
        <span class="task-card__meta">
          <span>📅 ${dueLabel}</span>
          ${t.responsable ? `<span>👤 ${escapeHtml(t.responsable)}</span>` : ""}
          ${t.categoria ? `<span>🏷️ ${escapeHtml(t.categoria)}</span>` : ""}
          ${ESTADOS[t.estado] ? `<span>${escapeHtml(ESTADOS[t.estado])}</span>` : ""}
        </span>
        <span class="progress-track"><span class="progress-fill progress-fill--${flagCls}" style="width:${t.avance}%"></span></span>
        <span class="task-card__pct">${t.avance}% completado</span>
      </span>
    </button>`;
  }

  function bindTaskCardEvents(container) {
    $$(".task-card", container).forEach((card) => {
      card.addEventListener("click", () => openDetail(card.dataset.id));
    });
  }

  /* ---------------- Render: TAREAS ---------------- */
  function getFilteredTasks(baseStatus) {
    let list = state.tasks.filter((t) =>
      baseStatus === "concluida" ? t.estado === "concluida" : t.estado !== "concluida"
    );
    const f = state.filters;
    if (f.prioridad) list = list.filter((t) => String(t.prioridad) === f.prioridad);
    if (f.estado) list = list.filter((t) => t.estado === f.estado);
    if (f.responsable) list = list.filter((t) => t.responsable === f.responsable);
    if (f.categoria) list = list.filter((t) => t.categoria === f.categoria);
    if (f.vencimiento) {
      list = list.filter((t) => {
        if (f.vencimiento === "vencidas") return isOverdue(t);
        if (f.vencimiento === "hoy") return isDueToday(t);
        if (f.vencimiento === "sinfecha") return !t.fechaLimite;
        if (f.vencimiento === "7dias") {
          if (!t.fechaLimite) return false;
          const d = daysUntil(t.fechaLimite);
          return d >= 0 && d <= 7;
        }
        return true;
      });
    }
    if (state.search.trim()) {
      const q = state.search.trim().toLowerCase();
      list = list.filter((t) =>
        [t.nombre, t.descripcion, t.categoria, t.responsable, t.comentarios, t.proximaAccion]
          .filter(Boolean).some((s) => s.toLowerCase().includes(q))
      );
    }
    list.sort((a, b) => {
      if (f.orden === "prioridad") return a.prioridad - b.prioridad;
      if (f.orden === "avance") return b.avance - a.avance;
      // fecha límite: sin fecha al final
      if (!a.fechaLimite && !b.fechaLimite) return 0;
      if (!a.fechaLimite) return 1;
      if (!b.fechaLimite) return -1;
      return a.fechaLimite.localeCompare(b.fechaLimite);
    });
    return list;
  }

  function renderTareas() {
    populateFilterOptions();
    const pendientes = getFilteredTasks("pendiente");
    const concluidas = getFilteredTasks("concluida");

    const pPanel = $("#pendientesPanel");
    pPanel.innerHTML = pendientes.length
      ? pendientes.map(taskCardHTML).join("")
      : `<div class="empty-state"><strong>Sin resultados</strong>No hay tareas pendientes que coincidan con los filtros.</div>`;
    bindTaskCardEvents(pPanel);

    const cPanel = $("#concluidasPanel");
    cPanel.innerHTML = concluidas.length
      ? concluidas.map(taskCardHTML).join("")
      : `<div class="empty-state"><strong>Aún nada concluido</strong>Las tareas que confirmes como concluidas aparecerán aquí.</div>`;
    bindTaskCardEvents(cPanel);
  }

  function populateFilterOptions() {
    const responsables = [...new Set(state.tasks.map((t) => t.responsable).filter(Boolean))].sort();
    const categorias = [...new Set(state.tasks.map((t) => t.categoria).filter(Boolean))].sort();
    fillSelect($("#fResponsable"), responsables, state.filters.responsable);
    fillSelect($("#fCategoria"), categorias, state.filters.categoria);
    // datalists para el formulario
    $("#responsableList").innerHTML = responsables.map((r) => `<option value="${escapeHtml(r)}">`).join("");
    $("#categoriaList").innerHTML = categorias.map((c) => `<option value="${escapeHtml(c)}">`).join("");
  }
  function fillSelect(select, values, currentVal) {
    const first = select.options[0];
    select.innerHTML = "";
    select.appendChild(first);
    values.forEach((v) => {
      const opt = document.createElement("option");
      opt.value = v; opt.textContent = v;
      select.appendChild(opt);
    });
    select.value = currentVal || "";
  }

  function bindFilters() {
    $("#searchInput").addEventListener("input", (e) => { state.search = e.target.value; renderTareas(); });
    $("#filterToggle").addEventListener("click", () => {
      const panel = $("#filterPanel");
      const willShow = panel.hidden;
      panel.hidden = !willShow;
      $("#filterToggle").setAttribute("aria-expanded", String(willShow));
    });
    ["fPrioridad", "fEstado", "fResponsable", "fCategoria", "fVencimiento", "fOrden"].forEach((id) => {
      $("#" + id).addEventListener("change", (e) => {
        const map = { fPrioridad: "prioridad", fEstado: "estado", fResponsable: "responsable", fCategoria: "categoria", fVencimiento: "vencimiento", fOrden: "orden" };
        state.filters[map[id]] = e.target.value;
        renderTareas();
      });
    });
    $("#clearFilters").addEventListener("click", () => {
      state.filters = { prioridad: "", estado: "", responsable: "", categoria: "", vencimiento: "", orden: "fecha" };
      state.search = "";
      $("#searchInput").value = "";
      syncFilterInputs();
      renderTareas();
    });
  }
  function syncFilterInputs() {
    $("#fPrioridad").value = state.filters.prioridad;
    $("#fEstado").value = state.filters.estado;
    $("#fVencimiento").value = state.filters.vencimiento;
    $("#fOrden").value = state.filters.orden;
    $("#filterPanel").hidden = false;
    $("#filterToggle").setAttribute("aria-expanded", "true");
  }

  function bindTabs() {
    $("#tabPendientes").addEventListener("click", () => switchTab("pendientes"));
    $("#tabConcluidas").addEventListener("click", () => switchTab("concluidas"));
  }
  function switchTab(tab) {
    state.tab = tab;
    const isPend = tab === "pendientes";
    $("#tabPendientes").classList.toggle("is-active", isPend);
    $("#tabPendientes").setAttribute("aria-selected", String(isPend));
    $("#tabConcluidas").classList.toggle("is-active", !isPend);
    $("#tabConcluidas").setAttribute("aria-selected", String(!isPend));
    $("#pendientesPanel").hidden = !isPend;
    $("#concluidasPanel").hidden = isPend;
  }

  /* ---------------- Detalle de tarea ---------------- */
  function openDetail(id) {
    const t = state.tasks.find((x) => x.id === id);
    if (!t) return;
    const info = PRIORITY[t.prioridad];
    $("#detailTitle").textContent = t.nombre;
    const rows = [
      ["Prioridad", `${info.icon} ${info.label}`],
      ["Estado", t.estado === "concluida" ? "✅ Concluida" : ESTADOS[t.estado]],
      ["Avance", `${t.avance}%`],
      ["Categoría", t.categoria || "—"],
      ["Responsable", t.responsable || "—"],
      ["Creada", fmtDate(t.fechaCreacion)],
      ["Fecha límite", t.fechaLimite ? fmtDate(t.fechaLimite) : "Sin fecha"],
      ["Próxima acción", t.proximaAccion || "—"],
      ["Evidencia requerida", t.evidenciaRequerida || "—"],
      ["Evidencia obtenida", t.evidenciaObtenida || "—"],
      ["Descripción", t.descripcion || "—"],
      ["Comentarios", t.comentarios || "—"],
    ];
    if (t.estado === "concluida") rows.push(["Concluida el", t.fechaConclusion ? fmtDate(t.fechaConclusion) : "—"]);

    const body = $("#detailBody");
    body.innerHTML = `
      <dl>${rows.map(([k, v]) => `<div class="detail-row"><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join("")}</dl>
      <div class="detail-actions">
        <button class="btn btn--primary" id="detailEdit" type="button">Editar</button>
        ${t.estado === "concluida"
          ? `<button class="btn btn--outline" id="detailReopen" type="button">Reabrir tarea</button>`
          : `<button class="btn btn--outline" id="detailComplete" type="button">Marcar como concluida</button>`}
      </div>
    `;
    $("#detailEdit").addEventListener("click", () => { closeModal("detailModal"); openTaskModal(t.id); });
    if (t.estado === "concluida") {
      $("#detailReopen").addEventListener("click", () => { reopenTask(t.id); closeModal("detailModal"); });
    } else {
      $("#detailComplete").addEventListener("click", () => { closeModal("detailModal"); openTaskModal(t.id, true); });
    }
    openModal("detailModal");
  }

  function reopenTask(id) {
    const t = state.tasks.find((x) => x.id === id);
    if (!t) return;
    t.estado = "pendiente";
    t.confirmada = false;
    t.fechaConclusion = null;
    saveTasks();
    renderAll();
    showToast("Tarea reabierta");
  }

  /* ---------------- Modal: crear / editar tarea ---------------- */
  function bindTaskModal() {
    $$('[data-close]').forEach((el) => {
      el.addEventListener("click", () => closeModal(el.dataset.close));
    });
    $("#tAvance").addEventListener("input", (e) => {
      $("#tAvanceVal").textContent = e.target.value + "%";
      toggleConfirmBox();
    });
    $("#tEvidenciaObt").addEventListener("input", toggleConfirmBox);
    $$('input[name="tPrioridad"]').forEach((r) => r.addEventListener("change", toggleConfirmBox));

    $("#taskForm").addEventListener("submit", onSubmitTask);
    $("#btnDeleteTask").addEventListener("click", onDeleteTaskClick);
  }

  function toggleConfirmBox() {
    const avance = parseInt($("#tAvance").value, 10);
    const evidencia = $("#tEvidenciaObt").value.trim();
    const show = avance === 100 && evidencia.length > 0;
    $("#confirmCompletaBox").hidden = !show;
    if (!show) $("#tConfirmaConclusion").checked = false;
  }

  function openTaskModal(id, forceCompleteFocus) {
    state.editingId = id;
    const form = $("#taskForm");
    form.reset();
    $("#tAvanceVal").textContent = "0%";
    $("#btnDeleteTask").hidden = !id;
    populateFilterOptions();

    if (id) {
      const t = state.tasks.find((x) => x.id === id);
      $("#taskModalTitle").textContent = "Editar tarea";
      $("#taskId").value = t.id;
      $("#tNombre").value = t.nombre;
      $("#tDescripcion").value = t.descripcion || "";
      $("#tCategoria").value = t.categoria || "";
      $("#tResponsable").value = t.responsable || "";
      const radio = $(`input[name="tPrioridad"][value="${t.prioridad}"]`);
      if (radio) radio.checked = true;
      $("#tFechaLimite").value = t.fechaLimite || "";
      $("#tEstado").value = t.estado === "concluida" ? "pendiente" : t.estado;
      $("#tAvance").value = t.avance;
      $("#tAvanceVal").textContent = t.avance + "%";
      $("#tProximaAccion").value = t.proximaAccion || "";
      $("#tEvidenciaReq").value = t.evidenciaRequerida || "";
      $("#tEvidenciaObt").value = t.evidenciaObtenida || "";
      $("#tComentarios").value = t.comentarios || "";
      toggleConfirmBox();
      if (forceCompleteFocus) {
        $("#tAvance").value = 100;
        $("#tAvanceVal").textContent = "100%";
        toggleConfirmBox();
      }
    } else {
      $("#taskModalTitle").textContent = "Nueva tarea";
      $("#taskId").value = "";
      $("#tEstado").value = "pendiente";
      toggleConfirmBox();
    }
    openModal("taskModal");
    setTimeout(() => $("#tNombre").focus(), 50);
  }

  function onSubmitTask(e) {
    e.preventDefault();
    const id = $("#taskId").value;
    const prioridadEl = $('input[name="tPrioridad"]:checked');
    if (!prioridadEl) { showToast("Selecciona una prioridad"); return; }
    const nombre = $("#tNombre").value.trim();
    if (!nombre) { showToast("El nombre de la tarea es obligatorio"); return; }

    const avance = parseInt($("#tAvance").value, 10);
    const evidenciaObtenida = $("#tEvidenciaObt").value.trim();
    const wantsComplete = !$("#confirmCompletaBox").hidden && $("#tConfirmaConclusion").checked;

    const data = {
      nombre,
      descripcion: $("#tDescripcion").value.trim(),
      categoria: $("#tCategoria").value.trim(),
      responsable: $("#tResponsable").value.trim(),
      prioridad: parseInt(prioridadEl.value, 10),
      fechaLimite: $("#tFechaLimite").value || null,
      estado: wantsComplete ? "concluida" : $("#tEstado").value,
      avance,
      proximaAccion: $("#tProximaAccion").value.trim(),
      evidenciaRequerida: $("#tEvidenciaReq").value.trim(),
      evidenciaObtenida,
      comentarios: $("#tComentarios").value.trim(),
      confirmada: wantsComplete,
      fechaConclusion: wantsComplete ? todayStr() : null,
    };

    if (id) {
      const t = state.tasks.find((x) => x.id === id);
      Object.assign(t, data);
    } else {
      state.tasks.unshift({ id: uid(), fechaCreacion: todayStr(), ...data });
    }
    saveTasks();
    closeModal("taskModal");
    renderAll();
    showToast(wantsComplete ? "Tarea concluida y validada" : "Tarea guardada");
  }

  function onDeleteTaskClick() {
    const id = $("#taskId").value;
    if (!id) return;
    askConfirm("Eliminar tarea", "¿Seguro que quieres eliminar esta tarea? Esta acción no se puede deshacer.", () => {
      state.tasks = state.tasks.filter((t) => t.id !== id);
      saveTasks();
      closeModal("taskModal");
      renderAll();
      showToast("Tarea eliminada");
    });
  }

  /* ---------------- Modales genéricos ---------------- */
  function openModal(id) {
    const modal = $("#" + id);
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeModal(id) {
    const modal = $("#" + id);
    modal.hidden = true;
    document.body.style.overflow = "";
  }
  function askConfirm(title, msg, onConfirm) {
    $("#confirmTitle").textContent = title;
    $("#confirmMsg").textContent = msg;
    const btn = $("#confirmActionBtn");
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    newBtn.addEventListener("click", () => { closeModal("confirmModal"); onConfirm(); });
    openModal("confirmModal");
  }

  /* ---------------- Ajustes: exportar / importar / borrar ---------------- */
  function bindSettings() {
    $("#btnExport").addEventListener("click", exportData);
    $("#importFile").addEventListener("change", importData);
    $("#btnThemeLight").addEventListener("click", () => applyTheme("light"));
    $("#btnThemeDark").addEventListener("click", () => applyTheme("dark"));
    $("#btnThemeAuto").addEventListener("click", () => applyTheme("auto"));
    $("#btnClearAll").addEventListener("click", () => {
      askConfirm("Borrar todos los datos", "Se eliminarán todas las tareas guardadas en este dispositivo de forma permanente. ¿Deseas continuar?", () => {
        state.tasks = [];
        saveTasks();
        renderAll();
        showToast("Todos los datos fueron eliminados");
      });
    });
  }

  function exportData() {
    const payload = {
      app: "TaskFlow", version: 1, exportedAt: new Date().toISOString(), tasks: state.tasks,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `taskflow-respaldo-${todayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Respaldo exportado");
  }

  function importData(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const tasks = Array.isArray(parsed) ? parsed : parsed.tasks;
        if (!Array.isArray(tasks)) throw new Error("Formato inválido");
        const valid = tasks.every((t) => t && typeof t === "object" && t.nombre);
        if (!valid) throw new Error("El archivo no tiene el formato esperado");

        askConfirm(
          "Importar respaldo",
          `Se encontraron ${tasks.length} tareas en el archivo. Esto reemplazará todas las tareas actuales. ¿Deseas continuar?`,
          () => {
            state.tasks = tasks.map((t) => ({ id: t.id || uid(), ...t }));
            saveTasks();
            renderAll();
            showToast("Respaldo importado correctamente");
          }
        );
      } catch (err) {
        console.error(err);
        showToast("El archivo seleccionado no es un respaldo válido");
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsText(file);
  }

  /* ---------------- Toast ---------------- */
  let toastTimer = null;
  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
  }

  /* ---------------- Render general ---------------- */
  function renderAll() {
    renderInicio();
    renderTareas();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
