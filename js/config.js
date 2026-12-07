// ─────────────────────────────────────────────────────────────
//  Januel Design · configuración base
//  Todo lo de aquí abajo son VALORES POR DEFECTO.
//  Desde el admin (pestaña "Web") se guardan en Firestore y
//  esos valores reemplazan a estos sin tocar código.
// ─────────────────────────────────────────────────────────────

export const firebaseConfig = {
  apiKey: "AIzaSyCy_8cFIF_9-DzA-7f-ZtZUpG9ZNvVgfRk",
  authDomain: "januel-design.firebaseapp.com",
  projectId: "januel-design",
  storageBucket: "januel-design.firebasestorage.app",
  messagingSenderId: "143998988835",
  appId: "1:143998988835:web:fd9e205858a99eab277796"
};

export const DEFAULT_SITE = {
  heroKicker: "Growth Design · Miami · Caribe · Latinoamérica",
  heroTitulo: "Construimos lo que tu negocio necesita para crecer.",
  heroSub: "Webs, apps con panel admin, marcas, material POP y campañas que traen clientes. Elige lo que necesitas y te enviamos tu propuesta en menos de 48 h.",
  ctaTexto: "Cotiza lo que necesitas",
  email: "janueldesign@gmail.com",
  whatsapp: "584122178393",
  redes: {
    instagram: "https://instagram.com/janueldesign",
    tiktok: "https://www.tiktok.com/@januel.design",
    facebook: "https://www.facebook.com/janueldesign/",
    linkedin: "https://www.linkedin.com/company/januel-design",
    behance: "https://www.behance.net/janueldesign"
  },
  aboutTitulo: "Soy Januel. Diseño, desarrollo y lanzo.",
  aboutTexto: "Growth designer con foco en el sector construcción y acabados: pisos, superficies, displays y distribuidores. Diseño el material que se ve en tienda, construyo las apps que ordenan la operación y lanzo las campañas que traen clientes. Todo conectado, todo medible. Y si tu negocio es de otro sector, también hablamos.",
  aboutStats: [
    { n: "5+", t: "apps web con panel admin en producción" },
    { n: "13", t: "marcas que confiaron en nosotros" },
    { n: "3", t: "mercados: Miami, el Caribe y Latinoamérica" }
  ]
};

// Precios en USD. "usa" = Miami / Estados Unidos, "latam" = Latinoamérica.
// "caribe" es opcional por servicio: si no está, el Caribe usa el precio de "latam".
// mensual:true → se muestra aparte como pago mensual (no entra al descuento).
export const DEFAULT_PRECIOS = {
  pasos: [
    {
      id: "desarrollo",
      kicker: "Paso 1 · Digital",
      titulo: "¿Qué quieres construir?",
      sub: "Elige una opción. Todas incluyen diseño UI/UX, versión móvil y dominio conectado.",
      tipo: "single",
      opciones: [
        { id: "landing", nombre: "Landing informativa", desc: "Una página que explica tu negocio y convierte visitas en contactos.", usa: 900, latam: 500, incluye: ["Hasta 6 secciones", "Formulario a tu correo", "SEO básico"] },
        { id: "catalogo", nombre: "Catálogo de pedidos", desc: "Tus productos organizados, con carrito o pedido por WhatsApp.", usa: 1800, latam: 1000, incluye: ["Fichas de producto", "Pedido a correo / WhatsApp", "Filtros y buscador"] },
        { id: "app", nombre: "App web a medida", desc: "Cotizadores, portales de clientes, registros. Lo que tu operación necesite.", usa: 3500, latam: 2000, incluye: ["Registro y login", "Base de datos", "Correos automáticos"] },
        { id: "todo", nombre: "Todo en uno + admin", desc: "Web, app y panel admin donde editas todo tú mismo. Como hicimos con QuickSurfaces.", usa: 5500, latam: 3200, incluye: ["Web + app + admin", "Contenido editable", "Métricas y correos"], destacado: true }
      ]
    },
    {
      id: "whatsapp",
      kicker: "Paso 2 · Automatización",
      titulo: "¿Te sumamos un agente de WhatsApp?",
      sub: "Responde 24/7, captura datos y te pasa solo los clientes listos para comprar.",
      tipo: "single",
      opciones: [
        { id: "wa-basico", nombre: "Agente FAQ + leads", desc: "Responde preguntas frecuentes y guarda los datos del cliente.", usa: 900, latam: 500, incluye: ["Entrenado con tu info", "Deriva a humano", "Resumen por correo"] },
        { id: "wa-pro", nombre: "Agente conectado a tu admin", desc: "Consulta catálogo, cotiza y registra pedidos en tu panel.", usa: 1800, latam: 1000, incluye: ["Todo lo anterior", "Lee tu catálogo", "Crea pedidos / citas"] }
      ]
    },
    {
      id: "diseno",
      kicker: "Paso 3 · Marca",
      titulo: "¿Cómo está tu marca?",
      sub: "Puedes elegir varias.",
      tipo: "multi",
      opciones: [
        { id: "logo", nombre: "Logo", desc: "Un logo profesional con sus versiones.", usa: 350, latam: 200, incluye: ["3 propuestas", "Versiones y colores"] },
        { id: "branding", nombre: "Creación de marca", desc: "Nombre, logo, colores, tipografía y manual.", usa: 1200, latam: 700, incluye: ["Manual de marca", "Papelería básica"] },
        { id: "rebrand", nombre: "Rediseño de marca", desc: "Modernizamos lo que ya tienes sin perder lo que te reconocen.", usa: 900, latam: 500, incluye: ["Auditoría", "Nuevo sistema visual"] },
        { id: "pop", nombre: "Material POP", desc: "Displays, folders, catálogos, sample boards, etiquetas.", usa: 600, latam: 350, incluye: ["Diseño listo para imprenta", "Mockups"], desde: true },
        { id: "rotulado", nombre: "Rotulado de vehículos", desc: "Vans y camionetas que venden mientras manejas.", usa: 450, latam: 250, incluye: ["Plantilla del modelo", "Archivos de producción"], desde: true }
      ]
    },
    {
      id: "ads",
      kicker: "Paso 4 · Clientes",
      titulo: "¿Generamos leads con Meta Ads?",
      sub: "Estrategia, anuncios y métricas claras. La inversión publicitaria va aparte y la pagas directo a Meta.",
      tipo: "single",
      opciones: [
        { id: "ads-lanzamiento", nombre: "Lanzamiento", desc: "Configuramos todo y corremos el primer mes.", usa: 650, latam: 400, incluye: ["Píxel y eventos", "3 anuncios", "Reporte del mes"] },
        { id: "ads-growth", nombre: "Growth mensual", desc: "Gestión continua, pruebas A/B y dashboard de métricas.", usa: 550, latam: 350, mensual: true, incluye: ["6 anuncios / mes", "Optimización semanal", "Dashboard en vivo"] }
      ]
    }
  ],
  // Descuento según cuántas áreas elige (desarrollo, whatsapp, diseño, ads)
  descuentos: [
    { areas: 2, pct: 5 },
    { areas: 3, pct: 10 },
    { areas: 4, pct: 15 }
  ],
  anticipoPct: 50,
  // false = la web no muestra montos (solo el descuento %). Se cambia desde Admin → Web → Precios.
  mostrarPrecios: false
};

