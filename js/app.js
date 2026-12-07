import { DEFAULT_SITE, DEFAULT_PRECIOS, DEFAULT_TERMINOS, DEFAULT_PORTAFOLIO } from "./config.js";
import { fb, leerConfig, money, esc } from "./firebase.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const fine = matchMedia("(pointer:fine)").matches;

let SITE = DEFAULT_SITE, PRECIOS = DEFAULT_PRECIOS, TERMS = DEFAULT_TERMINOS, PORTA = DEFAULT_PORTAFOLIO;

/* ───────── Contenido ───────── */
function pintarSitio() {
  $$("[data-bind]").forEach((el) => {
    const v = SITE[el.dataset.bind];
    if (v == null) return;
    if (el.hasAttribute("data-split")) {
      el.innerHTML = String(v).split(" ").map((w, i) =>
        `<span class="w"><span style="animation-delay:${0.08 * i + 0.1}s">${esc(w)}</span></span>`).join(" ");
    } else el.textContent = v;
  });
  $("#aboutStats").innerHTML = (SITE.aboutStats || []).map((s) => `<div><b>${esc(s.n)}</b><span>${esc(s.t)}</span></div>`).join("");
  const r = SITE.redes || {};
  const items = [
    ["WhatsApp", `https://wa.me/${SITE.whatsapp}`, "wa"], ["Instagram", r.instagram], ["TikTok", r.tiktok],
    ["Facebook", r.facebook], ["LinkedIn", r.linkedin], ["Behance", r.behance], ["Correo", `mailto:${SITE.email}`]
  ].filter((x) => x[1]);
  $("#redesList").innerHTML = items.map(([n, u, c]) => `<a href="${esc(u)}" target="_blank" rel="noopener" class="${c || ""}">${n}<span>↗</span></a>`).join("");
  $("#yr").textContent = new Date().getFullYear();
}

function pintarTerminos() {
  $("#termsTitle").textContent = TERMS.titulo;
  $("#termsIntro").textContent = TERMS.intro;
  $("#termsList").innerHTML = TERMS.clausulas.map((c) => `<li><b>${esc(c.t)}</b><span>${esc(c.d)}</span></li>`).join("");
}

function pintarLogos() {
  const logos = PORTA.filter((p) => p.logo).map((p) => `<img src="${esc(p.logo)}" alt="${esc(p.titulo)}" loading="lazy">`).join("");
  $("#logosRow").innerHTML = logos + logos;
}

