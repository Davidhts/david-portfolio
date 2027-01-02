import type { AppStep } from "@/lib/app3d";
import type { Shot } from "@/lib/imac";
import sizes from "./sizes.json";

export type Lang = "es" | "en";
export type L = Record<Lang, string>;
export type Layout = "arco" | "fila" | "cascada" | "cuadricula" | "curvo" | "mano" | "trailer" | "pareja" | "mapa" | "tablero" | "foco" | "avatares" | "trio" | "flujo" | "vidas" | "rodaje";
/** ambiente propio de un proyecto: colores y fondo */
export type Tone = "codigo" | "perfume" | "grafito" | "clinica" | "lila" | "melocoton";
export type Card = { m: string; video?: boolean; w: number; h: number; pos?: string; tag?: boolean; go?: string; say?: L; sound?: boolean; label?: L;
  /** la imagen se oscurece y estos trozos suyos sobresalen en su sitio, cada uno con un recorte ampliado en una lupa. box: izquierda, arriba, ancho y alto en % */
  pops?: { m: string; lens: string; box: [number, number, number, number] }[] };
export type Step = { layout: Layout; focus: number; title: L; body: L; badge?: "kickstarter";
  /** encuadre del iMac 3D y qué pantalla enseña */
  shot?: Shot; screen?: number;
  /** qué hacen los móviles y el ordenador 3D de Yobody */
  app?: AppStep;
  /** parada del mapa del viaje (lib/paradas.ts), dónde cae en el hueco (0 a 1), giro de la cámara y sus fotos */
  stop?: number; pin?: [number, number]; turn?: number; spots?: Spot[] };
/** foto en el mapa: nº de carta, x e y del centro (0 a 1 del hueco), alto, giro y orden */
export type Spot = [number, number, number, number, number, number];
export type Scene = {
  id: string;
  kind: "inicio" | "proyecto" | "vida" | "final";
  /** AAAA-MM: coloca la escena en la línea de tiempo */
  date: string;
  when: L;
  /** qué se hizo, para quien no conoce la marca; brand = cómo se llamaba de verdad */
  name: L;
  brand?: string;
  /** la marca es la segunda línea del título en la línea de tiempo */
  known?: boolean;
  color: string;
  dark?: boolean;
  tone?: Tone;
  thumb: string;
  cards: Card[];
  /** pantallas del iMac 3D; si el navegador no puede con él, se ven las cards */
  mac?: string[];
  steps: Step[];
};

const t = (es: string, en: string): L => ({ es, en });
const S = sizes as unknown as Record<string, [number, number]>;
const c = (m: string, extra: Partial<Card> = {}): Card => {
  const s = S[m];
  if (!s) throw new Error(`Falta el archivo ${m} en content/sizes.json`);
  return { m, w: s[0], h: s[1], video: m.startsWith("v/"), ...extra };
};
const crop = (m: string, w: number, h: number, extra: Partial<Card> = {}) => c(m, { w, h, ...extra });
const st = (layout: Layout, focus: number, title: L, body: L, badge?: Step["badge"]): Step => ({ layout, focus, title, body, badge });

/** paso con el iMac 3D; focus = la captura que se ve si no hay 3D */
const sm = (focus: number, shot: Shot, screen: number, title: L, body: L): Step => ({ layout: "fila", focus, title, body, shot, screen });

/** paso con los móviles 3D de Yobody; focus = la captura que se ve si no hay 3D */
const sa = (app: AppStep, layout: Layout, focus: number, title: L, body: L): Step => ({ layout, focus, title, body, app });

/** paso con el mapa del viaje detrás */
const sp = (stop: number, pin: [number, number], turn: number, spots: Spot[], title: L, body: L): Step => ({ layout: "mapa", focus: spots[0]?.[0] ?? 0, title, body, stop, pin, turn, spots });

