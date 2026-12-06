// Plantillas de bloques (inspiradas en tu ClickUp: B1 Kickoff → B6 Entrega)
export const PLANTILLAS = {
  desarrollo: {
    nombre: "Web / App (6 bloques)",
    bloques: [
      { n: "Kickoff y briefing", t: ["Llamada de kickoff", "Recibir textos, fotos y logo", "Crear correo maestro y cuentas (GitHub, Firebase, dominio, Resend)", "Cobrar anticipo 50%"] },
      { n: "Diseño y maquetación", t: ["Arquitectura y flujo", "Diseño UI móvil", "Diseño UI escritorio", "Aprobación del cliente"] },
      { n: "Desarrollo y funcionalidades", t: ["Maquetar web / app", "Base de datos y login", "Panel admin editable", "Correos automáticos"] },
      { n: "Pruebas internas", t: ["Pruebas en móvil (nada se sale de la pantalla)", "Formularios y correos", "Velocidad y SEO básico"] },
      { n: "Entrega a pruebas y feedback", t: ["Enviar enlace de prueba", "Ronda de cambios 1", "Ronda de cambios 2"] },
      { n: "Activación y entrega final", t: ["Conectar dominio", "Cobrar 50% final", "Entregar accesos y mini manual"] }
    ]
  },
  diseno: {
    nombre: "Marca / POP (5 bloques)",
    bloques: [
      { n: "Brief", t: ["Brief y referencias", "Medidas y specs técnicas", "Cobrar anticipo 50%"] },
      { n: "Propuestas", t: ["Bocetos / 3 propuestas", "Presentación al cliente"] },
      { n: "Revisión", t: ["Ronda de cambios 1", "Ronda de cambios 2"] },
      { n: "Artes finales", t: ["Artes finales para imprenta", "Mockups"] },
      { n: "Entrega", t: ["Enviar archivos finales", "Cobrar 50% final", "Seguimiento de producción"] }
    ]
  },
  ads: {
    nombre: "Campaña Meta Ads (5 bloques)",
    bloques: [
      { n: "Estrategia", t: ["Definir oferta y público", "Configurar píxel y eventos", "Cobrar anticipo 50%"] },
      { n: "Creativos", t: ["Copys", "Diseños / videos de anuncios"] },
      { n: "Lanzamiento", t: ["Crear campañas", "Formulario de leads → correo / WhatsApp"] },
      { n: "Optimización", t: ["Revisión semanal", "Pruebas A/B"] },
      { n: "Reporte", t: ["Reporte mensual de métricas", "Reunión de resultados"] }
    ]
  }
};

const T = (t, hecho = false) => ({ t, hecho, fecha: "" });
const B = (id, nombre, tareas) => ({ id, nombre, tareas });