let filtro = "Todos";
function pintarPortafolio() {
  const cats = ["Todos", ...new Set(PORTA.map((p) => p.cat).filter(Boolean))];
  $("#pfChips").innerHTML = cats.map((c) => `<button class="chip ${c === filtro ? "on" : ""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");
  const lista = PORTA.filter((p) => filtro === "Todos" || p.cat === filtro);
  $("#pfGrid").innerHTML = lista.map((p, i) => `
    <article class="pf" style="animation-delay:${i * 0.05}s">
      ${p.link ? `<a href="${esc(p.link)}" target="_blank" rel="noopener">` : ""}
      <div class="pf-media">${p.imagen ? `<img class="cover" src="${esc(p.imagen)}" alt="${esc(p.titulo)}" loading="lazy">` : p.logo ? `<img class="logo" src="${esc(p.logo)}" alt="${esc(p.titulo)}" loading="lazy">` : ""}</div>
      <div class="pf-body"><h3>${esc(p.titulo)}</h3><p>${esc(p.resumen)}</p><div class="tags">${(p.tags || []).map((t) => `<span>${esc(t)}</span>`).join("")}</div></div>
      ${p.link ? "</a>" : ""}
    </article>`).join("");
}
$("#pfChips").addEventListener("click", (e) => {
  const b = e.target.closest(".chip"); if (!b) return;
  filtro = b.dataset.cat; pintarPortafolio();
});

/* ───────── Rutas y menú inferior ───────── */
const VIEWS = ["inicio", "portafolio", "nosotros", "cotizar"];
function ruta() {
  let v = location.hash.slice(1) || "inicio";
  if (v === "terminos") { abrir("#sheetTerms"); v = "inicio"; }
  if (!VIEWS.includes(v)) v = "inicio";
  $$(".view").forEach((s) => (s.hidden = s.dataset.view !== v));
  $$(".dock [data-nav]").forEach((a) => a.classList.toggle("on", a.dataset.nav === v));
  document.body.classList.toggle("in-wiz", v === "cotizar");
  $("#dock").classList.toggle("hide", v === "cotizar");
  window.scrollTo({ top: 0, behavior: "instant" });
  if (v === "cotizar") wizIniciar();
  observar();
}
addEventListener("hashchange", ruta);

/* ───────── Hojas (redes / términos) ───────── */
function abrir(sel) { $(sel).hidden = false; document.body.style.overflow = "hidden"; }
function cerrar(el) { el.hidden = true; document.body.style.overflow = ""; }
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-sheet='redes']")) abrir("#sheetRedes");
  if (e.target.closest("[data-open-terms]")) { e.preventDefault(); abrir("#sheetTerms"); }
  if (e.target.closest("[data-close]")) cerrar(e.target.closest(".sheet"));
});
addEventListener("keydown", (e) => { if (e.key === "Escape") $$(".sheet").forEach((s) => !s.hidden && cerrar(s)); });

/* ───────── Animaciones ───────── */
const io = new IntersectionObserver((ents) => ents.forEach((en) => {
  if (!en.isIntersecting) return;
  en.target.classList.add("in");
  const c = en.target.querySelector("[data-count]");
  if (c && !c.dataset.done) contar(c);
  io.unobserve(en.target);
}), { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
function observar() { $$(".view:not([hidden]) .reveal:not(.in)").forEach((el) => io.observe(el)); }
function contar(el) {
  el.dataset.done = 1;
  const fin = +el.dataset.count, t0 = performance.now(), dur = 1400;
  const paso = (t) => { const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(fin * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(paso); };
  requestAnimationFrame(paso);
}
if (fine) {
  const glow = $(".glow");
  addEventListener("pointermove", (e) => { glow.style.transform = `translate(calc(-50% + ${(e.clientX - innerWidth / 2) * 0.15}px), ${e.clientY * 0.25}px)`; }, { passive: true });
  document.addEventListener("pointermove", (e) => {
    const m = e.target.closest(".magnetic");
    $$(".magnetic").forEach((b) => { if (b !== m) b.style.transform = ""; });
    if (!m) return;
    const r = m.getBoundingClientRect();
    m.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.25}px)`;
  });
}

/* ═════════════ COTIZADOR ═════════════ */
const W = { i: 0, dir: 1, region: null, sel: {}, enviado: null };
let PASOS = [];
const stage = $("#wizStage");

function wizIniciar() {
  PASOS = ["intro", "region", ...PRECIOS.pasos.map((p) => p.id), "resumen", "datos", "done"];
  PRECIOS.pasos.forEach((p) => (W.sel[p.id] ||= []));
  if (W.enviado) W.i = PASOS.indexOf("done");
  render();
}

const VP = () => PRECIOS.mostrarPrecios === true; // ¿mostrar montos en la web?
function precioDe(o) { const r = W.region || "usa"; return +(o[r] ?? (r === "caribe" ? o.latam : o.usa) ?? 0); }