// En los títulos, *esto* sale en cursiva con serifa.
export const scenes: Scene[] = [
  {
    id: "inicio", kind: "inicio", date: "2018-01", when: t("2018 a 2026", "2018 to 2026"), name: t("Inicio", "Home"), color: "#1d4ed8", thumb: "i/nilo-06",
    // en orden de proyecto; tag = el bocadillo se ve siempre, si no, al pasar el ratón
    cards: [
      crop("v/jj-corto", 4, 5, { pos: "50% 60%", go: "jj-smith" }),
      crop("v/tj-corto", 4, 5, { pos: "50% 45%", go: "tj" }),
      crop("i/pre-09", 4, 5, { pos: "9% 0%", go: "premier-care", tag: true }),
      crop("v/ad-2-corto", 4, 5, { say: t("Avatares con IA", "AI avatars"), pos: "50% 22%", go: "ia-video" }),
      crop("v/sterrato-corto", 4, 5, { say: t("Vídeos con IA", "AI videos"), go: "ia-video" }),
      crop("i/yo-07", 4, 5, { pos: "50% 14%", go: "yobody", tag: true }),
      crop("i/rickey-06", 4, 5, { say: t("Marketing y ventas con IA", "AI marketing & sales"), pos: "50% 26%", go: "game-tape" }),
    ],
    steps: [st("arco", 3,
      t("De mi primera línea de código a una IA que *te llama.*", "From my first line of code to AI that *calls you.*"),
      t("Soy David. Creo productos, sistemas de IA y el marketing que los vende.", "I'm David. I build products, AI systems and the marketing that sells them."))],
  },
  {
    id: "pcconfig", kind: "proyecto", date: "2018-07", when: t("Verano de 2018", "Summer 2018"), name: t("Configurador de PC gaming", "Gaming PC builder"), brand: "PcConfig", color: "#d92d20", dark: true, tone: "codigo", thumb: "i/pc-01",
    cards: ["i/pc-06", "i/pc-07", "i/pc-02", "i/pc-03", "i/pc-04", "i/pc-05"].map((m) => c(m)),
    steps: [
      st("pareja", 0, t("El primer *producto*", "The first *product*"), t("En el instituto hice a mano una web que te decía qué ordenador comprar.", "In high school I hand-coded a site that told you which PC to buy.")),
      st("mano", 2, t("Tus juegos, *tu PC*", "Your games, *your PC*"), t("Elegías juegos, resolución y hercios, y salía una configuración con su presupuesto.", "You picked games, resolution and refresh rate, and got a build with its price.")),
    ],
  },
  {
    id: "fragance", kind: "proyecto", date: "2022-08", when: t("Verano de 2022", "Summer 2022"), name: t("Startup de perfumes", "Perfume startup"), brand: "Fragance", color: "#ad6628", dark: true, tone: "perfume", thumb: "v/frag-4",
    cards: [c("v/frag-3"), c("v/frag-4", { sound: true }), c("v/frag-1"), c("v/frag-2"), c("i/frag-01"), c("i/frag-02")],
    steps: [
      st("trailer", 1, t("Perfumes por *suscripción*", "Perfume by *subscription*"), t("Mi primera empresa, con mi mejor amigo: un perfume nuevo cada mes por 11,99 €.", "My first company, with my best friend: a new perfume every month for €11.99."), "kickstarter"),
      st("fila", 4, t("Las cuentas, *una a una*", "Every number, *one by one*"), t("Aprendí a calcular márgenes, envíos y coste de los anuncios antes de vender.", "I learned to work out margins, shipping and ad costs before selling.")),
    ],
  },
  {
    id: "nilo", kind: "proyecto", date: "2022-11", when: t("Noviembre de 2022", "November 2022"), name: t("Plataforma de inglés online", "Online English platform"), brand: "Nilo Academy", color: "#1f6fb2", thumb: "i/nilo-06",
    cards: ["i/nilo-06", "i/nilo-07", "i/nilo-03", "v/nilo-reel", "i/nilo-11", "i/nilo-13", "i/nilo-08", "i/nilo-12", "i/nilo-09"].map((m) => c(m)),
    steps: [
      st("fila", 0, t("Una academia desde *mi mesa*", "An academy from *my desk*"), t("Monté una academia de inglés online: producto, contenido, ventas y equipo.", "I built an online English academy: product, content, sales and team.")),
      st("fila", 1, t("La plataforma, *mía*", "The platform, *my own*"), t("Plan de estudio personal, repetición espaciada, escucha y escritura.", "Personal study plans, spaced repetition, listening and writing.")),
      st("cascada", 4, t("187.000 personas en *Instagram*", "187,000 people on *Instagram*"), t("Un reel llegó a 3,4 millones de vistas. En TikTok, otros 163.600 seguidores.", "One reel reached 3.4 million views. On TikTok, another 163,600 followers.")),
      st("fila", 7, t("Hasta tres *profesores*", "Up to three *teachers*"), t("Clases en directo cada semana y prueba de cinco dólares para empezar.", "Live classes every week and a five-dollar trial to get started.")),
      st("cuadricula", 6, t("De Nilo a *Inglix*", "From Nilo to *Inglix*"), t("La marca creció y cambió de nombre y de imagen.", "The brand grew, and took a new name and look.")),
    ],
  },
  {
    id: "tj", kind: "proyecto", date: "2025-02", when: t("Febrero de 2025", "February 2025"), name: t("Estrategia de marca personal", "Personal brand strategy"), brand: "TJ Millionaire Mentor", known: true, color: "#9a6a00", dark: true, tone: "grafito", thumb: "i/tj-03",
    cards: [
      c("v/tj-reel-3"), c("v/tj-hardknocks", { sound: true }), c("v/tj-reel-4"), c("v/tj-reel-2"),
      c("i/tj-05"), c("i/tj-04"), c("i/tj-06"),
      c("i/tj-texto-2"), c("i/tj-03"), c("i/tj-texto-1"), c("i/tj-texto-3"),
      c("i/tj-vegas"), c("i/tj-billar"), c("i/tj-vapi"),
      c("i/tj-puerta"), c("i/tj-foto-1"), c("i/tj-lambo"), c("i/tj-koenigsegg"),
      c("v/tj-yo-reel"), c("v/tj-pantalla"), c("i/tj-foto-la"), c("v/tj-fiesta"), c("v/tj-coches"), c("i/tj-ferrari"),
    ],
    steps: [
      st("trailer", 1, t("Empecé *editando*", "I started by *editing*"), t("El primer encargo de TJ fue un vídeo. Este salió con School of Hard Knocks.", "TJ's first job for me was a video. This one ran with School of Hard Knocks.")),
      st("tablero", 4, t("Un plan *para todo*", "A plan *for everything*"), t("Pasé a llevar su marca personal: la estrategia, el contenido y el embudo que responde a cada mensaje.", "I went on to run his personal brand: the strategy, the content and the funnel that answers every message.")),
      sp(0, [0.5, 0.54], 0, [], t("El viaje empieza en *Galicia*", "The trip starts in *Galicia*"), t("Desde casa, en el norte de España, trabajaba con el equipo de TJ al otro lado del Atlántico.", "From home, in the north of Spain, I worked with TJ's team on the other side of the Atlantic.")),
      sp(1, [0.45, 0.83], 0, [[20, 0.5, 0.33, 0.56, -1.5, 20], [13, 0.165, 0.31, 0.5, -4, 14], [12, 0.84, 0.3, 0.5, 3.5, 15], [21, 0.25, 0.73, 0.42, 3, 22], [19, 0.79, 0.73, 0.36, -2.5, 23]], t("Primera parada: *Los Ángeles*", "First stop: *Los Angeles*"), t("Me fui a trabajar con TJ y su equipo en persona. El portátil, siempre abierto.", "I went to work with TJ and his team in person. Laptop always open.")),
      sp(1, [0.3, 0.84], -16, [[14, 0.17, 0.36, 0.6, -3, 16], [23, 0.58, 0.25, 0.43, 1.5, 14], [18, 0.58, 0.72, 0.5, -2, 22], [16, 0.85, 0.57, 0.6, 2.5, 20]], t("Sábados entre *superdeportivos*", "Saturdays among *supercars*"), t("Encuentros de coches y vídeos grabados allí mismo.", "Car meets, and videos filmed right there.")),
      sp(2, [0.44, 0.83], 0, [[17, 0.8, 0.4, 0.68, 2.5, 22], [22, 0.47, 0.3, 0.43, -1.5, 14], [11, 0.16, 0.38, 0.6, -3, 18]], t("*Las Vegas*, con Koenigsegg", "*Las Vegas*, with Koenigsegg"), t("Noviembre de 2025. En el Concours del Wynn conocí a Christian von Koenigsegg.", "November 2025. At the Wynn Concours I met Christian von Koenigsegg.")),
      sp(3, [0.3, 0.55], 0, [[15, 0.79, 0.48, 0.86, 2, 20]], t("Y a vivir *en el Caribe*", "And on to life *in the Caribbean*"), t("De abril a diciembre de 2026 viví y trabajé en República Dominicana.", "From April to December 2026 I lived and worked in the Dominican Republic.")),
    ],
  },
  {
    id: "eve", kind: "proyecto", date: "2025-05", when: t("Mediados de 2025", "Mid 2025"), name: t("Marca de contenido con IA", "AI content brand"), brand: "Eve Keita", color: "#6d5be8", tone: "lila", thumb: "i/eve-01",
    cards: [
      c("v/eve-1"), c("v/eve-2"), c("v/eve-3"),
      c("i/eve-03"),
      c("i/eve-06", { pops: [{ m: "i/eve-r-155", lens: "i/eve-v-155", box: [33.30, 70.52, 33.40, 29.48] }, { m: "i/eve-r-60", lens: "i/eve-v-60", box: [33.30, 40.88, 33.40, 29.54] }, { m: "i/eve-r-390", lens: "i/eve-v-390", box: [66.70, 40.88, 33.30, 29.54] }] }),
      c("i/eve-04"),
      c("v/eve-s-avatar", { sound: true }), c("v/eve-s-14", { sound: true }), c("v/eve-s-18", { sound: true }), c("v/eve-s-avatar-2", { sound: true }),
    ],
    steps: [
      st("curvo", 1, t("Una marca de IA, *desde cero*", "An AI brand *from scratch*"), t("Estrategia, guiones, edición e imagen. Eve ponía la cámara y la voz.", "Strategy, scripts, editing and look. Eve brought the camera and the voice.")),
      st("foco", 4, t("Reels de *390.000 vistas*", "Reels with *390,000 views*"), t("Otros llegaron a 155.000 y 60.500 vistas.", "Others reached 155,000 and 60,500 views.")),
    ],
  },
  {
    id: "premier-care", kind: "proyecto", date: "2025-08", when: t("Agosto de 2025", "August 2025"), name: t("IA para empresas", "AI for business"), brand: "Premier Care", color: "#3369e0", tone: "clinica", thumb: "i/pre-09",
    cards: ["i/pre-09", "i/pre-02", "i/pre-03", "i/pre-04", "i/pre-05", "i/pre-06", "i/pre-07", "i/pre-08"].map((m) => c(m)),
    mac: ["i/mac-09", "i/mac-02", "i/mac-03", "i/mac-04", "i/mac-05", "i/mac-06", "i/mac-07"],
    steps: [
      sm(0, { yaw: -18, pitch: 6, size: 0.69, fx: 0, fy: -8.3 }, 0, t("Una agencia de cuidados, *con IA*", "A care agency, *with AI*"), t("Dirigí el proyecto entero: propuesta, venta, arquitectura y entrega.", "I led the whole project: proposal, sale, architecture and delivery.")),
      sm(0, { yaw: 20, pitch: 2, size: 1.28, fx: -27.3, fy: 18.7, dx: -0.455, dy: -0.4 }, 0, t("Cada visita, *al momento*", "Every visit, *live*"), t("Controla el EVV, el registro oficial de cada visita. Si falta un fichaje, avisa por mensaje y por voz.", "It tracks EVV, the official record of every visit. If a clock-in is missing, it sends a text and a voice call.")),
      sm(1, { yaw: -24, pitch: 4, size: 1.16, fx: -27.3, fy: 18.7, dx: -0.47, dy: -0.43 }, 1, t("Cómo va *cada semana*", "How *every week* is going"), t("El cumplimiento día a día, para ver dónde se cae.", "Compliance day by day, to see where it drops.")),
      sm(2, { yaw: 10, pitch: -6, size: 1.38, fx: -27.3, fy: 18.7, dx: -0.47, dy: -0.43 }, 2, t("Quién necesita *ayuda*", "Who needs *help*"), t("Ordena a los cuidadores por cumplimiento y activa sus recordatorios.", "It ranks caregivers by compliance and switches on their reminders.")),
      sm(3, { yaw: -7, pitch: 3, size: 0.95, fx: -27.3, fy: 18.7, dx: -0.475, dy: -0.425 }, 4, t("Nóminas que *cuadran solas*", "Payroll that *checks itself*"), t("Compara lo programado, lo hecho y lo autorizado, paciente a paciente.", "It compares scheduled, completed and authorized hours for every patient.")),
      sm(5, { yaw: 17, pitch: 5, size: 1.24, fx: -27.3, fy: 18.7, dx: -0.455, dy: -0.4 }, 5, t("Una IA que *pregunta cómo estás*", "AI that *asks how you are*"), t("Llama a los pacientes cada mes y señala a quién hay que atender.", "It calls patients every month and flags who needs attention.")),
      sm(6, { yaw: 0, pitch: 5, size: 0.69, fx: 0, fy: -8.3 }, 6, t("Cinco módulos, *un panel*", "Five modules, *one dashboard*"), t("Para unos 230 cuidadores y 200 pacientes.", "For around 230 caregivers and 200 patients.")),
    ],
  },
  {
    id: "jj-smith", kind: "proyecto", date: "2025-10", when: t("Otoño de 2025", "Autumn 2025"), name: t("Marca y venta de suplementos", "Brand & supplement sales"), brand: "JJ Smith", known: true, color: "#a53fc7", thumb: "i/jj-01",
    cards: ["i/jj-01", "v/jj-7779", "v/jj-7420", "v/jj-7416", "v/jj-7419", "v/jj-7418", "i/supp-02", "i/supp-03", "i/supp-01"].map((m) => c(m)),
    steps: [
      st("fila", 0, t("El plató, *en casa*", "The studio, *at home*"), t("Montamos los rodajes de JJ Smith, autora superventas del New York Times.", "We set up the shoots for JJ Smith, a New York Times bestselling author.")),
      st("curvo", 3, t("Luz, cámara, *cocina*", "Lights, camera, *kitchen*"), t("Contenido grabado y dirigido durante mi estancia en Estados Unidos.", "Content filmed and directed during my stay in the United States.")),
      st("fila", 6, t("Y vender *sus suplementos*", "Then, *the supplements*"), t("Estrategia y páginas de venta para Hormone Focus, el suplemento de JJ Smith.", "Strategy and sales pages for Hormone Focus, JJ Smith's supplement.")),
      st("fila", 7, t("Primero, *el móvil*", "Phone *first*"), t("La misma historia, pensada para el pulgar.", "The same story, built for the thumb.")),
      st("fila", 8, t("Una oferta *que se entiende*", "An offer *that makes sense*"), t("Un bote o el kit de 60 días, con el precio por día a la vista.", "One bottle or the 60-day kit, with the price per day in plain sight.")),
    ],
  },
  {
    id: "ia-video", kind: "proyecto", date: "2025-11", when: t("Noviembre de 2025", "November 2025"), name: t("Vídeos y avatares con IA", "AI videos & avatars"), color: "#d42a63", dark: true, thumb: "v/sterrato",
    // primero los nueve avatares en bucle (fila de arriba y fila de abajo, mezclados); después los tres anuncios y el vídeo de yoga, con sonido; al final el Lamborghini: el vídeo terminado y sus ocho escenas
    cards: [...["rubia", "senor", "yoga", "gorra", "trenzas", "azul", "verde", "monte", "morado"].map((m) => c(`v/av-${m}`, m === "monte" ? { label: t("El original", "The original") } : {})),
      ...["v/ad-s-3", "v/ad-s-1", "v/ad-s-2", "v/yoga"].map((m) => c(m, { sound: true })), c("v/sterrato", { sound: true }), ...[4, 6, 1, 8, 3, 2, 7, 5].map((n) => c(`v/la-${n}`)),
      ...["puerto", "coche", "espejo", "rodaje"].map((m) => c(`v/va-${m}`))],
    steps: [
      st("avatares", 0, t("Avatares *con IA*", "AI *avatars*"), t("Caras, voces y lugares creados con IA, sin grabar nada.", "Faces, voices and places made with AI, with nothing filmed.")),
      st("trio", 9, t("Anuncios que *hablan solos*", "Ads that *speak for themselves*"), t("Tres anuncios completos protagonizados por avatares.", "Three full ads starring avatars.")),
      st("flujo", 12, t("De una descripción *a un vídeo*", "From a description *to a video*"), t("Así se crea un avatar: se describe, se le da un producto y un guion, y empieza a hablar.", "How an avatar is made: describe it, hand it a product and a script, and it starts talking.")),
      st("vidas", 7, t("Un avatar, *muchas vidas*", "One avatar, *many lives*"), t("La misma cara en otro lugar, con otra ropa y otra luz.", "The same face in another place, with other clothes and other light.")),
      st("rodaje", 13, t("Nada de esto *se grabó*", "None of this *was filmed*"), t("Ocho escenas creadas con IA y montadas en un solo vídeo de un Lamborghini Sterrato.", "Eight AI-made scenes cut into a single Lamborghini Sterrato video.")),
    ],
  },
  {
    id: "yobody", kind: "proyecto", date: "2025-12", when: t("Finales de 2025", "Late 2025"), name: t("App de coaching con IA", "AI coaching app"), brand: "Yobody", color: "#c94a1c", tone: "melocoton", thumb: "i/ya-mini",
    // las cards solo se ven si el navegador no puede con el 3D
    cards: ["i/ya-mike", "i/ya-jj", "i/ya-toni", "i/ya-c6", "i/ya-ask", "i/ya-llamada", "i/ya-plan", "i/ya-comunidad", "i/ya-ranking", "i/ya-panel", "i/ya-estudio-mike", "i/ya-estudio-toni"].map((m) => c(m)),
    steps: [
      sa("coaches", "curvo", 1, t("Una app, *muchos coaches*", "One app, *many coaches*"), t("Yobody crea el gemelo de IA de un coach. Cada uno tiene su propia edición, con su marca, su método y su voz.", "Yobody builds a coach's AI twin. Each one gets their own edition, with their brand, their method and their voice.")),
      sa("cerebro", "curvo", 3, t("Un cerebro *que está en todo*", "A brain *that misses nothing*"), t("Cada mañana pregunta por el peso, las comidas, el agua, los pasos y el sueño. La IA lo mide todo y sabe cómo va cada persona.", "Every morning it asks about weight, meals, water, steps and sleep. The AI measures it all and knows how each person is doing.")),
      sa("ask", "curvo", 4, t("Pregúntale *lo que sea*", "Ask her *anything*"), t("Ask JJ responde a cualquier hora, con el método de JJ y el plan de esa persona delante.", "Ask JJ answers at any hour, with JJ's method and that person's plan in front of it.")),
      sa("llamada", "curvo", 5, t("Y dos veces por semana, *te llama*", "And twice a week, *she calls you*"), t("Es una IA con la voz de JJ y su misma forma de pensar. Repasa la semana contigo. Contesta y escucha.", "It's an AI with JJ's voice and her way of thinking. It goes over your week with you. Pick up and listen.")),
      sa("comunidad", "curvo", 7, t("Nadie lo hace *a solas*", "Nobody does it *alone*"), t("Una comunidad, una clasificación para motivarse y un plan para cada día.", "A community, a leaderboard to stay motivated and a plan for every day.")),
      sa("panel", "fila", 9, t("Todo, *en un panel*", "All of it, *in one dashboard*"), t("El equipo ve cada cliente, cada llamada y cada aviso, de todos los coaches a la vez.", "The team sees every customer, every call and every alert, across all coaches at once.")),
      sa("ediciones", "fila", 10, t("Un coach nuevo, *una edición nueva*", "A new coach, *a new edition*"), t("Colores, fotos y textos se configuran desde el panel, y la app entera cambia con ellos.", "Colors, photos and copy are set from the dashboard, and the whole app changes with them.")),
    ],
  },
  {
    id: "game-tape", kind: "proyecto", date: "2026-11", when: t("Noviembre de 2026", "November 2026"), name: t("Marketing y productos digitales con IA", "AI marketing & digital products"), brand: "Game Tape", color: "#e11d1d", thumb: "i/rickey-04",
    cards: ["i/rickey-04", "i/rickey-06", "i/rickey-05", "i/rickey-07", "i/rickey-03", "i/rickey-01", "i/rickey-02"].map((m) => c(m)),
    steps: [
      st("fila", 0, t("Una página *en un día*", "One page, *one day*"), t("La web de venta de Rickey Brown, de cero a terminada el 20 de noviembre.", "Rickey Brown's sales page, from nothing to finished on November 20.")),
      st("fila", 1, t("Pensada para *comprar*", "Made for *buying*"), t("Página, pago y oferta posterior, todo desde el teléfono.", "Page, checkout and follow-up offer, all from the phone.")),
      st("fila", 4, t("Cuatro ofertas, *una escalera*", "Four offers, *one ladder*"), t("De una guía de 27 dólares a trabajar mano a mano con Rickey.", "From a 27-dollar guide to working one on one with Rickey.")),
      st("cascada", 5, t("Y los *cursos*", "And the *courses*"), t("Diapositivas, guiones y producción para enseñar a vender en TikTok Shop.", "Slides, scripts and production to teach selling on TikTok Shop.")),
    ],
  },
];

export const ui = {
  menu: { inicio: t("Inicio", "Home"), trayectoria: t("Trayectoria", "Journey"), capacidades: t("Capacidades", "Skills"), sobre: t("Sobre mí", "About") },
  talk: t("Hablemos", "Let's talk"),
  start: t("Empezar el recorrido", "Start the journey"),
  timeline: t("Línea de tiempo", "Timeline"),
  soon: t("Esta sección se construye en la fase 7.", "This section is built in phase 7."),
  contact: t("Aquí irán tu correo y tus enlaces.", "Your email and links go here."),
  unmute: t("Activar sonido", "Play with sound"),
  mute: t("Quitar sonido", "Mute"),
  answer: t("Contestar", "Answer"),
  hang: t("Colgar", "Hang up"),
  calling: t("Llamada entrante", "Incoming call"),
  live: t("En llamada", "On call"),
  volume: t("Volumen", "Volume"),
  kickstarter: t("Proyecto en Kickstarter", "Kickstarter project"),
  close: t("Cerrar", "Close"),
  back: t("Volver al recorrido", "Back to the journey"),
};
