import { DEFAULT_SITE, DEFAULT_PRECIOS, DEFAULT_TERMINOS, DEFAULT_PORTAFOLIO } from "./config.js";
import { fb, fbAuth, fbStorage, money, esc } from "./firebase.js";
import { SEED, PLANTILLAS, IDEAS_SOCIAL } from "./seed.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const hoy = () => new Date().toISOString().slice(0, 10);
const fecha = (v) => { if (!v) return ""; const d = v.toDate ? v.toDate() : new Date(v.length === 10 ? v + "T12:00" : v); return d.toLocaleDateString("es", { day: "numeric", month: "short", year: "2-digit" }); };
const vencida = (f) => f && f < hoy();

let FS, DB, AUTH, A;
const D = { solicitudes: [], clientes: [], proyectos: [], facturas: [], prospectos: [], contenido: [], portafolio: [] };
const CFG = { site: DEFAULT_SITE, precios: DEFAULT_PRECIOS, terminos: DEFAULT_TERMINOS, agentes: { plantilla: "" } };
let TAB = "dashboard";
const UI = { solFiltro: "todas", factFiltro: "todas", webSub: "textos", agSub: "pm", q: "" };

const ESTADOS_SOL = [["nueva", "Nueva"], ["contactado", "Contactado"], ["propuesta", "Propuesta enviada"], ["ganada", "Ganada"], ["perdida", "Perdida"]];
const ESTADOS_PROY = [["brief", "Brief / asignada"], ["progreso", "En progreso"], ["revision", "Revisión cliente"], ["standby", "Stand by"], ["entregado", "Entregado"]];
const ESTADOS_FACT = [["pendiente", "Pendiente"], ["anticipo", "Anticipo pagado"], ["pagada", "Pagada"], ["vencida", "Vencida"]];
const label = (arr, k) => (arr.find((x) => x[0] === k) || [k, k])[1];

/* ─────────── Auth ─────────── */
(async () => {
  try {
    const f = await fb(); FS = f.fs; DB = f.db;
    A = await fbAuth(); AUTH = A.auth;
  } catch (e) {
    $("#login").hidden = false; $("#loginMsg").textContent = "No se pudo conectar con Firebase. Revisa tu conexión.";
    return;
  }
  A.onAuthStateChanged(AUTH, async (u) => {
    $("#login").hidden = !!u; $("#shell").hidden = true; $("#noauth").hidden = true;
    if (!u) return;
    try {
      const adm = await FS.getDoc(FS.doc(DB, "admins", u.uid));
      if (!adm.exists()) throw 0;
    } catch { $("#myUid").textContent = u.uid; $("#noauth").hidden = false; return; }
    $("#shell").hidden = false;
    escuchar();
  });
})();

$("#loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  $("#loginMsg").textContent = "";
  try { await A.signInWithEmailAndPassword(AUTH, f.get("email"), f.get("pass")); }
  catch (err) { $("#loginMsg").textContent = "Correo o contraseña incorrectos."; }
});
$("#resetPass").addEventListener("click", async () => {
  const email = $("#loginForm").email.value;
  if (!email) return ($("#loginMsg").textContent = "Escribe tu correo primero.");
  try { await A.sendPasswordResetEmail(AUTH, email); $("#loginMsg").textContent = "Te enviamos un correo para cambiar la contraseña."; }
  catch { $("#loginMsg").textContent = "No se pudo enviar el correo."; }
});
$("#logout").onclick = $("#logout2").onclick = () => A.signOut(AUTH);

/* ─────────── Datos en vivo ─────────── */
function escuchar() {
  const col = (n, orden) => FS.onSnapshot(FS.query(FS.collection(DB, n), FS.orderBy(orden, orden === "orden" ? "asc" : "desc")), (s) => {
    D[n] = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    $("#badgeSol").textContent = D.solicitudes.filter((x) => x.estado === "nueva").length || "";
    pintar();
  }, (err) => console.warn(n, err));
  col("solicitudes", "creado"); col("clientes", "creado"); col("proyectos", "creado"); col("facturas", "creado");
  col("prospectos", "creado"); col("contenido", "creado"); col("portafolio", "orden");
  ["site", "precios", "terminos", "agentes"].forEach((k) => FS.onSnapshot(FS.doc(DB, "config", k), (s) => {
    if (s.exists()) CFG[k] = { ...CFG[k], ...s.data() };
    if (TAB === "web" || TAB === "agentes") pintar();
  }));
}

const add = (c, data) => FS.addDoc(FS.collection(DB, c), { ...data, creado: FS.serverTimestamp() });
const upd = (c, id, data) => FS.updateDoc(FS.doc(DB, c, id), data);
const del = (c, id) => FS.deleteDoc(FS.doc(DB, c, id));
const setCfg = (k, data) => FS.setDoc(FS.doc(DB, "config", k), data, { merge: false });

function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("show"), 2200); }
async function seguro(fn, ok) { try { await fn(); ok && toast(ok); } catch (e) { console.error(e); toast("Error: " + (e.code || e.message)); } }

/* ─────────── Navegación ─────────── */
$("#tabs").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tab]"); if (!b) return;
  TAB = b.dataset.tab; $$("#tabs button").forEach((x) => x.classList.toggle("on", x === b));
  window.scrollTo(0, 0); pintar();
});
function pintar() {
  const views = { dashboard, solicitudes, proyectos, clientes, facturas, agentes, web };
  const y = scrollY; const act = document.activeElement;
  if (act && act.closest("#main") && ["INPUT", "TEXTAREA", "SELECT"].includes(act.tagName)) return; // no pisar lo que se escribe
  $("#main").innerHTML = views[TAB]();
  window.scrollTo(0, y);
}