function calcular() {
  let unico = 0, mensual = 0, areas = 0; const items = [];
  PRECIOS.pasos.forEach((p) => {
    const ids = W.sel[p.id] || [];
    if (ids.length) areas++;
    ids.forEach((id) => {
      const o = p.opciones.find((x) => x.id === id); if (!o) return;
      const pr = precioDe(o);
      o.mensual ? (mensual += pr) : (unico += pr);
      items.push({ paso: p.id, pasoTitulo: p.kicker, id: o.id, nombre: o.nombre, precio: pr, mensual: !!o.mensual, desde: !!o.desde });
    });
  });
  const regla = [...PRECIOS.descuentos].sort((a, b) => b.areas - a.areas).find((d) => areas >= d.areas);
  const pct = regla ? regla.pct : 0;
  const descuento = Math.round(unico * pct / 100);
  const total = unico - descuento;
  const sig = [...PRECIOS.descuentos].sort((a, b) => a.areas - b.areas).find((d) => d.areas > areas);
  return { items, unico, mensual, areas, pct, descuento, total, anticipo: Math.round(total * (PRECIOS.anticipoPct || 50) / 100), sig };
}

let ultimoTotal = 0;
function pintarTotal() {
  const c = calcular(), b = $("#wizTotal");
  b.textContent = VP() ? money(c.total) : (c.items.length ? `${c.items.length} servicio${c.items.length > 1 ? "s" : ""}` : "Nada aún");
  if (c.total !== ultimoTotal || !VP()) { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); ultimoTotal = c.total; }
  $("#wizTotalLabel").textContent = VP() ? (c.pct ? `Tu estimado · -${c.pct}% combo` : "Tu estimado") : "Tu proyecto";
  $("#wizMensual").textContent = VP() ? (c.mensual ? `+ ${money(c.mensual)}/mes` : "") : (c.pct ? `${c.pct}% de descuento desbloqueado` : "");
  const u = $("#unlock");
  if (u) u.textContent = c.sig ? `🔓 Suma ${c.sig.areas - c.areas === 1 ? "1 área más" : (c.sig.areas - c.areas) + " áreas más"} y desbloquea ${c.sig.pct}% de descuento.` : `🎉 Desbloqueaste el ${c.pct}% de descuento máximo.`;
  return c;
}

