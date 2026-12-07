// Vercel Serverless Function · POST /api/send-email
// Envía 2 correos con Resend: confirmación al cliente y aviso a Januel.
//
// Variables de entorno (Vercel → Project → Settings → Environment Variables):
//   RESEND_API_KEY   re_xxx (nunca en el código)
//   MAIL_FROM        "Januel Design <hola@janueldesign.com>"  (dominio verificado en Resend)
//   ADMIN_EMAIL      janueldesign@gmail.com
//   WHATSAPP         584122178393
//   ALLOWED_ORIGIN   https://janueldesign.com  (opcional)

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (n) => "$" + Math.round(+n || 0).toLocaleString("en-US");

function plantilla({ titulo, intro, s, wa, sinPrecios }) {
  if (sinPrecios) s = { ...s, items: (s.items || []).map((i) => ({ ...i, oculto: true })) };
  const filas = (s.items || []).slice(0, 20).map((it) => `
    <tr><td style="padding:10px 0;border-bottom:1px solid #222;color:#fff">${esc(it.nombre)}</td>
    <td style="padding:10px 0;border-bottom:1px solid #222;color:#C7EF00;text-align:right;white-space:nowrap">${it.oculto ? "✓" : (it.desde ? "desde " : "") + money(it.precio) + (it.mensual ? "/mes" : "")}</td></tr>`).join("");
  return `<!doctype html><html><body style="margin:0;background:#000;font-family:'Albert Sans',Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#000"><tr><td align="center" style="padding:32px 16px">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#0e0e0e;border:1px solid #222;border-radius:20px">
  <tr><td style="padding:28px">
    <p style="margin:0 0 6px;color:#C7EF00;font-size:12px;letter-spacing:2px;text-transform:uppercase;font-weight:700">Januel Design</p>
    <h1 style="margin:0 0 12px;color:#fff;font-size:28px;line-height:1.1">${titulo}</h1>
    <p style="margin:0 0 20px;color:#bdbdbd;font-size:15px;line-height:1.5">${intro}</p>
    <table width="100%" cellpadding="0" cellspacing="0" style="font-size:15px">${filas}
      ${s.descuentoPct ? `<tr><td style="padding:10px 0;color:#C7EF00">Descuento combo (${esc(s.descuentoPct)}%)</td><td style="padding:10px 0;color:#C7EF00;text-align:right">${sinPrecios ? "-" + esc(s.descuentoPct) + "%" : "-" + money(s.descuento)}</td></tr>` : ""}
      ${sinPrecios ? "" : `<tr><td style="padding:14px 0;color:#fff;font-weight:700;font-size:18px">Total estimado</td><td style="padding:14px 0;color:#C7EF00;font-weight:700;font-size:22px;text-align:right">${money(s.total)}</td></tr>
      ${s.mensual ? `<tr><td colspan="2" style="color:#9e9e9e;font-size:13px">+ ${money(s.mensual)}/mes de gestión</td></tr>` : ""}`}
    </table>
    <p style="margin:18px 0 0;color:#9e9e9e;font-size:13px">${sinPrecios ? "En menos de 48 h te enviamos la propuesta con precios. Pago 50% al iniciar y 50% al entregar." : `Para arrancar: ${money(s.anticipo)} (50%). El resto al entregar.`}</p>
    ${wa ? `<a href="${wa}" style="display:inline-block;margin-top:22px;background:#C7EF00;color:#000;text-decoration:none;font-weight:700;padding:14px 22px;border-radius:99px">Escribir por WhatsApp</a>` : ""}
  </td></tr></table>
  <p style="color:#666;font-size:12px;margin-top:16px">Miami · Latinoamérica · janueldesign.com</p>
  </td></tr></table></body></html>`;
}

async function mandar(key, body) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
  return r.json();
}

export default async function handler(req, res) {
  const origin = process.env.ALLOWED_ORIGIN;
  if (origin) res.setHeader("Access-Control-Allow-Origin", origin);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });
  if (origin && req.headers.origin && req.headers.origin !== origin) return res.status(403).json({ error: "Origen no permitido" });

  const key = process.env.RESEND_API_KEY;
  if (!key) return res.status(500).json({ error: "Falta RESEND_API_KEY" });

  const s = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  if (!/^\S+@\S+\.\S+$/.test(s.email || "") || !s.nombre) return res.status(400).json({ error: "Datos incompletos" });

  const from = process.env.MAIL_FROM || "Januel Design <onboarding@resend.dev>";
  const admin = process.env.ADMIN_EMAIL || "janueldesign@gmail.com";
  const wa = process.env.WHATSAPP || "584122178393";
  const ref = s.id ? String(s.id).slice(0, 6).toUpperCase() : "";
  const nombre = esc(String(s.nombre).split(" ")[0]);

  let cliente = false, aviso = false;
  try {
    await mandar(key, {
      from, to: [admin], reply_to: s.email,
      subject: `🟢 Nueva solicitud: ${s.nombre}${s.empresa ? " · " + s.empresa : ""} · ${money(s.total)} est.`,
      html: plantilla({
        titulo: `${esc(s.nombre)}${s.empresa ? " · " + esc(s.empresa) : ""}`,
        intro: `${esc(s.email)} · WhatsApp ${esc(s.whatsapp)} · ${esc(s.pais || "")} · ${{ latam: "LatAm", caribe: "Caribe" }[s.region] || "USA"}<br><br>${esc(s.mensaje || "")}`,
        s, wa: `https://wa.me/${String(s.whatsapp || "").replace(/\D/g, "")}`
      })
    });
    aviso = true;
  } catch (e) { console.error("Aviso a Januel:", e); }
  // Con la cuenta de Resend sin dominio verificado, este envío al cliente falla (solo deja enviar a tu propio correo).
  try {
    await mandar(key, {
      from, to: [s.email], reply_to: admin,
      subject: `Recibimos tu solicitud${ref ? " · " + ref : ""} ✓`,
      html: plantilla({ titulo: `¡Gracias, ${nombre}!`, intro: "Recibimos tu solicitud. Te escribimos en menos de 48 h con la propuesta y la fecha de inicio. Esto es lo que elegiste:", s, wa: `https://wa.me/${wa}`, sinPrecios: s.mostroPrecios !== true })
    });
    cliente = true;
  } catch (e) { console.error("Confirmación al cliente:", e); }
  if (!aviso && !cliente) return res.status(502).json({ ok: false, error: "No se pudo enviar el correo" });
  return res.status(200).json({ ok: true, aviso, cliente });
}