/* ─────────── Modal genérico ─────────── */
function modal(titulo, html, onOpen) {
  $("#modalTitle").textContent = titulo; $("#modalBody").innerHTML = html; $("#modal").hidden = false;
  document.body.style.overflow = "hidden"; onOpen && onOpen($("#modalBody"));
}
function cerrarModal() { $("#modal").hidden = true; document.body.style.overflow = ""; pintar(); }
$("#modal").addEventListener("click", (e) => { if (e.target.closest("[data-close]")) cerrarModal(); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#modal").hidden) cerrarModal(); });

// Campos: [clave, etiqueta, tipo, opciones]
function campos(defs, v = {}) {
  const uno = ([k, l, t = "text", o]) => {
    const val = v[k] ?? "";
    if (t === "textarea") return `<label>${l}<textarea name="${k}">${esc(val)}</textarea></label>`;
    if (t === "select") return `<label>${l}<select name="${k}">${o.map(([a, b]) => `<option value="${esc(a)}" ${a === val ? "selected" : ""}>${esc(b)}</option>`).join("")}</select></label>`;
    return `<label>${l}<input name="${k}" type="${t}" value="${esc(val)}" ${t === "number" ? 'step="any"' : ""}></label>`;
  };
  return defs.map((d) => Array.isArray(d[0]) ? `<div class="row">${d.map(uno).join("")}</div>` : uno(d)).join("");
}
function leerForm(f, defs) {
  const out = {};
  const planos = defs.flatMap((d) => (Array.isArray(d[0]) ? d : [d])); // filas → campos sueltos
  planos.forEach(([k, , t]) => { const el = f.elements[k]; if (el) out[k] = t === "number" ? +el.value || 0 : el.value.trim(); });
  return out;
}
function editor(titulo, defs, valores, guardar, extraBotones = "") {
  modal(titulo, `<form class="form" id="edForm">${campos(defs, valores)}<div class="form-acts">${extraBotones}<button type="button" class="btn" data-close>Cancelar</button><button class="btn lime">Guardar</button></div></form>`, (b) => {
    $("#edForm", b).addEventListener("submit", async (e) => {
      e.preventDefault();
      await seguro(() => guardar(leerForm(e.target, defs)), "Guardado ✓");
      cerrarModal();
    });
  });
}

/* ═══════════ DASHBOARD ═══════════ */
function tareasTodas() {
  return D.proyectos.filter((p) => p.estado !== "entregado").flatMap((p) => (p.bloques || []).flatMap((b) => (b.tareas || []).map((t) => ({ ...t, proyecto: p.nombre, pid: p.id, bloque: b.nombre }))));
}
function progreso(p) {
  const ts = (p.bloques || []).flatMap((b) => b.tareas || []);
  return ts.length ? Math.round(ts.filter((t) => t.hecho).length / ts.length * 100) : 0;
}
function dashboard() {
  const nuevas = D.solicitudes.filter((s) => s.estado === "nueva");
  const pipeline = D.solicitudes.filter((s) => ["nueva", "contactado", "propuesta"].includes(s.estado)).reduce((a, s) => a + (s.total || 0), 0);
  const activos = D.proyectos.filter((p) => p.estado !== "entregado");
  const porCobrar = D.facturas.filter((f) => f.estado !== "pagada").reduce((a, f) => a + ((f.total || 0) - (f.pagado || 0)), 0);
  const cobrado = D.facturas.reduce((a, f) => a + (f.pagado || 0), 0);
  const tareas = tareasTodas();
  const vencidas = tareas.filter((t) => !t.hecho && vencida(t.fecha));
  const ganadas = D.solicitudes.filter((s) => s.estado === "ganada").length;
  const cerradas = D.solicitudes.filter((s) => ["ganada", "perdida"].includes(s.estado)).length;
  const prox = activos.filter((p) => p.fechaLimite).sort((a, b) => a.fechaLimite.localeCompare(b.fechaLimite)).slice(0, 6);
  return `
  <div class="head"><div><h1>Hola, Januel 👋</h1><p>${new Date().toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" })}</p></div>
    <div class="acts"><button class="btn lime" onclick="JD.nuevoProyecto()">+ Proyecto</button><button class="btn" onclick="JD.nuevaFactura()">+ Factura</button></div></div>
  <div class="kpis">
    <div class="kpi hl"><small>Solicitudes nuevas</small><b>${nuevas.length}</b></div>
    <div class="kpi"><small>En pipeline</small><b>${money(pipeline)}</b></div>
    <div class="kpi"><small>Proyectos activos</small><b>${activos.length}</b></div>
    <div class="kpi"><small>Por cobrar</small><b>${money(porCobrar)}</b></div>
    <div class="kpi"><small>Cobrado</small><b>${money(cobrado)}</b></div>
    <div class="kpi"><small>Cierre de ventas</small><b>${cerradas ? Math.round(ganadas / cerradas * 100) + "%" : "—"}</b></div>
  </div>
  <div class="grid2">
    <div><h2 class="sec">Solicitudes por atender</h2>${nuevas.length ? `<div class="list">${nuevas.slice(0, 5).map(solItem).join("")}</div>` : `<div class="empty">Todo al día ✓</div>`}</div>
    <div><h2 class="sec">Entregas próximas</h2>${prox.length ? `<div class="list">${prox.map((p) => `
      <div class="item" onclick="JD.verProyecto('${p.id}')" style="cursor:pointer"><div class="item-top"><h3>${esc(p.nombre)}</h3><span class="pill ${p.estado}">${label(ESTADOS_PROY, p.estado)}</span></div>
      <div class="bar"><i style="width:${progreso(p)}%"></i></div><div class="meta ${vencida(p.fechaLimite) ? "late" : ""}">${esc(p.cliente || "")} · entrega ${fecha(p.fechaLimite)} · ${progreso(p)}%</div></div>`).join("")}</div>` : `<div class="empty">Sin fechas de entrega cargadas.</div>`}
      <h2 class="sec">Tareas vencidas (${vencidas.length})</h2>${vencidas.length ? `<div class="list">${vencidas.slice(0, 8).map((t) => `<div class="item"><div class="item-top"><h3>${esc(t.t)}</h3><span class="pill vencida">${fecha(t.fecha)}</span></div><div class="meta">${esc(t.proyecto)} · ${esc(t.bloque)}</div></div>`).join("")}</div>` : `<div class="empty">Nada vencido 🙌</div>`}
    </div>
  </div>`;
}

/* ═══════════ SOLICITUDES ═══════════ */
function solItem(s) {
  return `<div class="item">
    <div class="item-top"><div><h3>${esc(s.nombre)}${s.empresa ? " · " + esc(s.empresa) : ""}</h3><div class="meta">${fecha(s.creado)} · ${{ latam: "LatAm", caribe: "Caribe" }[s.region] || "USA"} · ${esc(s.pais || "")}</div></div>
    <span class="price">${money(s.total)}${s.mensual ? `<small class="muted"> +${money(s.mensual)}/m</small>` : ""}</span></div>
    <div class="chips-mini">${(s.items || []).map((i) => `<span class="pill">${esc(i.nombre)}</span>`).join("")}${s.descuentoPct ? `<span class="pill nueva">-${s.descuentoPct}%</span>` : ""}</div>
    ${s.mensaje ? `<div class="meta">"${esc(s.mensaje)}"</div>` : ""}
    <div class="acts">
      <select onchange="JD.estadoSol('${s.id}', this.value)" style="width:auto;padding:6px 10px;font-size:13px">${ESTADOS_SOL.map(([k, l]) => `<option value="${k}" ${k === s.estado ? "selected" : ""}>${l}</option>`).join("")}</select>
      <a class="btn sm" href="https://wa.me/${String(s.whatsapp || "").replace(/\D/g, "")}?text=${encodeURIComponent(`Hola ${String(s.nombre).split(" ")[0]}, soy Januel de Januel Design. Recibí tu cotización por ${money(s.total)} y quiero confirmar contigo los detalles. ¿Tienes 15 min hoy o mañana?`)}" target="_blank" onclick="JD.estadoSol('${s.id}','contactado',true)">WhatsApp</a>
      <a class="btn sm" href="mailto:${esc(s.email)}">Correo</a>
      ${s.estado !== "ganada" ? `<button class="btn sm lime" onclick="JD.convertir('${s.id}')">Convertir en proyecto</button>` : `<span class="pill ganada">Proyecto creado</span>`}
      <button class="btn sm red" onclick="JD.borrar('solicitudes','${s.id}')">Borrar</button>
    </div></div>`;
}
function solicitudes() {
  const f = UI.solFiltro;
  const lista = D.solicitudes.filter((s) => f === "todas" || s.estado === f);
  return `<div class="head"><div><h1>Solicitudes</h1><p>Lo que llega del cotizador de la web.</p></div></div>
  <div class="filters">${[["todas", "Todas"], ...ESTADOS_SOL].map(([k, l]) => `<button class="${f === k ? "on" : ""}" onclick="JD.ui('solFiltro','${k}')">${l} ${k === "todas" ? D.solicitudes.length : D.solicitudes.filter((s) => s.estado === k).length}</button>`).join("")}</div>
  ${lista.length ? `<div class="list">${lista.map(solItem).join("")}</div>` : `<div class="empty">Aún no hay solicitudes aquí. Cuando alguien cotice en la web, aparece al instante.</div>`}`;
}

/* ═══════════ PROYECTOS ═══════════ */
function proyectos() {
  const col = ([k, l]) => {
    const ps = D.proyectos.filter((p) => (p.estado || "brief") === k);
    return `<div class="col" data-col="${k}"><h3>${l}<span>${ps.length}</span></h3>${ps.map((p) => {
      const pr = progreso(p);
      return `<div class="pcard" draggable="true" data-pid="${p.id}" onclick="JD.verProyecto('${p.id}')">
        <h4><i class="dotc" style="background:${esc(p.color || "#c7ef00")}"></i>${esc(p.nombre)}</h4>
        <div class="bar"><i style="width:${pr}%"></i></div>
        <div class="meta"><span>${esc(p.cliente || "Sin cliente")}</span><span class="${p.estado !== "entregado" && vencida(p.fechaLimite) ? "late" : ""}">${p.fechaLimite ? fecha(p.fechaLimite) : pr + "%"}</span></div>
        ${p.prioridad === "alta" ? `<span class="pill alta" style="justify-self:start">Alta</span>` : ""}
      </div>`;
    }).join("")}</div>`;
  };
  return `<div class="head"><div><h1>Proyectos</h1><p>Por bloques, como en ClickUp, pero más simple. Arrastra las tarjetas entre columnas.</p></div>
    <div class="acts">${!D.proyectos.length ? `<button class="btn" onclick="JD.cargarSeed()">Cargar mis proyectos actuales</button>` : ""}<button class="btn lime" onclick="JD.nuevoProyecto()">+ Proyecto</button></div></div>
    <div class="kanban" id="kanban">${ESTADOS_PROY.map(col).join("")}</div>`;
}
// Drag & drop entre columnas (escritorio)
document.addEventListener("dragstart", (e) => { const c = e.target.closest?.(".pcard"); if (c) e.dataTransfer.setData("text", c.dataset.pid); });
document.addEventListener("dragover", (e) => { const c = e.target.closest?.(".col"); if (c) { e.preventDefault(); c.classList.add("drop"); } });
document.addEventListener("dragleave", (e) => e.target.closest?.(".col")?.classList.remove("drop"));
document.addEventListener("drop", (e) => {
  const c = e.target.closest?.(".col"); if (!c) return; e.preventDefault(); c.classList.remove("drop");
  const id = e.dataTransfer.getData("text"); if (id) seguro(() => upd("proyectos", id, { estado: c.dataset.col }), "Movido ✓");
});

const DEF_PROY = [
  ["nombre", "Nombre del proyecto"],
  [["clienteId", "Cliente", "select"], ["plantilla", "Plantilla de bloques", "select"]],
  [["estado", "Estado", "select", ESTADOS_PROY], ["prioridad", "Prioridad", "select", [["media", "Media"], ["alta", "Alta"], ["baja", "Baja"]]]],
  [["fechaInicio", "Inicio", "date"], ["fechaLimite", "Entrega", "date"]],
  [["valor", "Valor (USD)", "number"], ["color", "Color", "color"]],
  ["notas", "Notas", "textarea"]
];
function defsProy(nuevo) {
  const d = JSON.parse(JSON.stringify(DEF_PROY));
  d[1][0][3] = [["", "— Sin cliente —"], ...D.clientes.map((c) => [c.id, c.empresa || c.nombre])];
  d[1][1][3] = Object.entries(PLANTILLAS).map(([k, v]) => [k, v.nombre]);
  if (!nuevo) d[1] = [d[1][0]];
  return d;
}
function bloquesDe(plantilla) {
  return (PLANTILLAS[plantilla] || PLANTILLAS.desarrollo).bloques.map((b, i) => ({ id: "B" + (i + 1), nombre: b.n, tareas: b.t.map((t) => ({ t, hecho: false, fecha: "" })) }));
}

/* ═══════════ CLIENTES ═══════════ */
const DEF_CLI = [
  [["nombre", "Contacto"], ["empresa", "Empresa"]],
  [["email", "Correo", "email"], ["whatsapp", "WhatsApp", "tel"]],
  [["pais", "País / ciudad"], ["region", "Mercado", "select", [["usa", "Miami / USA"], ["caribe", "El Caribe"], ["latam", "Latinoamérica"]]]],
  [["sector", "Sector"], ["web", "Web / dominio"]],
  ["correoMaestro", "Correo maestro del proyecto (para GitHub, Firebase, dominio, Resend)", "email"],
  ["cuentas", "Cuentas creadas (solo nombres, NUNCA contraseñas)", "textarea"],
  ["notas", "Notas", "textarea"]
];
function clientes() {
  const q = UI.q.toLowerCase();
  const lista = D.clientes.filter((c) => !q || JSON.stringify(c).toLowerCase().includes(q));
  return `<div class="head"><div><h1>Clientes</h1><p>${D.clientes.length} en total</p></div>
    <div class="acts"><input class="search" placeholder="Buscar…" value="${esc(UI.q)}" oninput="JD.buscar(this.value)"><button class="btn lime" onclick="JD.nuevoCliente()">+ Cliente</button></div></div>
  ${lista.length ? `<div class="list">${lista.map((c) => {
    const ps = D.proyectos.filter((p) => p.clienteId === c.id);
    const deuda = D.facturas.filter((f) => f.clienteId === c.id && f.estado !== "pagada").reduce((a, f) => a + (f.total || 0) - (f.pagado || 0), 0);
    return `<div class="item"><div class="item-top"><div><h3>${esc(c.empresa || c.nombre)}</h3><div class="meta">${esc(c.nombre || "")} · ${esc(c.email || "")} · ${esc(c.whatsapp || "")}</div></div>${deuda ? `<span class="pill pendiente">Debe ${money(deuda)}</span>` : ""}</div>
    <div class="chips-mini">${ps.map((p) => `<span class="pill ${p.estado}" onclick="JD.verProyecto('${p.id}')" style="cursor:pointer">${esc(p.nombre)}</span>`).join("") || `<span class="meta">Sin proyectos</span>`}</div>
    ${c.correoMaestro ? `<div class="meta">Correo maestro: ${esc(c.correoMaestro)}</div>` : ""}
    <div class="acts"><button class="btn sm" onclick="JD.editarCliente('${c.id}')">Editar</button>${c.whatsapp ? `<a class="btn sm" target="_blank" href="https://wa.me/${String(c.whatsapp).replace(/\D/g, "")}">WhatsApp</a>` : ""}<button class="btn sm" onclick="JD.nuevoProyecto('${c.id}')">+ Proyecto</button><button class="btn sm" onclick="JD.nuevaFactura('${c.id}')">+ Factura</button></div></div>`;
  }).join("")}</div>` : `<div class="empty">Sin clientes todavía.</div>`}`;
}

/* ═══════════ FACTURAS ═══════════ */
function facturas() {
  const f = UI.factFiltro;
  const lista = D.facturas.filter((x) => f === "todas" || x.estado === f);
  return `<div class="head"><div><h1>Facturas</h1><p>Anticipo 50% al iniciar, 50% al entregar.</p></div><div class="acts"><button class="btn lime" onclick="JD.nuevaFactura()">+ Factura</button></div></div>
  <div class="filters">${[["todas", "Todas"], ...ESTADOS_FACT].map(([k, l]) => `<button class="${f === k ? "on" : ""}" onclick="JD.ui('factFiltro','${k}')">${l}</button>`).join("")}</div>
  ${lista.length ? `<div class="tablewrap"><table><thead><tr><th>N.º</th><th>Cliente</th><th>Fecha</th><th>Total</th><th>Pagado</th><th>Estado</th><th></th></tr></thead><tbody>
  ${lista.map((x) => `<tr><td>${esc(x.numero)}</td><td>${esc(x.cliente)}</td><td>${fecha(x.fecha)}</td><td>${money(x.total)}</td><td>${money(x.pagado)}</td>
  <td><span class="pill ${x.estado}">${label(ESTADOS_FACT, x.estado)}</span></td>
  <td style="white-space:nowrap"><button class="btn sm" onclick="JD.editarFactura('${x.id}')">Editar</button> <button class="btn sm" onclick="JD.imprimir('${x.id}')">PDF</button></td></tr>`).join("")}
  </tbody></table></div>` : `<div class="empty">Sin facturas.</div>`}`;
}
function siguienteNumero() {
  const n = D.facturas.map((f) => parseInt(String(f.numero || "").replace(/\D/g, ""), 10) || 0);
  return "JD-" + String((n.length ? Math.max(...n) : 0) + 1).padStart(4, "0");
}
function formFactura(v, guardar) {
  const items = v.items?.length ? v.items : [{ d: "", cant: 1, precio: 0 }];
  const linea = (it) => `<div class="line"><input placeholder="Concepto" value="${esc(it.d)}" data-l="d"><input type="number" value="${it.cant ?? 1}" data-l="cant" step="any"><input type="number" value="${it.precio ?? 0}" data-l="precio" step="any"><button type="button" class="btn sm" onclick="this.parentNode.remove()">✕</button></div>`;
  modal(v.id ? `Factura ${v.numero}` : "Nueva factura", `
    <form class="form" id="fForm">
      <div class="row"><label>Número<input name="numero" value="${esc(v.numero || siguienteNumero())}"></label>
      <label>Cliente<select name="clienteId"><option value="">—</option>${D.clientes.map((c) => `<option value="${c.id}" ${c.id === v.clienteId ? "selected" : ""}>${esc(c.empresa || c.nombre)}</option>`).join("")}</select></label></div>
      <div class="row"><label>Fecha<input type="date" name="fecha" value="${esc(v.fecha || hoy())}"></label><label>Vence<input type="date" name="vence" value="${esc(v.vence || "")}"></label></div>
      <label>Conceptos (descripción · cant. · precio)</label><div class="lines" id="lines">${items.map(linea).join("")}</div>
      <button type="button" class="btn sm" id="addLine" style="justify-self:start">+ Línea</button>
      <div class="row"><label>Descuento (USD)<input type="number" name="descuento" value="${v.descuento || 0}" step="any"></label><label>Pagado hasta ahora (USD)<input type="number" name="pagado" value="${v.pagado || 0}" step="any"></label></div>
      <div class="row"><label>Estado<select name="estado">${ESTADOS_FACT.map(([k, l]) => `<option value="${k}" ${k === (v.estado || "pendiente") ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      <label>Proyecto<select name="proyectoId"><option value="">—</option>${D.proyectos.map((p) => `<option value="${p.id}" ${p.id === v.proyectoId ? "selected" : ""}>${esc(p.nombre)}</option>`).join("")}</select></label></div>
      <label>Notas / métodos de pago<textarea name="notas">${esc(v.notas ?? "Pago 50% para iniciar y 50% contra entrega.")}</textarea></label>
      <p class="price" id="fTot"></p>
      <div class="form-acts">${v.id ? `<button type="button" class="btn red" id="fDel">Borrar</button>` : ""}<button type="button" class="btn" data-close>Cancelar</button><button class="btn lime">Guardar</button></div>
    </form>`, (b) => {
    const form = $("#fForm", b);
    const leer = () => {
      const its = $$(".line", form).map((l) => ({ d: $("[data-l=d]", l).value.trim(), cant: +$("[data-l=cant]", l).value || 0, precio: +$("[data-l=precio]", l).value || 0 })).filter((i) => i.d || i.precio);
      const sub = its.reduce((a, i) => a + i.cant * i.precio, 0), descu = +form.descuento.value || 0;
      return { its, sub, total: Math.max(0, sub - descu) };
    };
    const tot = () => { const r = leer(); $("#fTot", b).textContent = `Total ${money(r.total)} · Anticipo 50%: ${money(r.total / 2)}`; };
    form.addEventListener("input", tot); tot();
    $("#addLine", b).onclick = () => { $("#lines", b).insertAdjacentHTML("beforeend", linea({ d: "", cant: 1, precio: 0 })); };
    $("#fDel", b)?.addEventListener("click", async () => { if (confirm("¿Borrar factura?")) { await seguro(() => del("facturas", v.id), "Borrada"); cerrarModal(); } });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const r = leer(), cli = D.clientes.find((c) => c.id === form.clienteId.value);
      const data = { numero: form.numero.value.trim(), clienteId: form.clienteId.value, cliente: cli ? cli.empresa || cli.nombre : (v.cliente || ""), clienteEmail: cli?.email || v.clienteEmail || "",
        fecha: form.fecha.value, vence: form.vence.value, items: r.its, subtotal: r.sub, descuento: +form.descuento.value || 0, total: r.total,
        pagado: +form.pagado.value || 0, estado: form.estado.value, proyectoId: form.proyectoId.value, notas: form.notas.value };
      if (data.pagado >= data.total && data.total > 0) data.estado = "pagada";
      await seguro(() => guardar(data), "Factura guardada ✓"); cerrarModal();
    });
  });
}
function imprimirFactura(x) {
  const w = open("", "_blank"); if (!w) return toast("Permite ventanas emergentes para generar el PDF");
  const s = CFG.site;
  w.document.write(`<!doctype html><html><head><title>${esc(x.numero)}</title><link href="https://fonts.googleapis.com/css2?family=Albert+Sans:wght@400;700&display=swap" rel="stylesheet">
  <style>body{font-family:'Albert Sans',sans-serif;color:#000;max-width:760px;margin:30px auto;padding:0 20px}h1{font-size:40px;margin:0}table{width:100%;border-collapse:collapse;margin:24px 0}td,th{padding:10px;border-bottom:1px solid #ddd;text-align:left}th{font-size:12px;text-transform:uppercase;color:#666}.r{text-align:right}.top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:4px solid #C7EF00;padding-bottom:20px}.tot{font-size:22px;font-weight:700}.box{background:#f4f4f4;padding:14px;border-radius:10px;font-size:14px;white-space:pre-wrap}@media print{button{display:none}}</style></head><body>
  <div class="top"><div><h1>Factura</h1><p>${esc(x.numero)} · ${fecha(x.fecha)}${x.vence ? " · vence " + fecha(x.vence) : ""}</p></div><div class="r"><b>Januel Design</b><br>${esc(s.email)}<br>+${esc(s.whatsapp)}</div></div>
  <p><b>Para:</b> ${esc(x.cliente)}${x.clienteEmail ? "<br>" + esc(x.clienteEmail) : ""}</p>
  <table><tr><th>Concepto</th><th class="r">Cant.</th><th class="r">Precio</th><th class="r">Importe</th></tr>
  ${(x.items || []).map((i) => `<tr><td>${esc(i.d)}</td><td class="r">${i.cant}</td><td class="r">${money(i.precio)}</td><td class="r">${money(i.cant * i.precio)}</td></tr>`).join("")}
  ${x.descuento ? `<tr><td colspan="3" class="r">Descuento</td><td class="r">-${money(x.descuento)}</td></tr>` : ""}
  <tr><td colspan="3" class="r tot">Total</td><td class="r tot">${money(x.total)}</td></tr>
  <tr><td colspan="3" class="r">Pagado</td><td class="r">${money(x.pagado)}</td></tr>
  <tr><td colspan="3" class="r"><b>Saldo</b></td><td class="r"><b>${money((x.total || 0) - (x.pagado || 0))}</b></td></tr></table>
  ${x.notas ? `<div class="box">${esc(x.notas)}</div>` : ""}
  <p style="margin-top:30px"><button onclick="print()" style="padding:12px 20px;border-radius:99px;border:0;background:#C7EF00;font-weight:700;cursor:pointer">Guardar como PDF</button></p>
  </body></html>`);
  w.document.close();
}

/* ═══════════ AGENTES ═══════════ */
function briefingPM() {
  const t = tareasTodas(), h = hoy();
  const en7 = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const venc = t.filter((x) => !x.hecho && x.fecha && x.fecha < h);
  const semana = t.filter((x) => !x.hecho && x.fecha && x.fecha >= h && x.fecha <= en7);
  const sinFecha = t.filter((x) => !x.hecho && !x.fecha).length;
  const sinContactar = D.solicitudes.filter((s) => s.estado === "nueva" && s.creado?.toDate && Date.now() - s.creado.toDate() > 864e5);
  const standby = D.proyectos.filter((p) => p.estado === "standby");
  const factV = D.facturas.filter((f) => f.estado !== "pagada" && f.vence && f.vence < h);
  const L = [`📋 Briefing del Project Manager · ${new Date().toLocaleDateString("es")}`, ""];
  L.push(venc.length ? `🔴 ${venc.length} tareas vencidas:` : "✅ Sin tareas vencidas.");
  venc.slice(0, 10).forEach((x) => L.push(`   • ${x.t} — ${x.proyecto} (${fecha(x.fecha)})`));
  L.push("", semana.length ? `🟡 Para esta semana (${semana.length}):` : "🟢 Nada con fecha esta semana.");
  semana.slice(0, 10).forEach((x) => L.push(`   • ${x.t} — ${x.proyecto} (${fecha(x.fecha)})`));
  if (sinFecha) L.push("", `⚪ ${sinFecha} tareas abiertas sin fecha. Ponles fecha para que pueda vigilarlas.`);
  if (sinContactar.length) L.push("", `📨 ${sinContactar.length} solicitudes con más de 24 h sin contactar: ${sinContactar.map((s) => s.nombre).join(", ")}.`);
  if (factV.length) L.push("", `💸 Facturas vencidas: ${factV.map((f) => `${f.numero} ${f.cliente} ${money(f.total - (f.pagado || 0))}`).join(" · ")}`);
  if (standby.length) L.push("", `⏸️ En stand by: ${standby.map((p) => p.nombre).join(", ")}. ¿Reactivamos alguno?`);
  return L.join("\n");
}
function agentes() {
  const sub = UI.agSub;
  const tabs = `<div class="subtabs">${[["pm", "Project Manager"], ["mkt", "Marketing"], ["social", "Social Media"]].map(([k, l]) => `<button class="${sub === k ? "on" : ""}" onclick="JD.ui('agSub','${k}')">${l}</button>`).join("")}</div>`;
  let body = "";
  if (sub === "pm") {
    body = `<div class="agent"><h3><span class="av">PM</span>Project Manager</h3><p class="muted">Revisa proyectos, tareas, solicitudes y cobros, y te dice qué atender primero. Copia el briefing y pégalo en WhatsApp o en Claude para planificar el día.</p>
      <div class="brief" id="brief">${esc(briefingPM())}</div><div class="acts" style="display:flex;gap:8px"><button class="btn lime" onclick="JD.copiar('brief')">Copiar briefing</button><button class="btn" onclick="JD.pintar()">Actualizar</button></div></div>`;
  } else if (sub === "mkt") {
    const pl = CFG.agentes.plantilla || "Hola {nombre} 👋 Soy Januel, de Januel Design. Trabajo con empresas de {sector} en Miami y Latinoamérica creando webs, catálogos de pedido y apps con panel admin. Te armé una demo de cómo se vería para {empresa}, ¿te la muestro en 10 min esta semana?";
    const est = [["por", "Por contactar"], ["contactado", "Contactado"], ["respondio", "Respondió"], ["demo", "Demo agendada"], ["cliente", "Cliente"], ["no", "No interesado"]];
    body = `<div class="agent"><h3><span class="av">MK</span>Marketing · prospección por WhatsApp</h3>
      <p class="muted">Sin presupuesto de Ads: mensajes 1 a 1 con propuesta de demo. Tú apruebas cada envío (así no te bloquean el número). Variables: {nombre} {empresa} {sector}</p>
      <textarea id="plantilla" rows="4">${esc(pl)}</textarea>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onclick="JD.guardarPlantilla()">Guardar plantilla</button><button class="btn" onclick="JD.importarProspectos()">Importar lista</button><button class="btn lime" onclick="JD.nuevoProspecto()">+ Prospecto</button></div></div>
      <h2 class="sec">Prospectos (${D.prospectos.length})</h2>
      <div class="filters">${est.map(([k, l]) => `<span class="pill">${l}: ${D.prospectos.filter((p) => (p.estado || "por") === k).length}</span>`).join("")}</div>
      ${D.prospectos.length ? `<div class="list">${D.prospectos.map((p) => `<div class="item"><div class="item-top"><div><h3>${esc(p.nombre)}${p.empresa ? " · " + esc(p.empresa) : ""}</h3><div class="meta">${esc(p.sector || "")} · ${esc(p.whatsapp || "")}${p.contactado ? " · último contacto " + fecha(p.contactado) : ""}</div></div>
        <select onchange="JD.estadoProsp('${p.id}',this.value)" style="width:auto;padding:6px 10px;font-size:13px">${est.map(([k, l]) => `<option value="${k}" ${k === (p.estado || "por") ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <div class="acts"><button class="btn sm lime" onclick="JD.enviarProsp('${p.id}')">Enviar por WhatsApp</button><button class="btn sm red" onclick="JD.borrar('prospectos','${p.id}')">Borrar</button></div></div>`).join("")}</div>` : `<div class="empty">Importa tu base de datos: una línea por contacto → nombre, empresa, sector, whatsapp</div>`}`;
  } else {
    const est = [["idea", "Idea"], ["guion", "Guion"], ["grabado", "Grabado / diseñado"], ["publicado", "Publicado"]];
    body = `<div class="agent"><h3><span class="av">SM</span>Social Media · contenido educativo</h3>
      <p class="muted">Calendario para Instagram, TikTok y Facebook. Los guiones y videos los desarrollamos juntos en Claude; aquí llevas el control.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn lime" onclick="JD.nuevoPost()">+ Contenido</button>${!D.contenido.length ? `<button class="btn" onclick="JD.cargarIdeas()">Cargar 12 ideas iniciales</button>` : ""}</div></div>
      <div class="kanban" style="margin-top:16px">${est.map(([k, l]) => {
        const ps = D.contenido.filter((c) => (c.estado || "idea") === k).sort((a, b) => (a.fecha || "9").localeCompare(b.fecha || "9"));
        return `<div class="col"><h3>${l}<span>${ps.length}</span></h3>${ps.map((c) => `<div class="pcard" onclick="JD.editarPost('${c.id}')"><h4>${esc(c.titulo)}</h4><div class="chips-mini"><span class="pill">${esc(c.formato || "")}</span><span class="pill">${esc(c.pilar || "")}</span></div><div class="meta"><span>${esc(c.redes || "")}</span><span>${c.fecha ? fecha(c.fecha) : ""}</span></div></div>`).join("")}</div>`;
      }).join("")}</div>`;
  }
  return `<div class="head"><div><h1>Agentes</h1><p>Tu equipo: PM, Marketing y Social Media. Tú diriges, ellos ordenan.</p></div></div>${tabs}${body}`;
}
const DEF_POST = [
  ["titulo", "Tema / título"],
  [["pilar", "Pilar", "select", [["Educativo", "Educativo"], ["Caso de éxito", "Caso de éxito"], ["Detrás de cámara", "Detrás de cámara"], ["Oferta", "Oferta / demo"]]], ["formato", "Formato", "select", [["Reel", "Reel / TikTok"], ["Carrusel", "Carrusel"], ["Story", "Story"], ["Post", "Post"]]]],
  [["redes", "Redes"], ["fecha", "Fecha de publicación", "date"]],
  ["estado", "Estado", "select", [["idea", "Idea"], ["guion", "Guion"], ["grabado", "Grabado / diseñado"], ["publicado", "Publicado"]]],
  ["guion", "Guion / notas / copy", "textarea"]
];
const DEF_PROSP = [[["nombre", "Nombre"], ["empresa", "Empresa"]], [["sector", "Sector"], ["whatsapp", "WhatsApp", "tel"]], ["notas", "Notas", "textarea"]];

/* ═══════════ WEB (contenido editable) ═══════════ */
function web() {
  const sub = UI.webSub;
  const tabs = `<div class="subtabs">${[["textos", "Textos y contacto"], ["precios", "Precios"], ["terminos", "Términos"], ["portafolio", "Portafolio"]].map(([k, l]) => `<button class="${sub === k ? "on" : ""}" onclick="JD.ui('webSub','${k}')">${l}</button>`).join("")}</div>`;
  let body = "";
  if (sub === "textos") {
    const s = CFG.site, r = s.redes || {};
    body = `<form class="form card" id="siteForm">
      <label>Etiqueta superior<input name="heroKicker" value="${esc(s.heroKicker)}"></label>
      <label>Título principal (la última palabra sale en verde)<textarea name="heroTitulo" rows="2">${esc(s.heroTitulo)}</textarea></label>
      <label>Subtítulo<textarea name="heroSub">${esc(s.heroSub)}</textarea></label>
      <label>Texto del botón<input name="ctaTexto" value="${esc(s.ctaTexto)}"></label>
      <div class="row"><label>Correo<input name="email" value="${esc(s.email)}"></label><label>WhatsApp (solo números, con código de país)<input name="whatsapp" value="${esc(s.whatsapp)}"></label></div>
      <div class="row"><label>Instagram<input name="r_instagram" value="${esc(r.instagram || "")}"></label><label>TikTok<input name="r_tiktok" value="${esc(r.tiktok || "")}"></label></div>
      <div class="row"><label>Facebook<input name="r_facebook" value="${esc(r.facebook || "")}"></label><label>LinkedIn<input name="r_linkedin" value="${esc(r.linkedin || "")}"></label></div>
      <label>Behance<input name="r_behance" value="${esc(r.behance || "")}"></label>
      <label>Nosotros · título<input name="aboutTitulo" value="${esc(s.aboutTitulo)}"></label>
      <label>Nosotros · texto<textarea name="aboutTexto" rows="5">${esc(s.aboutTexto)}</textarea></label>
      <label>Cifras (una por línea: número | texto)<textarea name="stats" rows="3">${esc((s.aboutStats || []).map((x) => x.n + " | " + x.t).join("\n"))}</textarea></label>
      <div class="form-acts"><button class="btn lime">Publicar cambios</button></div></form>`;
  } else if (sub === "precios") {
    const p = CFG.precios;
    body = `<div class="card form"><label style="flex-direction:row;display:flex;gap:10px;align-items:center;color:#fff"><input type="checkbox" id="verPrecios" ${p.mostrarPrecios ? "checked" : ""}> Mostrar precios en la web (si está apagado, el cliente solo ve el % de descuento y tú recibes el estimado aquí)</label></div>
      <p class="muted">Precios en USD. Miami = EE. UU. · Caribe (si lo dejas vacío usa el de LatAm) · LatAm = Latinoamérica.</p>
      ${p.pasos.map((paso, pi) => `<h2 class="sec">${esc(paso.kicker)} · ${esc(paso.titulo)}</h2>
      <div class="tablewrap"><table><thead><tr><th>Servicio</th><th>Descripción</th><th>Miami</th><th>Caribe</th><th>LatAm</th></tr></thead><tbody>
      ${paso.opciones.map((o, oi) => `<tr><td><input data-p="${pi}" data-o="${oi}" data-k="nombre" value="${esc(o.nombre)}"></td><td><textarea data-p="${pi}" data-o="${oi}" data-k="desc" rows="2">${esc(o.desc)}</textarea></td>
      <td><input type="number" data-p="${pi}" data-o="${oi}" data-k="usa" value="${o.usa}"></td><td><input type="number" data-p="${pi}" data-o="${oi}" data-k="caribe" value="${o.caribe ?? ""}" placeholder="${o.latam}"></td><td><input type="number" data-p="${pi}" data-o="${oi}" data-k="latam" value="${o.latam}"></td></tr>`).join("")}
      </tbody></table></div>`).join("")}
      <h2 class="sec">Descuentos por combo y anticipo</h2>
      <div class="card form"><div class="row">${p.descuentos.map((d, i) => `<label>${d.areas} áreas → % descuento<input type="number" data-d="${i}" value="${d.pct}"></label>`).join("")}</div>
      <label>Anticipo %<input type="number" id="anticipo" value="${p.anticipoPct}"></label></div>
      <div class="form-acts"><button class="btn" onclick="JD.resetPrecios()">Restaurar precios iniciales</button><button class="btn lime" onclick="JD.guardarPrecios()">Publicar precios</button></div>`;
  } else if (sub === "terminos") {
    const t = CFG.terminos;
    body = `<div class="form card"><label>Título<input id="tTit" value="${esc(t.titulo)}"></label><label>Intro<textarea id="tIntro">${esc(t.intro)}</textarea></label>
      <div id="clauses" class="form">${t.clausulas.map((c) => `<div class="card form clause"><input value="${esc(c.t)}" data-c="t"><textarea data-c="d">${esc(c.d)}</textarea><button type="button" class="btn sm red" style="justify-self:start" onclick="this.parentNode.remove()">Quitar</button></div>`).join("")}</div>
      <div class="form-acts"><button class="btn" onclick="JD.addClausula()">+ Cláusula</button><button class="btn lime" onclick="JD.guardarTerminos()">Publicar términos</button></div></div>`;
  } else {
    body = `<div class="head"><p class="muted">Se muestra en la pestaña Portafolio de la web, en este orden.</p><div class="acts">${!D.portafolio.length ? `<button class="btn" onclick="JD.importarPortafolio()">Importar portafolio actual</button>` : ""}<button class="btn lime" onclick="JD.nuevoPF()">+ Proyecto</button></div></div>
      ${D.portafolio.length ? `<div class="list">${D.portafolio.map((p) => `<div class="item"><div class="item-top"><div style="display:flex;gap:12px;align-items:center;min-width:0">${p.imagen || p.logo ? `<img src="${esc(p.imagen || p.logo)}" style="width:56px;height:42px;object-fit:contain;background:#111;border-radius:8px;flex:none">` : ""}<div style="min-width:0"><h3>${esc(p.titulo)}</h3><div class="meta">${esc(p.cat)} · orden ${p.orden}${p.visible === false ? " · oculto" : ""}</div></div></div></div>
        <div class="acts"><button class="btn sm" onclick="JD.editarPF('${p.id}')">Editar</button><button class="btn sm red" onclick="JD.borrar('portafolio','${p.id}')">Borrar</button></div></div>`).join("")}</div>` : `<div class="empty">La web está mostrando el portafolio por defecto. Impórtalo para poder editarlo y subir fotos.</div>`}`;
  }
  setTimeout(() => {
    $("#siteForm")?.addEventListener("submit", (e) => {
      e.preventDefault(); const f = e.target;
      const data = { heroKicker: f.heroKicker.value, heroTitulo: f.heroTitulo.value, heroSub: f.heroSub.value, ctaTexto: f.ctaTexto.value, email: f.email.value.trim(), whatsapp: f.whatsapp.value.replace(/\D/g, ""),
        redes: { instagram: f.r_instagram.value, tiktok: f.r_tiktok.value, facebook: f.r_facebook.value, linkedin: f.r_linkedin.value, behance: f.r_behance.value },
        aboutTitulo: f.aboutTitulo.value, aboutTexto: f.aboutTexto.value,
        aboutStats: f.stats.value.split("\n").map((l) => l.split("|")).filter((x) => x[0]?.trim()).map(([n, t]) => ({ n: n.trim(), t: (t || "").trim() })) };
      seguro(() => setCfg("site", data), "Web actualizada ✓");
    });
  });
  return `<div class="head"><div><h1>Contenido de la web</h1><p>Lo que cambies aquí se ve en janueldesign.com al instante.</p></div></div>${tabs}${body}`;
}
const DEF_PF = [
  [["titulo", "Nombre del proyecto"], ["cat", "Categoría (Apps, Web, Marca, POP, Ads…)"]],
  ["resumen", "Resumen / resultado", "textarea"],
  [["tagsTxt", "Etiquetas (separadas por coma)"], ["link", "Enlace (opcional)", "url"]],
  [["logo", "Logo (URL o ruta img/…)"], ["imagen", "Imagen de portada (URL)"]],
  [["orden", "Orden", "number"], ["visible", "Visible", "select", [["si", "Sí"], ["no", "No"]]]]
];
function editarPF(p = {}) {
  const v = { ...p, tagsTxt: (p.tags || []).join(", "), visible: p.visible === false ? "no" : "si", orden: p.orden ?? D.portafolio.length + 1 };
  modal(p.id ? "Editar proyecto" : "Nuevo proyecto", `<form class="form" id="pfForm">${campos(DEF_PF, v)}
    <label>…o sube una imagen de portada<input type="file" accept="image/*" id="pfFile"></label><p class="muted" id="pfUp"></p>
    <div class="form-acts"><button type="button" class="btn" data-close>Cancelar</button><button class="btn lime">Guardar</button></div></form>`, (b) => {
    $("#pfFile", b).addEventListener("change", async (e) => {
      const file = e.target.files[0]; if (!file) return;
      $("#pfUp", b).textContent = "Subiendo…";
      try {
        const S = await fbStorage();
        const r = S.ref(S.storage, `portafolio/${Date.now()}-${file.name.replace(/[^\w.]/g, "_")}`);
        await S.uploadBytes(r, file, { contentType: file.type });
        $("#pfForm", b).imagen.value = await S.getDownloadURL(r);
        $("#pfUp", b).textContent = "Imagen subida ✓";
      } catch (err) { $("#pfUp", b).textContent = "No se pudo subir: " + (err.code || err.message); }
    });
    $("#pfForm", b).addEventListener("submit", async (e) => {
      e.preventDefault();
      const d = leerForm(e.target, DEF_PF);
      const data = { titulo: d.titulo, cat: d.cat, resumen: d.resumen, tags: d.tagsTxt.split(",").map((t) => t.trim()).filter(Boolean), link: d.link, logo: d.logo, imagen: d.imagen, orden: d.orden, visible: d.visible !== "no" };
      await seguro(() => (p.id ? upd("portafolio", p.id, data) : add("portafolio", data)), "Guardado ✓"); cerrarModal();
    });
  });
}

/* ═══════════ Proyecto detalle ═══════════ */
function verProyecto(id) {
  const p = D.proyectos.find((x) => x.id === id); if (!p) return;
  const bloques = p.bloques || [];
  modal(p.nombre, `
    <div class="chips-mini" style="margin-bottom:12px"><span class="pill ${p.estado}">${label(ESTADOS_PROY, p.estado)}</span><span class="pill">${esc(p.cliente || "Sin cliente")}</span>${p.fechaLimite ? `<span class="pill ${vencida(p.fechaLimite) && p.estado !== "entregado" ? "vencida" : ""}">Entrega ${fecha(p.fechaLimite)}</span>` : ""}${p.valor ? `<span class="pill">${money(p.valor)}</span>` : ""}</div>
    <div class="bar" style="margin-bottom:14px"><i style="width:${progreso(p)}%"></i></div>
    ${p.notas ? `<p class="muted" style="white-space:pre-wrap">${esc(p.notas)}</p>` : ""}
    <div class="blocks" id="blocks">${bloques.map((b, bi) => {
      const hechas = (b.tareas || []).filter((t) => t.hecho).length;
      return `<div class="blk"><div class="blk-h" onclick="this.nextElementSibling.hidden=!this.nextElementSibling.hidden"><span>${hechas === (b.tareas || []).length && hechas ? "✅" : "◻️"}</span><b>${esc(b.id)} · ${esc(b.nombre)}</b><small>${hechas}/${(b.tareas || []).length}</small></div>
      <div class="blk-b" ${hechas === (b.tareas || []).length && hechas ? "hidden" : ""}>${(b.tareas || []).map((t, ti) => `<div class="task ${t.hecho ? "done" : ""}"><input type="checkbox" ${t.hecho ? "checked" : ""} data-chk="${bi}.${ti}"><span>${esc(t.t)}</span><span style="display:flex;gap:4px;align-items:center"><input type="date" value="${esc(t.fecha || "")}" data-fec="${bi}.${ti}" class="${!t.hecho && vencida(t.fecha) ? "late" : ""}"><button class="del" data-del="${bi}.${ti}">✕</button></span></div>`).join("")}
      <div class="addtask"><input placeholder="Nueva tarea…" data-new="${bi}"><button class="btn sm" data-add="${bi}">+</button></div></div></div>`;
    }).join("")}</div>
    <div class="form-acts" style="margin-top:16px"><button class="btn red" id="pDel">Borrar</button><button class="btn" id="pBlk">+ Bloque</button><button class="btn" id="pFac">Crear factura</button><button class="btn lime" id="pEdit">Editar datos</button></div>`, (b) => {
    const guardar = (nb) => seguro(() => upd("proyectos", id, { bloques: nb }));
    const copia = () => JSON.parse(JSON.stringify(bloques));
    b.addEventListener("change", (e) => {
      const nb = copia();
      if (e.target.dataset.chk) { const [i, j] = e.target.dataset.chk.split("."); nb[i].tareas[j].hecho = e.target.checked; e.target.closest(".task").classList.toggle("done", e.target.checked); }
      else if (e.target.dataset.fec) { const [i, j] = e.target.dataset.fec.split("."); nb[i].tareas[j].fecha = e.target.value; }
      else return;
      bloques.splice(0, bloques.length, ...nb); guardar(nb);
    });
    const agregar = (bi) => {
      const inp = $(`[data-new="${bi}"]`, b); const t = inp.value.trim(); if (!t) return;
      const nb = copia(); nb[bi].tareas = [...(nb[bi].tareas || []), { t, hecho: false, fecha: "" }];
      guardar(nb).then(() => setTimeout(() => verProyecto(id), 300));
    };
    b.addEventListener("click", (e) => {
      if (e.target.dataset.add != null) agregar(e.target.dataset.add);
      if (e.target.dataset.del) { const [i, j] = e.target.dataset.del.split("."); const nb = copia(); nb[i].tareas.splice(j, 1); guardar(nb).then(() => setTimeout(() => verProyecto(id), 300)); }
    });
    b.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.dataset.new != null) { e.preventDefault(); agregar(e.target.dataset.new); } });
    $("#pEdit", b).onclick = () => JD.editarProyecto(id);
    $("#pFac", b).onclick = () => formFactura({ clienteId: p.clienteId, cliente: p.cliente, proyectoId: id, items: [{ d: p.nombre + " · anticipo 50%", cant: 1, precio: (p.valor || 0) / 2 }] }, (d) => add("facturas", d));
    $("#pBlk", b).onclick = () => { const n = prompt("Nombre del bloque"); if (!n) return; const nb = copia(); nb.push({ id: "B" + (nb.length + 1), nombre: n, tareas: [] }); guardar(nb).then(() => setTimeout(() => verProyecto(id), 300)); };
    $("#pDel", b).onclick = async () => { if (confirm(`¿Borrar "${p.nombre}"?`)) { await seguro(() => del("proyectos", id), "Borrado"); cerrarModal(); } };
  });
}

/* ═══════════ Acciones globales ═══════════ */
const JD = window.JD = {
  pintar,
  ui(k, v) { UI[k] = v; pintar(); },
  buscar(v) { UI.q = v; clearTimeout(JD._t); JD._t = setTimeout(() => { const pos = v.length; document.activeElement.blur(); pintar(); const i = $(".search"); if (i) { i.focus(); i.setSelectionRange(pos, pos); } }, 300); },
  borrar(c, id) { if (confirm("¿Seguro que quieres borrar esto?")) seguro(() => del(c, id), "Borrado"); },
  copiar(id) { navigator.clipboard?.writeText($("#" + id).textContent).then(() => toast("Copiado ✓")); },
  estadoSol(id, estado, soloSiNueva) {
    const s = D.solicitudes.find((x) => x.id === id);
    if (soloSiNueva && s?.estado !== "nueva") return;
    seguro(() => upd("solicitudes", id, { estado }), "Estado actualizado");
  },

  async convertir(id) {
    const s = D.solicitudes.find((x) => x.id === id); if (!s) return;
    if (!confirm(`Crear cliente, proyecto y factura de anticipo para ${s.nombre}?`)) return;
    await seguro(async () => {
      let cli = D.clientes.find((c) => c.email && c.email === s.email);
      let cid = cli?.id;
      if (!cid) cid = (await add("clientes", { nombre: s.nombre, empresa: s.empresa, email: s.email, whatsapp: s.whatsapp, pais: s.pais, region: s.region, notas: s.mensaje || "" })).id;
      const pasos = new Set((s.items || []).map((i) => i.paso));
      const plantilla = pasos.has("desarrollo") || pasos.has("whatsapp") ? "desarrollo" : pasos.has("diseno") ? "diseno" : "ads";
      const bloques = bloquesDe(plantilla);
      bloques[0].tareas.unshift(...(s.items || []).map((i) => ({ t: "Alcance: " + i.nombre, hecho: false, fecha: "" })));
      const nombre = `${s.empresa || s.nombre} · ${(s.items || []).map((i) => i.nombre).slice(0, 2).join(" + ")}`;
      const pref = await add("proyectos", { nombre, clienteId: cid, cliente: s.empresa || s.nombre, estado: "brief", prioridad: "media", plantilla, bloques, valor: s.total || 0, mensual: s.mensual || 0, fechaInicio: hoy(), fechaLimite: "", color: "#c7ef00", notas: s.mensaje || "", solicitudId: id });
      const items = (s.items || []).filter((i) => !i.mensual).map((i) => ({ d: i.nombre, cant: 1, precio: i.precio }));
      await add("facturas", { numero: siguienteNumero(), clienteId: cid, cliente: s.empresa || s.nombre, clienteEmail: s.email, proyectoId: pref.id, fecha: hoy(), vence: "", items, subtotal: s.subtotal || 0, descuento: s.descuento || 0, total: s.total || 0, pagado: 0, estado: "pendiente", notas: `Pago ${CFG.precios.anticipoPct || 50}% para iniciar (${money(s.anticipo)}) y el resto contra entrega.` });
      await upd("solicitudes", id, { estado: "ganada", clienteId: cid, proyectoId: pref.id });
    }, "Cliente, proyecto y factura creados ✓");
  },

  nuevoProyecto(clienteId = "") {
    editor("Nuevo proyecto", defsProy(true), { clienteId, estado: "brief", prioridad: "media", plantilla: "desarrollo", fechaInicio: hoy(), color: "#c7ef00" }, async (d) => {
      const cli = D.clientes.find((c) => c.id === d.clienteId);
      await add("proyectos", { ...d, cliente: cli ? cli.empresa || cli.nombre : "", bloques: bloquesDe(d.plantilla) });
    });
  },
  editarProyecto(id) {
    const p = D.proyectos.find((x) => x.id === id);
    editor("Editar proyecto", defsProy(false), p, async (d) => {
      const cli = D.clientes.find((c) => c.id === d.clienteId);
      await upd("proyectos", id, { ...d, cliente: cli ? cli.empresa || cli.nombre : p.cliente || "" });
    });
  },
  verProyecto,
  nuevoCliente() { editor("Nuevo cliente", DEF_CLI, { region: "usa" }, (d) => add("clientes", d)); },
  editarCliente(id) {
    const c = D.clientes.find((x) => x.id === id);
    editor("Editar cliente", DEF_CLI, c, (d) => upd("clientes", id, d), `<button type="button" class="btn red" onclick="JD.borrar('clientes','${id}')">Borrar</button>`);
  },
  nuevaFactura(clienteId = "") { formFactura({ clienteId }, (d) => add("facturas", d)); },
  editarFactura(id) { const f = D.facturas.find((x) => x.id === id); formFactura(f, (d) => upd("facturas", id, d)); },
  imprimir(id) { imprimirFactura(D.facturas.find((x) => x.id === id)); },

  // Agentes
  guardarPlantilla() { seguro(() => setCfg("agentes", { ...CFG.agentes, plantilla: $("#plantilla").value }), "Plantilla guardada ✓"); },
  nuevoProspecto() { editor("Nuevo prospecto", DEF_PROSP, {}, (d) => add("prospectos", { ...d, estado: "por" })); },
  importarProspectos() {
    modal("Importar prospectos", `<form class="form" id="impForm"><p class="muted">Pega una línea por contacto, separada por comas o tabulaciones (puedes copiar directo de Excel o Google Sheets):<br><code>nombre, empresa, sector, whatsapp</code></p><textarea name="txt" rows="10"></textarea><div class="form-acts"><button type="button" class="btn" data-close>Cancelar</button><button class="btn lime">Importar</button></div></form>`, (b) => {
      $("#impForm", b).addEventListener("submit", async (e) => {
        e.preventDefault();
        const filas = e.target.txt.value.split("\n").map((l) => l.split(/\t|,/).map((x) => x.trim())).filter((r) => r[0]);
        await seguro(async () => {
          for (let i = 0; i < filas.length; i += 400) {
            const batch = FS.writeBatch(DB);
            filas.slice(i, i + 400).forEach(([nombre, empresa = "", sector = "", whatsapp = ""]) => batch.set(FS.doc(FS.collection(DB, "prospectos")), { nombre, empresa, sector, whatsapp, estado: "por", creado: FS.serverTimestamp() }));
            await batch.commit();
          }
        }, `${filas.length} prospectos importados ✓`);
        cerrarModal();
      });
    });
  },
  estadoProsp(id, estado) { seguro(() => upd("prospectos", id, { estado })); },
  enviarProsp(id) {
    const p = D.prospectos.find((x) => x.id === id);
    const pl = $("#plantilla")?.value || CFG.agentes.plantilla || "";
    const txt = pl.replace(/{nombre}/g, (p.nombre || "").split(" ")[0]).replace(/{empresa}/g, p.empresa || "tu empresa").replace(/{sector}/g, p.sector || "tu sector");
    open(`https://wa.me/${String(p.whatsapp || "").replace(/\D/g, "")}?text=${encodeURIComponent(txt)}`, "_blank");
    seguro(() => upd("prospectos", id, { estado: p.estado === "por" || !p.estado ? "contactado" : p.estado, contactado: hoy() }));
  },
  nuevoPost() { editor("Nuevo contenido", DEF_POST, { estado: "idea", redes: "IG · TikTok · FB" }, (d) => add("contenido", d)); },
  editarPost(id) { const c = D.contenido.find((x) => x.id === id); editor("Contenido", DEF_POST, c, (d) => upd("contenido", id, d), `<button type="button" class="btn red" onclick="JD.borrar('contenido','${id}')">Borrar</button>`); },
  async cargarIdeas() {
    await seguro(async () => { const b = FS.writeBatch(DB); IDEAS_SOCIAL.forEach((x) => b.set(FS.doc(FS.collection(DB, "contenido")), { ...x, estado: "idea", redes: "IG · TikTok · FB", creado: FS.serverTimestamp() })); await b.commit(); }, "12 ideas cargadas ✓");
  },

  // Web
  guardarPrecios() {
    const p = JSON.parse(JSON.stringify(CFG.precios));
    $$("[data-p]").forEach((el) => { const o = p.pasos[el.dataset.p].opciones[el.dataset.o]; if (el.dataset.k === "caribe" && el.value === "") { delete o.caribe; return; } o[el.dataset.k] = el.type === "number" ? +el.value || 0 : el.value; });
    p.mostrarPrecios = $("#verPrecios").checked;
    $$("[data-d]").forEach((el) => (p.descuentos[el.dataset.d].pct = +el.value || 0));
    p.anticipoPct = +$("#anticipo").value || 50;
    seguro(() => setCfg("precios", p), "Precios publicados ✓");
  },
  resetPrecios() { if (confirm("¿Volver a los precios iniciales?")) seguro(() => setCfg("precios", DEFAULT_PRECIOS), "Restaurado"); },
  addClausula() { $("#clauses").insertAdjacentHTML("beforeend", `<div class="card form clause"><input placeholder="Título" data-c="t"><textarea placeholder="Texto" data-c="d"></textarea><button type="button" class="btn sm red" style="justify-self:start" onclick="this.parentNode.remove()">Quitar</button></div>`); },
  guardarTerminos() {
    const data = { titulo: $("#tTit").value, intro: $("#tIntro").value, clausulas: $$(".clause").map((c) => ({ t: $("[data-c=t]", c).value.trim(), d: $("[data-c=d]", c).value.trim() })).filter((c) => c.t) };
    seguro(() => setCfg("terminos", data), "Términos publicados ✓");
  },
  importarPortafolio() {
    seguro(async () => { const b = FS.writeBatch(DB); DEFAULT_PORTAFOLIO.forEach((p, i) => b.set(FS.doc(FS.collection(DB, "portafolio")), { ...p, orden: i + 1, visible: true })); await b.commit(); }, "Portafolio importado ✓");
  },
  nuevoPF() { editarPF(); },
  editarPF(id) { editarPF(D.portafolio.find((x) => x.id === id)); },

  // Carga inicial de los proyectos que ya llevas (MAVA, CPF, QuickSurfaces, 911 Closets)
  async cargarSeed() {
    if (!confirm("Esto crea tus clientes y proyectos actuales con las tareas pendientes. ¿Continuar?")) return;
    await seguro(async () => {
      for (const c of SEED) {
        const cid = (await add("clientes", c.cliente)).id;
        for (const p of c.proyectos) await add("proyectos", { ...p, clienteId: cid, cliente: c.cliente.empresa });
      }
    }, "Proyectos cargados ✓");
  }
};