function render() {
  const id = PASOS[W.i];
  const old = stage.firstElementChild;
  const dibujar = () => {
    stage.innerHTML = "";
    const el = document.createElement("div");
    el.className = "step" + (W.dir < 0 ? " back" : "");
    el.innerHTML = plantilla(id);
    stage.appendChild(el);
    $("#wizBar").style.width = `${(W.i / (PASOS.length - 1)) * 100}%`;
    $("#wizBack").disabled = W.i === 0 || id === "done";
    pie(id);
    pintarTotal();
    if (id === "datos") prepararForm();
    if (id === "done") confeti();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  if (old) { old.classList.add("out"); setTimeout(dibujar, 220); } else dibujar();
}

function pie(id) {
  const foot = $("#wizFoot"), next = $("#wizNext"), skip = $("#wizSkip");
  foot.hidden = id === "intro" || id === "done";
  const paso = PRECIOS.pasos.find((p) => p.id === id);
  skip.hidden = !paso;
  next.disabled = false;
  if (id === "region") { next.textContent = "Siguiente →"; next.disabled = !W.region; }
  else if (paso) { const tiene = (W.sel[id] || []).length; next.textContent = "Siguiente →"; next.disabled = !tiene; skip.hidden = !!tiene; skip.textContent = "Saltar"; }
  else if (id === "resumen") { next.textContent = "Continuar →"; next.disabled = !calcular().items.length; }
  else if (id === "datos") next.textContent = "Enviar solicitud ✓";
}

function plantilla(id) {
  if (id === "intro") return `
    <div class="intro">
      <p class="kicker">Cotizador</p>
      <h2 class="step-title">Arma tu proyecto en 2 minutos.</h2>
      <p class="step-sub">Elige lo que necesitas. Lo que no te interese, lo saltas. Mientras más combines, más descuento ganas. Al final te llega todo a tu correo.</p>
      <ul class="intro-list">
        <li><b>1</b>Web, app o catálogo</li><li><b>2</b>Agente de WhatsApp</li><li><b>3</b>Marca y material POP</li><li><b>4</b>Clientes con Meta Ads</li>
      </ul>
      <button class="btn-lime magnetic" data-go="next">Empezar <span class="arrow">→</span></button>
    </div>`;

  if (id === "region") return `
    <p class="kicker">Antes de empezar</p>
    <h2 class="step-title">¿Dónde está tu negocio?</h2>
    <p class="step-sub">Así preparamos la propuesta para tu mercado.</p>
    <div class="region">
      ${[["usa", "🇺🇸", "Miami · Estados Unidos", "Miami, South Florida y resto de EE. UU."], ["caribe", "🏝️", "El Caribe", "Puerto Rico, República Dominicana, Aruba, Curazao y más."], ["latam", "🌎", "Latinoamérica", "Venezuela, Colombia, Panamá, México y más."]].map(([k, f, n, d]) => `
      <button class="opt ${W.region === k ? "on" : ""}" data-region="${k}"><span class="flag">${f}</span><h4>${n}</h4><p>${d}</p><span class="check">✓</span></button>`).join("")}
    </div>`;

  const paso = PRECIOS.pasos.find((p) => p.id === id);
  if (paso) {
    const sel = W.sel[id] || [];
    return `
      <p class="kicker">${esc(paso.kicker)}</p>
      <h2 class="step-title">${esc(paso.titulo)}</h2>
      <p class="step-sub">${esc(paso.sub)}</p>
      <div class="opts ${paso.opciones.length > 2 ? "two" : "two"}">
        ${paso.opciones.map((o) => `
        <button class="opt ${sel.includes(o.id) ? "on" : ""}" data-opt="${esc(o.id)}" data-paso="${esc(id)}">
          ${o.destacado ? `<span class="badge">Más completo</span>` : ""}
          <h4>${esc(o.nombre)}</h4>
          ${VP() ? `<span class="price">${o.desde ? "<small>desde </small>" : ""}${money(precioDe(o))}${o.mensual ? "<small>/mes</small>" : ""}</span>` : o.mensual ? `<span class="price"><small>mensual</small></span>` : ""}
          <p>${esc(o.desc)}</p>
          <ul>${(o.incluye || []).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
          <span class="check">✓</span>
        </button>`).join("")}
      </div>
      <p class="unlock" id="unlock"></p>`;
  }

  if (id === "resumen") {
    const c = calcular();
    if (!c.items.length) return `
      <p class="kicker">Resumen</p><h2 class="step-title">Aún no elegiste nada.</h2>
      <div class="empty-sum">Vuelve atrás y marca al menos un servicio para ver tu estimado.</div>`;
    return `
      <p class="kicker">Resumen · ${{ latam: "Latinoamérica", caribe: "El Caribe" }[W.region] || "Miami / EE. UU."}</p>
      <h2 class="step-title">Esto es lo que vamos a construir.</h2>
      <div class="sum">
        ${c.items.map((it) => `<div class="sum-row"><span>${esc(it.nombre)}<small>${esc(it.pasoTitulo)}</small></span>${VP() ? `<span>${it.desde ? "desde " : ""}${money(it.precio)}${it.mensual ? "/mes" : ""}</span>` : `<span class="ok">✓</span>`}</div>`).join("")}
        ${c.pct ? `<div class="sum-row disc"><span>Descuento combo (${c.areas} áreas)</span><span>${VP() ? "-" + money(c.descuento) : "-" + c.pct + "%"}</span></div>` : ""}
        ${VP() ? `<div class="sum-row tot"><span>Total estimado</span><b>${money(c.total)}</b></div>` : ""}
      </div>
      ${VP() ? `<div class="split">
        <div><small>Para arrancar (${PRECIOS.anticipoPct}%)</small><b>${money(c.anticipo)}</b></div>
        <div><small>Al entregar</small><b>${money(c.total - c.anticipo)}</b></div>
      </div>` : `<div class="split">
        <div><small>Propuesta con precio</small><b>en 48 h</b></div>
        <div><small>Forma de pago</small><b>${PRECIOS.anticipoPct}% / ${100 - PRECIOS.anticipoPct}%</b></div>
      </div>`}
      ${c.mensual && VP() ? `<p class="muted">+ ${money(c.mensual)}/mes de gestión. La inversión en anuncios se paga directo a Meta.</p>` : ""}
      ${!c.pct && c.sig ? `<p class="unlock">💡 Si sumas ${c.sig.areas - c.areas} área más, te ahorras ${c.sig.pct}%.</p>` : ""}
      <p class="muted">${VP() ? "Precio estimado. Lo confirmamos contigo en una llamada en menos de 48 h." : "Te enviamos la propuesta con precios a tu correo y la revisamos juntos en una llamada corta."}</p>`;
  }

  if (id === "datos") return `
    <p class="kicker">Último paso</p>
    <h2 class="step-title">¿A quién le enviamos la propuesta?</h2>
    <p class="step-sub">Te llega una confirmación al correo y te escribimos en menos de 48 h.</p>
    <form class="form" id="form" novalidate>
      <div class="row2">
        <div class="field"><label for="f-nombre">Nombre *</label><div class="ctrl">${ico("user")}<input id="f-nombre" name="nombre" autocomplete="name" placeholder="Tu nombre" required></div></div>
        <div class="field"><label for="f-empresa">Empresa</label><div class="ctrl">${ico("building")}<input id="f-empresa" name="empresa" autocomplete="organization" placeholder="Nombre del negocio"></div></div>
      </div>
      <div class="row2">
        <div class="field"><label for="f-email">Correo *</label><div class="ctrl">${ico("mail")}<input id="f-email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="tu@correo.com" required></div></div>
        <div class="field"><label for="f-wa">WhatsApp *</label><div class="ctrl">${ico("wa")}<input id="f-wa" name="whatsapp" type="tel" autocomplete="tel" inputmode="tel" placeholder="+1 305 000 0000" required></div></div>
      </div>
      <div class="field"><label for="f-pais">País y ciudad</label><div class="ctrl">${ico("pin")}<input id="f-pais" name="pais" placeholder="Miami, FL"></div></div>
      <div class="field"><label for="f-msg">Cuéntanos de tu negocio (opcional)</label><div class="ctrl area">${ico("chat")}<textarea id="f-msg" name="mensaje" placeholder="¿Qué vendes? ¿Tienes web o marca? ¿Para cuándo lo necesitas?"></textarea></div></div>
      <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
      <label class="accept" id="acceptBox"><input type="checkbox" id="f-terms"><span>Acepto el <a href="#" data-open-terms>acuerdo de trabajo</a>: pago 50% al iniciar y 50% al entregar.</span></label>
      <p class="muted" id="formMsg" role="alert"></p>
    </form>`;

  if (id === "done") {
    const e = W.enviado || {};
    return `
      <div class="done">
        <div class="done-ico">✓</div>
        <h2 class="step-title">¡Listo, ${esc((e.nombre || "").split(" ")[0])}!</h2>
        <p class="step-sub">${e.guardado ? (e.correoCliente ? `Recibimos tu solicitud. Revisa tu correo (${esc(e.email)}): te enviamos el resumen. Te escribimos en menos de 48 h.` : "Recibimos tu solicitud. Te escribimos en menos de 48 h con tu propuesta.") : "No pudimos guardar la solicitud en línea. Envíanosla por WhatsApp y la atendemos igual."}</p>
        <div class="done-actions">
          <a class="btn-lime wa-btn" href="${waLink()}" target="_blank" rel="noopener">Enviar también por WhatsApp</a>
          <a class="btn-ghost" href="#portafolio">Mientras tanto, ver portafolio</a>
          <button class="btn-ghost" data-go="reset">Hacer otra cotización</button>
        </div>
      </div>`;
  }
  return "";
}

const ICONOS = {
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  building: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  wa: '<path d="M4 20l1.3-3.8A8 8 0 1 1 8 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'
};
const ico = (n) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n]}</svg>`;

function waLink() {
  const e = W.enviado || {}, c = calcular();
  const lineas = [
    `Hola Januel 👋 Soy ${e.nombre || ""}${e.empresa ? " de " + e.empresa : ""}.`,
    `Acabo de cotizar en la web${e.id ? " (ref. " + e.id.slice(0, 6).toUpperCase() + ")" : ""}:`,
    ...c.items.map((it) => `• ${it.nombre}` + (VP() ? `: ${money(it.precio)}${it.mensual ? "/mes" : ""}` : "")),
    c.pct ? `Descuento combo: -${c.pct}%` : "",
    VP() ? `Total estimado: ${money(c.total)}${c.mensual ? " + " + money(c.mensual) + "/mes" : ""}` : "",
    "¿Cuándo podemos hablar?"
  ].filter(Boolean);
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(lineas.join("\n"))}`;
}