// Tus proyectos actuales: solo lo que sigue abierto (lo "Done" se queda en el historial viejo)
export const SEED = [
  {
    cliente: { nombre: "", empresa: "QuickSurfaces", web: "quicksurfaces.com", region: "usa", sector: "Superficies / construcción", notas: "Web, cotizador, Condo, admin y app marca blanca Surfaces (surfacesgama.com)." },
    proyectos: [
      { nombre: "QuickSurfaces · Apps (Web, Admin, Condo, Surfaces)", estado: "revision", prioridad: "alta", color: "#6aa8ff", plantilla: "desarrollo", notas: "", bloques: [
        B("B5", "Entrega a pruebas y feedback", [T("Cambios fase desarrollo · App Web"), T("Cambios fase desarrollo · App Admin"), T("Cambios fase desarrollo · App Condo"), T("Cambios fase desarrollo · App Surfaces")]),
        B("B6", "Activación y entrega final", [T("Cambio de dominio a la web nueva"), T("Subdominio admin.quicksurfaces.com"), T("Dominio app condominios condo.quicksurfaces.com"), T("Dominio catálogo instaladores surfacesgama.com + DNS de Resend")])
      ] },
      { nombre: "QuickSurfaces · Diseño VAN", estado: "revision", prioridad: "alta", color: "#6aa8ff", plantilla: "diseno", notas: "", bloques: [B("B5", "Entrega", [T("Entrega de diseño VAN Econoline")])] }
    ]
  },
  {
    cliente: { nombre: "", empresa: "CPF Floors", region: "usa", sector: "Pisos", notas: "CoreProof / Bold Collection, private labels (Giorgia, Alder, US Mils)." },
    proyectos: [
      { nombre: "CPF · App Private Labels", estado: "progreso", prioridad: "media", color: "#c7ef00", plantilla: "desarrollo", notas: "Antes CORE. Migrar fuera de las cuentas de Mava.", bloques: [
        B("B3", "Desarrollo y funcionalidades", [T("Instalar paquete tech: GitHub, Vercel, Firebase"), T("Migrar App Core Private Labels a nuevo correo")]),
        B("B4", "Pruebas internas", [T("#4 Fase testing de app web Private Labels")])
      ] },
      { nombre: "CPF Design · Material POP", estado: "standby", prioridad: "media", color: "#c7ef00", plantilla: "diseno", notas: "", bloques: [
        B("B1", "Brief", [T("Diseño de exhibidores"), T("Rediseño colección Artisan")]),
        B("B2", "Propuestas", [T("New Folder Spirit XL"), T("New Folder Quick48"), T("New Folder Project XL")])
      ] }
    ]
  },
  {
    cliente: { nombre: "Victor Otero", empresa: "MAVA · Collection by Earth", region: "usa", sector: "Wall panels / acabados", notas: "" },
    proyectos: [
      { nombre: "MAVA · App web", estado: "progreso", prioridad: "alta", color: "#ffc845", plantilla: "desarrollo", notas: "", bloques: [
        B("B2", "Diseño y maquetación", [T("Fase 2 diseño y desarrollo UI/UX"), T("Fase 3 UI/UX · reunión Marcelo #1")]),
        B("B3", "Desarrollo y funcionalidades", [T("Estructurar base de datos de imágenes"), T("Agregar políticas en la app"), T("Comprar hosting en Hostinger"), T("Configurar app con Hostinger")]),
        B("B4", "Pruebas internas", [T("Estudiar experiencia móvil de instaladores"), T("Fase 1 testing: hablar con instaladores"), T("Investigar canje de recompensas de Floran Decor")])
      ] },
      { nombre: "MAVA · Diseño de colecciones", estado: "revision", prioridad: "alta", color: "#ffc845", plantilla: "diseno", notas: "", bloques: [
        B("B3", "Revisión", [T("Colección Galaxy Wall Panels")]),
        B("B4", "Artes finales", [T("Folders Galaxy Wall Panels"), T("Fase 2 folders colecciones"), T("Entrega final strap sets"), T("Pedir QR para colecciones")])
      ] },
      { nombre: "MAVA · Estrategia de marketing", estado: "brief", prioridad: "media", color: "#ffc845", plantilla: "ads", notas: "", bloques: [B("B1", "Estrategia", [T("Crear estrategia y árbol de marketing")])] }
    ]
  },
  {
    cliente: { nombre: "", empresa: "911 Closets", region: "usa", sector: "Closets / remodelación", notas: "Reenganchar con un nuevo proyecto." },
    proyectos: [
      { nombre: "911 Closets · Sprint 1 Landing Page", estado: "standby", prioridad: "alta", color: "#ff5a5a", plantilla: "desarrollo", fechaInicio: "2026-03-24", fechaLimite: "2026-05-08", notas: "Sprint 24 mar – 24 abr. Quedó en pruebas internas. Idea: volver a contactar con una propuesta (catálogo de pedidos o agente de WhatsApp).", bloques: [
        B("B1", "Kickoff y briefing", [T("Kickoff y briefing", true)]),
        B("B2", "Diseño y maquetación", [T("Diseño y maquetación", true)]),
        B("B3", "Desarrollo y funcionalidades", [T("Desarrollo y funcionalidades", true)]),
        B("B4", "Pruebas internas", [T("Pruebas en móvil"), T("Formularios y correos")]),
        B("B5", "Entrega a pruebas y feedback", [T("Enviar enlace de prueba"), T("Ronda de cambios")]),
        B("B6", "Activación y entrega final", [T("Activación y entrega final")]),
        B("B7", "Reenganche", [T("Escribirle con propuesta de nuevo proyecto")])
      ] }
    ]
  }
];

export const IDEAS_SOCIAL = [
  { titulo: "3 errores en tu display de pisos que te hacen perder ventas", pilar: "Educativo", formato: "Reel" },
  { titulo: "Antes / después: fichas técnicas que subieron 35% la conversión", pilar: "Caso de éxito", formato: "Carrusel" },
  { titulo: "¿Por qué tu distribuidora necesita un catálogo de pedidos online?", pilar: "Educativo", formato: "Reel" },
  { titulo: "Un agente de WhatsApp respondiendo a un cliente a las 2 a. m.", pilar: "Educativo", formato: "Reel" },
  { titulo: "Private label: cómo lanzar tu marca de pisos sin tener fábrica", pilar: "Educativo", formato: "Carrusel" },
  { titulo: "Detrás de cámara: un sample folder de principio a fin", pilar: "Detrás de cámara", formato: "Reel" },
  { titulo: "Tu van es un anuncio que maneja 8 horas al día", pilar: "Educativo", formato: "Post" },
  { titulo: "Meta Ads para contratistas: cuánto invertir para empezar", pilar: "Educativo", formato: "Carrusel" },
  { titulo: "Demo: cotiza tu proyecto en 2 minutos en janueldesign.com", pilar: "Oferta", formato: "Reel" },
  { titulo: "Checklist: lo que necesitas antes de hacer tu web", pilar: "Educativo", formato: "Carrusel" },
  { titulo: "Web, app o catálogo: ¿qué necesita tu negocio?", pilar: "Educativo", formato: "Reel" },
  { titulo: "Un día construyendo una app con IA", pilar: "Detrás de cámara", formato: "Reel" }
];