export const DEFAULT_TERMINOS = {
  titulo: "Acuerdo de trabajo",
  intro: "Simple y claro, para cuidarnos a los dos. Al aceptar, quedan claras las reglas del juego antes de empezar.",
  clausulas: [
    { t: "Propuesta y precio", d: "Te enviamos la propuesta con el precio en menos de 48 h y lo confirmamos en una llamada corta. Si el alcance cambia después, lo cotizamos aparte y tú decides." },
    { t: "Pago 50 / 50", d: "Se paga 50% para arrancar y 50% al entregar, antes de publicar o enviar los archivos finales." },
    { t: "Cambios incluidos", d: "Cada entregable incluye 2 rondas de cambios. Cambios extra o nuevas ideas se cotizan por separado." },
    { t: "Tiempos", d: "Las fechas se cuentan desde que recibimos el anticipo y tu información (textos, fotos, accesos). Si algo se retrasa de tu lado, la fecha se mueve igual." },
    { t: "Todo a tu nombre", d: "Dominio, correo maestro, GitHub, Firebase, Resend y cuentas de Ads se crean a nombre de tu empresa. Tú eres el dueño." },
    { t: "Costos de terceros", d: "Dominio, hosting, API de WhatsApp e inversión en anuncios no están incluidos. Los pagas directo al proveedor." },
    { t: "Propiedad", d: "Al completar el pago, los archivos finales son tuyos. Podemos mostrar el proyecto en nuestro portafolio, salvo que nos pidas lo contrario." },
    { t: "Cancelación", d: "Si cancelas con el trabajo ya iniciado, el anticipo cubre lo trabajado y no es reembolsable." },
    { t: "Soporte", d: "Incluye 30 días de ajustes menores después de la entrega." }
  ]
};

export const DEFAULT_PORTAFOLIO = [
  { titulo: "QuickSurfaces", cat: "Apps", resumen: "Web, cotizador, app de condominios y panel admin centralizado. +35% conversión en fichas de producto.", logo: "img/logo-quicksurfaces.svg", tags: ["App web", "Admin", "Fichas técnicas"] },
  { titulo: "Ubuntu", cat: "Marca", resumen: "Branding, contenido y redes. +150% seguidores y +40% ventas online.", logo: "img/logo-ubuntu.svg", tags: ["Branding", "Redes"] },
  { titulo: "Fresh Dynasty", cat: "Marca", resumen: "Identidad, web y campañas para una empresa de composición musical.", logo: "img/logo-fresh-dynasty.svg", tags: ["Branding", "Meta Ads"] },
  { titulo: "Salonica", cat: "Marca", resumen: "Identidad visual y piezas para redes.", logo: "img/logo-salonica.svg", tags: ["Branding"] },
  { titulo: "Parrigrill", cat: "Marca", resumen: "Marca y menú para restaurante.", logo: "img/logo-parrigrill.svg", tags: ["Branding", "POP"] },
  { titulo: "SC Legal", cat: "Web", resumen: "Presencia digital para firma legal.", logo: "img/logo-sc-legal.svg", tags: ["Landing"] },
  { titulo: "Rivas Inked", cat: "Marca", resumen: "Identidad para estudio de tatuajes.", logo: "img/logo-rivas-inked.svg", tags: ["Branding"] },
  { titulo: "Ecolog", cat: "Marca", resumen: "Marca y material comercial.", logo: "img/logo-ecolog.svg", tags: ["Branding", "POP"] },
  { titulo: "Happy Flame", cat: "Marca", resumen: "Identidad y empaques.", logo: "img/logo-happy-flame.svg", tags: ["Branding", "Empaque"] },
  { titulo: "Gold Digger", cat: "Marca", resumen: "Identidad visual.", logo: "img/logo-gold-digger.svg", tags: ["Branding"] },
  { titulo: "While", cat: "Marca", resumen: "Identidad visual.", logo: "img/logo-while.svg", tags: ["Branding"] },
  { titulo: "Admin House", cat: "Web", resumen: "Web y presencia digital.", logo: "img/logo-admin-house.svg", tags: ["Landing"] }
];