function ir(d) {
  W.dir = d;
  W.i = Math.max(0, Math.min(PASOS.length - 1, W.i + d));
  render();
}

stage.addEventListener("click", (e) => {
  const go = e.target.closest("[data-go]");
  if (go?.dataset.go === "next") return ir(1);
  if (go?.dataset.go === "reset") { W.enviado = null; W.region = null; W.sel = {}; W.i = 0; return wizIniciar(); }

  const r = e.target.closest("[data-region]");
  if (r) {
    W.region = r.dataset.region;
    $$("[data-region]").forEach((b) => b.classList.toggle("on", b === r));
    pie("region");
    setTimeout(() => PASOS[W.i] === "region" && ir(1), 380);
    return;
  }

  const o = e.target.closest("[data-opt]");
  if (o) {
    const paso = PRECIOS.pasos.find((p) => p.id === o.dataset.paso), id = o.dataset.opt;
    let sel = W.sel[paso.id] || [];
    if (paso.tipo === "multi") sel = sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id];
    else sel = sel.includes(id) ? [] : [id];
    W.sel[paso.id] = sel;
    $$("[data-opt]", stage).forEach((b) => b.classList.toggle("on", sel.includes(b.dataset.opt)));
    pie(paso.id); pintarTotal();
    if (navigator.vibrate) navigator.vibrate(8);
  }
});

