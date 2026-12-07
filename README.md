# Januel Design · v2

Web pública con cotizador por pasos + panel admin. HTML, CSS y JavaScript sin build, con Firebase (Firestore, Auth, Storage) y correos con Resend.

```
index.html        Web: Inicio · Portafolio · Nosotros · Cotizar (menú inferior) · Outfit + Albert Sans
admin.html        Panel: Dashboard · Solicitudes · Proyectos · Clientes · Facturas · Agentes · Web
js/config.js      Firebase + valores por defecto (textos, precios, términos, portafolio)
js/app.js         Lógica de la web y del cotizador
js/admin.js       Lógica del panel
js/seed.js        Plantillas de bloques (B1–B6) y carga inicial de MAVA, CPF, QuickSurfaces y 911 Closets
api/send-email.js Función de Vercel: correo de confirmación al cliente + aviso a Januel (Resend)
firestore.rules   Reglas de seguridad de Firestore
storage.rules     Reglas de seguridad de Storage
legacy/           Web anterior (por si se necesita algo)
```

## Puesta en marcha (una sola vez)

### 1. Firebase (console.firebase.google.com → januel-design)
1. **Authentication** → Comenzar → activar **Correo/contraseña** → pestaña Usuarios → **Agregar usuario** con tu correo y contraseña.
2. **Firestore Database** → Crear base de datos (modo producción, región `us-east1`).
3. Firestore → **Reglas** → pegar `firestore.rules` → Publicar.
4. **Storage** → Comenzar → **Reglas** → pegar `storage.rules` → Publicar (para subir fotos del portafolio).
5. Entra a `/admin.html`. La primera vez te mostrará tu **UID**. En Firestore crea la colección `admins` → documento con ese UID como ID → campo `nombre: "Januel"`. Recarga y entras.
6. Authentication → Configuración → **Dominios autorizados** → agrega `janueldesign.com` y el dominio de Vercel.

### 2. Hosting en Vercel (recomendado, para que funcione el correo)
GitHub Pages solo sirve archivos estáticos: la web y el admin funcionan, pero **no** el correo de confirmación.
1. vercel.com → Add New Project → importar `JanuelDesign/janueldesign` (sin framework, sin build).
2. Settings → Environment Variables:
   - `RESEND_API_KEY` = tu key de Resend
   - `MAIL_FROM` = `Januel Design <hola@janueldesign.com>`
   - `ADMIN_EMAIL` = `janueldesign@gmail.com`
   - `WHATSAPP` = `584122178393`
   - `ALLOWED_ORIGIN` = `https://janueldesign.com`
3. En Resend verifica el dominio `janueldesign.com` (registros DNS) para poder enviar desde `hola@`.
4. Apunta el dominio a Vercel y desactiva GitHub Pages.

### 3. Primer uso del admin
- **Proyectos** → "Cargar mis proyectos actuales" (crea MAVA, CPF, QuickSurfaces, 911 Closets con lo pendiente).
- **Web → Portafolio** → "Importar portafolio actual" y luego edita textos y sube fotos.
- **Web → Precios** → ajusta los precios (Miami / LatAm) y publica.
- **Agentes → Social Media** → "Cargar 12 ideas iniciales".

## Cómo fluye una venta
Cliente cotiza en la web → se guarda en `solicitudes` → le llega el correo y a ti el aviso → en **Solicitudes** le escribes por WhatsApp con un clic → **Convertir en proyecto** crea cliente + proyecto con bloques + factura con el anticipo del 50% → **Facturas → PDF** para enviarla.