$("#wizBack").addEventListener("click", () => ir(-1));
$("#wizSkip").addEventListener("click", () => {
  W.sel[PASOS[W.i]] = []; ir(1);
});
$("#wizNext").addEventListener("click", () => (PASOS[W.i] === "datos" ? enviar() : ir(1)));

function prepararForm() {
  const f = $("#form");
  const guardado = JSON.parse(sessionStorageGet("jd-datos") || "{}");
  Object.entries(guardado).forEach(([k, v]) => f.elements[k] && (f.elements[k].value = v));
  f.addEventListener("input", () => {
    const d = Object.fromEntries(new FormData(f)); delete d.website;
    sessionStorageSet("jd-datos", JSON.stringify(d));
  });
  f.addEventListener("submit", (e) => { e.preventDefault(); enviar(); });
}
function sessionStorageGet(k) { try { return sessionStorage.getItem(k); } catch { return null; } }
function sessionStorageSet(k, v) { try { sessionStorage.setItem(k, v); } catch { /* sin almacenamiento */ } }

const conTiempo = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error("timeout")), ms))]);
let enviando = false;
async function enviar() {
  if (enviando) return;
  const f = $("#form"); if (!f) return;
  const d = Object.fromEntries(new FormData(f));
  const msg = $("#formMsg");
  $$(".field", f).forEach((x) => x.classList.remove("err"));
  $("#acceptBox").classList.remove("err");
  const malos = [];
  if (!d.nombre?.trim()) malos.push("nombre");
  if (!/^\S+@\S+\.\S+$/.test(d.email || "")) malos.push("email");
  if ((d.whatsapp || "").replace(/\D/g, "").length < 7) malos.push("whatsapp");
  malos.forEach((n) => f.elements[n].closest(".field").classList.add("err"));
  if (!$("#f-terms").checked) { $("#acceptBox").classList.add("err"); malos.push("terms"); }
  if (malos.length) { msg.textContent = malos.includes("terms") && malos.length === 1 ? "Para continuar, acepta el acuerdo de trabajo." : "Revisa los campos marcados en rojo."; return; }
  if (d.website) return; // bot

  enviando = true;
  const btn = $("#wizNext"); btn.disabled = true; btn.textContent = "Enviando…";
  const c = calcular();
  const solicitud = {
    nombre: d.nombre.trim(), empresa: (d.empresa || "").trim(), email: d.email.trim().toLowerCase(),
    whatsapp: d.whatsapp.trim(), pais: (d.pais || "").trim(), mensaje: (d.mensaje || "").trim().slice(0, 2000),
    region: W.region || "usa", items: c.items, subtotal: c.unico, descuentoPct: c.pct, descuento: c.descuento,
    total: c.total, mensual: c.mensual, anticipo: c.anticipo,
    mostroPrecios: VP(), aceptoTerminos: true, terminos: TERMS.clausulas.map((x) => x.t + ": " + x.d), estado: "nueva", origen: location.href
  };

  let id = null;
  try {
    const { fs, db } = await conTiempo(fb(), 8000);
    const ref = await conTiempo(fs.addDoc(fs.collection(db, "solicitudes"), { ...solicitud, creado: fs.serverTimestamp() }), 10000);
    id = ref.id;
  } catch (err) { console.warn("Firestore:", err); }

  // Correo de confirmación (cliente) + aviso (Januel). Requiere /api/send-email en Vercel.
  let correo = null;
  try {
    const ctl = new AbortController(); setTimeout(() => ctl.abort(), 8000);
    const r = await fetch("/api/send-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...solicitud }), signal: ctl.signal });
    correo = r.ok ? await r.json() : null;
  } catch (err) { console.warn("Correo:", err); }

  W.enviado = { ...solicitud, id, guardado: !!id || !!correo?.ok, correoCliente: !!correo?.cliente };
  enviando = false;
  ir(1);
}

/* Confeti */
function confeti() {
  const cv = $("#confetti"), ctx = cv.getContext("2d");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; ctx.scale(devicePixelRatio, devicePixelRatio);
  const cols = ["#c7ef00", "#ffffff", "#9e9e9e"];
  const ps = Array.from({ length: 140 }, () => ({ x: innerWidth / 2, y: innerHeight * 0.35, vx: (Math.random() - 0.5) * 14, vy: Math.random() * -14 - 4, s: Math.random() * 7 + 4, r: Math.random() * 6, c: cols[(Math.random() * 3) | 0] }));
  let t = 0;
  (function loop() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ps.forEach((p) => { p.vy += 0.38; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += 0.1; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
    if (++t < 160) requestAnimationFrame(loop); else ctx.clearRect(0, 0, innerWidth, innerHeight);
  })();
}

/* ───────── Arranque ───────── */
pintarSitio(); pintarTerminos(); pintarLogos(); pintarPortafolio(); ruta();

(async () => {
  const [s, p, t] = await Promise.all([leerConfig("site", DEFAULT_SITE), leerConfig("precios", DEFAULT_PRECIOS), leerConfig("terminos", DEFAULT_TERMINOS)]);
  SITE = s; PRECIOS = p; TERMS = t;
  try {
    const { fs, db } = await fb();
    const snap = await fs.getDocs(fs.query(fs.collection(db, "portafolio"), fs.orderBy("orden")));
    if (!snap.empty) PORTA = snap.docs.map((d) => d.data()).filter((x) => x.visible !== false);
  } catch { /* usa el portafolio por defecto */ }
  pintarSitio(); pintarTerminos(); pintarLogos(); pintarPortafolio();
  if (location.hash === "#cotizar" && W.i === 0) wizIniciar();
})();
