// ===== Datos y configuración del juego =====
const SEASON_LENGTH = 12;          // un turno = un mes
const MAX_AGE = 39;                // edad límite de carrera
const SAVE_KEY = "carrera-tenis-save-v2";
const LEGACY_SAVE_KEY = "carrera-tenis-save-v1";
const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const SURFACES = ["Dura", "Tierra batida", "Hierba", "Dura cubierta"];
const EQUIPMENT_CAP = 0.06;        // ventaja máxima total del material en un partido

const ATTRIBUTES_META = [
  { key: "serve", label: "Saque", icon: "🚀" },
  { key: "groundstroke", label: "Fondo", icon: "💥" },
  { key: "net", label: "Red/Toque", icon: "🕸️" },
  { key: "physical", label: "Físico", icon: "⚡" },
  { key: "mental", label: "Mental", icon: "🧠" }
];

const PLAYER_STYLE_PROFILES = {
  "Polivalente": { serve: 50, groundstroke: 50, net: 50, physical: 50, mental: 50, desc: "Equilibrado en todas las facetas y superficies." },
  "Agresivo":    { serve: 54, groundstroke: 55, net: 48, physical: 47, mental: 46, desc: "Busca dominar con saque y derecha ganadora." },
  "Control":     { serve: 48, groundstroke: 54, net: 49, physical: 49, mental: 52, desc: "Construye el punto con precisión y paciencia." },
  "Defensivo":   { serve: 46, groundstroke: 50, net: 47, physical: 56, mental: 53, desc: "Muro desde el fondo: devuelve todo y agota al rival." },
  "Saque y Red": { serve: 56, groundstroke: 46, net: 56, physical: 47, mental: 47, desc: "Cierra los puntos rápido con voleas y dejadas." }
};

// Cada superficie premia patrones distintos
const SURFACE_STYLES = {
  "Dura":          { swing: { attack: 0.02, control: 0.01, net: 0.01, defend: 0.00 }, stamina: 1.00, fault: 0.00, hint: "Bote regular: premia el equilibrio táctico." },
  "Tierra batida": { swing: { attack: -0.04, control: 0.05, net: -0.04, defend: 0.05 }, stamina: 1.18, fault: -0.02, hint: "Bote alto y lento: premia control, defensa y dejadas." },
  "Hierba":        { swing: { attack: 0.05, control: -0.03, net: 0.06, defend: -0.02 }, stamina: 0.88, fault: 0.03, hint: "Bote bajo y rápido: premia saque, ataque y subir a la red." },
  "Dura cubierta": { swing: { attack: 0.04, control: 0.01, net: 0.03, defend: -0.02 }, stamina: 0.94, fault: 0.01, hint: "Pista rápida bajo techo: el saque manda." }
};

// Situaciones de golpe: dan contexto táctico sin regalar la respuesta con iconos obvios.
const SHOT_SITUATIONS = [
  { id: "high-bounce", icon: "🎾", title: "Bote alto al revés", detail: "La pelota sube mucho sobre tu hombro; cuesta acelerar plano.", swing: { attack: -0.04, control: 0.04, net: -0.02, defend: 0.04 }, surfaces: ["Tierra batida"] },
  { id: "low-bounce", icon: "⚡", title: "Bola baja y rápida", detail: "Apenas levanta del suelo: exige reflejos rápidos o atacar antes de que caiga.", swing: { attack: 0.03, control: -0.02, net: 0.05, defend: -0.02 }, surfaces: ["Hierba", "Dura cubierta"] },
  { id: "short-ball", icon: "🎯", title: "Bola corta del rival", detail: "Tu rival dejó la pelota a mitad de pista y retrocede.", swing: { attack: 0.05, control: -0.01, net: 0.05, defend: -0.03 } },
  { id: "long-rally", icon: "🔁", title: "Intercambio de 15+ golpes", detail: "Las piernas empiezan a pesar y ambos buscáis abrir ángulos.", swing: { attack: -0.02, control: 0.04, net: -0.02, defend: 0.04 }, surfaces: ["Tierra batida", "Dura"] },
  { id: "rival-deep", icon: "🏹", title: "Rival muy atrás al resto", detail: "Se ha pegado a la valla del fondo esperando tu golpe.", swing: { attack: 0.01, control: 0.00, net: 0.03, defend: 0.06 } },
  { id: "loop-ball", icon: "💥", title: "Pelota colgada al centro", detail: "Bola cómoda a media altura para tomar la iniciativa.", swing: { attack: 0.06, control: 0.00, net: 0.03, defend: -0.03 } },
  { id: "pressure", icon: "😬", title: "Punto caliente bajo presión", detail: "El público contiene el aliento: un error aquí cuesta muy caro.", swing: { attack: -0.04, control: 0.04, net: -0.02, defend: 0.04 }, manual: true },
  { id: "second-serve", icon: "🎯", title: "Segundo saque", detail: "No puedes permitirte una doble falta; toca colocar y construir.", swing: { attack: -0.04, control: 0.04, net: -0.01, defend: 0.03 }, manual: true }
];

const COUNTRIES = ["España", "Argentina", "México", "Chile", "Colombia", "Brasil", "Serbia", "Italia", "Francia", "Alemania", "Reino Unido", "Estados Unidos", "Rusia", "Japón", "Corea del Sur", "Australia", "Canadá", "Suiza", "Suecia", "Noruega", "Grecia", "Polonia", "Dinamarca", "Países Bajos"];
const OLYMPIC_HOSTS = ["París 2024", "Los Ángeles 2028", "Brisbane 2032", "Sídney 2036", "Madrid 2040"];
const TENNIS_BRANDS = ["Wilson", "Babolat", "Head", "Yonex", "Dunlop", "Prince", "Tecnifibre", "Lacoste", "Nike", "Adidas", "Asics", "New Balance"];

const RANKS = [
  { name: "Circuito ITF",       minPoints: 0,    position: 1200, rivalOvr: 49 },
  { name: "Circuito Challenger",minPoints: 60,   position: 450,  rivalOvr: 59 },
  { name: "Top 200 ATP",        minPoints: 250,  position: 200,  rivalOvr: 67 },
  { name: "Top 100 ATP",        minPoints: 650,  position: 100,  rivalOvr: 74 },
  { name: "Top 30 Mundial",     minPoints: 1800, position: 30,   rivalOvr: 82 },
  { name: "Top 10 Mundial",     minPoints: 3800, position: 10,   rivalOvr: 88 },
  { name: "Leyenda del Tenis",  minPoints: 7500, position: 1,    rivalOvr: 93 }
];

// ===== Calendario completo: ITF -> Challenger -> ATP 250 -> ATP 500 -> Masters 1000 -> Grand Slam =====
const TOURNAMENTS = [
  // Enero (0)
  { id: "itf-manacor",          name: "ITF M25 Manacor",                  tier: "ITF Futures",      month: 0,  surface: "Dura",          country: "España",         minPoints: 0,    awards: [40, 22, 12, 6],        prizes: [45, 25, 14, 8],       cost: 12, field: 49, pool: "local" },
  { id: "challenger-noumea",    name: "Challenger de Numea",              tier: "ATP Challenger",   month: 0,  surface: "Dura",          country: "Francia",        minPoints: 35,   awards: [100, 60, 35, 18],      prizes: [115, 68, 38, 20],     cost: 22, field: 60, pool: "challenger" },
  { id: "brisbane-international", name: "Brisbane International",         tier: "ATP 250",          month: 0,  surface: "Dura",          country: "Australia",      minPoints: 180,  awards: [250, 150, 90, 45],     prizes: [260, 150, 90, 50],    cost: 38, field: 68, pool: "pro" },
  { id: "australian-open",      name: "Australian Open",                  tier: "Grand Slam",       month: 0,  surface: "Dura",          country: "Australia",      minPoints: 850,  awards: [2000, 1200, 720, 360], prizes: [2200, 1250, 680, 350],cost: 95, field: 87, pool: "elite" },
  // Febrero (1)
  { id: "itf-buenos-aires",     name: "ITF M25 Buenos Aires",             tier: "ITF Futures",      month: 1,  surface: "Tierra batida", country: "Argentina",      minPoints: 0,    awards: [40, 22, 12, 6],        prizes: [45, 25, 14, 8],       cost: 12, field: 50, pool: "local" },
  { id: "challenger-pau",       name: "Teréga Open Pau-Pyrénées",         tier: "ATP Challenger",   month: 1,  surface: "Dura cubierta", country: "Francia",        minPoints: 35,   awards: [100, 60, 35, 18],      prizes: [115, 68, 38, 20],     cost: 22, field: 60, pool: "challenger" },
  { id: "open-sud-de-france",   name: "Open Sud de France",               tier: "ATP 250",          month: 1,  surface: "Dura cubierta", country: "Francia",        minPoints: 180,  awards: [250, 150, 90, 45],     prizes: [260, 150, 90, 50],    cost: 38, field: 67, pool: "pro" },
  { id: "rotterdam-open",       name: "ABN AMRO Open Rotterdam",          tier: "ATP 500",          month: 1,  surface: "Dura cubierta", country: "Países Bajos",   minPoints: 450,  awards: [500, 300, 180, 90],    prizes: [520, 300, 175, 95],   cost: 55, field: 76, pool: "pro" },
  // Marzo (2)
  { id: "challenger-phoenix",   name: "Arizona Tennis Classic",           tier: "ATP Challenger",   month: 2,  surface: "Dura",          country: "Estados Unidos", minPoints: 35,   awards: [110, 65, 38, 20],      prizes: [130, 75, 42, 22],     cost: 25, field: 62, pool: "challenger" },
  { id: "acapulco-open",        name: "Abierto Mexicano Telcel",          tier: "ATP 500",          month: 2,  surface: "Dura",          country: "México",         minPoints: 450,  awards: [500, 300, 180, 90],    prizes: [520, 300, 175, 95],   cost: 55, field: 76, pool: "pro" },
  { id: "indian-wells",         name: "BNP Paribas Open Indian Wells",    tier: "ATP Masters 1000", month: 2,  surface: "Dura",          country: "Estados Unidos", minPoints: 850,  awards: [1000, 600, 360, 180],  prizes: [1100, 620, 340, 180], cost: 80, field: 83, pool: "elite" },
  { id: "miami-open",           name: "Miami Open",                       tier: "ATP Masters 1000", month: 2,  surface: "Dura",          country: "Estados Unidos", minPoints: 850,  awards: [1000, 600, 360, 180],  prizes: [1100, 620, 340, 180], cost: 80, field: 83, pool: "elite" },
  // Abril (3)
  { id: "itf-reus",             name: "ITF M25 Reus",                     tier: "ITF Futures",      month: 3,  surface: "Tierra batida", country: "España",         minPoints: 0,    awards: [40, 22, 12, 6],        prizes: [45, 25, 14, 8],       cost: 12, field: 50, pool: "local" },
  { id: "marrakech-open",       name: "Grand Prix Hassan II",             tier: "ATP 250",          month: 3,  surface: "Tierra batida", country: "Internacional",  minPoints: 180,  awards: [250, 150, 90, 45],     prizes: [260, 150, 90, 50],    cost: 38, field: 67, pool: "pro" },
  { id: "barcelona-open",       name: "Barcelona Open Banc Sabadell",     tier: "ATP 500",          month: 3,  surface: "Tierra batida", country: "España",         minPoints: 450,  awards: [500, 300, 180, 90],    prizes: [520, 300, 175, 95],   cost: 55, field: 77, pool: "pro" },
  { id: "monte-carlo",          name: "Rolex Monte-Carlo Masters",        tier: "ATP Masters 1000", month: 3,  surface: "Tierra batida", country: "Francia",        minPoints: 850,  awards: [1000, 600, 360, 180],  prizes: [1100, 620, 340, 180], cost: 80, field: 83, pool: "elite" },
  // Mayo (4)
  { id: "challenger-turin",     name: "Piemonte Open Turin",              tier: "ATP Challenger",   month: 4,  surface: "Tierra batida", country: "Italia",         minPoints: 35,   awards: [110, 65, 38, 20],      prizes: [130, 75, 42, 22],     cost: 25, field: 61, pool: "challenger" },
  { id: "lyon-open",            name: "Lyon Open",                        tier: "ATP 250",          month: 4,  surface: "Tierra batida", country: "Francia",        minPoints: 180,  awards: [250, 150, 90, 45],     prizes: [260, 150, 90, 50],    cost: 38, field: 67, pool: "pro" },
  { id: "madrid-open",          name: "Mutua Madrid Open",                tier: "ATP Masters 1000", month: 4,  surface: "Tierra batida", country: "España",         minPoints: 850,  awards: [1000, 600, 360, 180],  prizes: [1100, 620, 340, 180], cost: 80, field: 84, pool: "elite" },
  { id: "rome-open",            name: "Internazionali BNL d'Italia",      tier: "ATP Masters 1000", month: 4,  surface: "Tierra batida", country: "Italia",         minPoints: 850,  awards: [1000, 600, 360, 180],  prizes: [1100, 620, 340, 180], cost: 80, field: 83, pool: "elite" },
  { id: "roland-garros",        name: "Roland Garros",                    tier: "Grand Slam",       month: 4,  surface: "Tierra batida", country: "Francia",        minPoints: 850,  awards: [2000, 1200, 720, 360], prizes: [2200, 1250, 680, 350],cost: 95, field: 88, pool: "elite" },
  // Junio (5)
  { id: "itf-nottingham",       name: "ITF M25 Nottingham",               tier: "ITF Futures",      month: 5,  surface: "Hierba",        country: "Reino Unido",    minPoints: 0,    awards: [40, 22, 12, 6],        prizes: [45, 25, 14, 8],       cost: 12, field: 50, pool: "local" },
  { id: "challenger-surbiton",  name: "Surbiton Trophy",                  tier: "ATP Challenger",   month: 5,  surface: "Hierba",        country: "Reino Unido",    minPoints: 35,   awards: [100, 60, 35, 18],      prizes: [115, 68, 38, 20],     cost: 22, field: 61, pool: "challenger" },
  { id: "halle-open",           name: "Terra Wortmann Open Halle",        tier: "ATP 500",          month: 5,  surface: "Hierba",        country: "Alemania",       minPoints: 450,  awards: [500, 300, 180, 90],    prizes: [520, 300, 175, 95],   cost: 55, field: 77, pool: "pro" },
  { id: "queens-club",          name: "Queen's Club Championships",       tier: "ATP 500",          month: 5,  surface: "Hierba",        country: "Reino Unido",    minPoints: 450,  awards: [500, 300, 180, 90],    prizes: [520, 300, 175, 95],   cost: 55, field: 77, pool: "pro" },
  // Julio (6)
  { id: "challenger-braunschweig", name: "Brawo Open Braunschweig",       tier: "ATP Challenger",   month: 6,  surface: "Tierra batida", country: "Alemania",       minPoints: 35,   awards: [100, 60, 35, 18],      prizes: [115, 68, 38, 20],     cost: 22, field: 60, pool: "challenger" },
  { id: "bastad-open",          name: "Nordea Open Båstad",               tier: "ATP 250",          month: 6,  surface: "Tierra batida", country: "Suecia",         minPoints: 180,  awards: [250, 150, 90, 45],     prizes: [260, 150, 90, 50],    cost: 38, field: 68, pool: "pro" },
  { id: "hamburg-open",         name: "Hamburg European Open",            tier: "ATP 500",          month: 6,  surface: "Tierra batida", country: "Alemania",       minPoints: 450,  awards: [500, 300, 180, 90],    prizes: [520, 300, 175, 95],   cost: 55, field: 75, pool: "pro" },
  { id: "wimbledon",            name: "Wimbledon",                        tier: "Grand Slam",       month: 6,  surface: "Hierba",        country: "Reino Unido",    minPoints: 850,  awards: [2000, 1200, 720, 360], prizes: [2200, 1250, 680, 350],cost: 95, field: 88, pool: "elite" },
  // Agosto (7) - Juegos Olímpicos también caen en mes 7 cada 4 años
  { id: "itf-cordoba",          name: "ITF M25 Córdoba",                  tier: "ITF Futures",      month: 7,  surface: "Dura",          country: "España",         minPoints: 0,    awards: [40, 22, 12, 6],        prizes: [45, 25, 14, 8],       cost: 12, field: 51, pool: "local" },
  { id: "washington-open",      name: "Mubadala Citi DC Open",            tier: "ATP 500",          month: 7,  surface: "Dura",          country: "Estados Unidos", minPoints: 450,  awards: [500, 300, 180, 90],    prizes: [520, 300, 175, 95],   cost: 55, field: 75, pool: "pro" },
  { id: "canadian-open",        name: "National Bank Open",               tier: "ATP Masters 1000", month: 7,  surface: "Dura",          country: "Canadá",         minPoints: 850,  awards: [1000, 600, 360, 180],  prizes: [1100, 620, 340, 180], cost: 80, field: 83, pool: "elite" },
  { id: "cincinnati-open",      name: "Cincinnati Open",                  tier: "ATP Masters 1000", month: 7,  surface: "Dura",          country: "Estados Unidos", minPoints: 850,  awards: [1000, 600, 360, 180],  prizes: [1100, 620, 340, 180], cost: 80, field: 83, pool: "elite" },
  // Septiembre (8)
  { id: "challenger-sevilla",   name: "Copa Sevilla Challenger",          tier: "ATP Challenger",   month: 8,  surface: "Tierra batida", country: "España",         minPoints: 35,   awards: [100, 60, 35, 18],      prizes: [115, 68, 38, 20],     cost: 22, field: 61, pool: "challenger" },
  { id: "winston-salem-open",   name: "Winston-Salem Open",               tier: "ATP 250",          month: 8,  surface: "Dura",          country: "Estados Unidos", minPoints: 180,  awards: [250, 150, 90, 45],     prizes: [260, 150, 90, 50],    cost: 38, field: 68, pool: "pro" },
  { id: "us-open",              name: "US Open",                          tier: "Grand Slam",       month: 8,  surface: "Dura",          country: "Estados Unidos", minPoints: 850,  awards: [2000, 1200, 720, 360], prizes: [2200, 1250, 680, 350],cost: 95, field: 88, pool: "elite" },
  // Octubre (9)
  { id: "challenger-seoul",     name: "Seoul Open Challenger",            tier: "ATP Challenger",   month: 9,  surface: "Dura",          country: "Corea del Sur",  minPoints: 35,   awards: [100, 60, 35, 18],      prizes: [115, 68, 38, 20],     cost: 22, field: 60, pool: "challenger" },
  { id: "chengdu-open",         name: "Chengdu Open",                     tier: "ATP 250",          month: 9,  surface: "Dura",          country: "China",          minPoints: 180,  awards: [250, 150, 90, 45],     prizes: [260, 150, 90, 50],    cost: 38, field: 68, pool: "pro" },
  { id: "beijing-open",         name: "China Open · Beijing",             tier: "ATP 500",          month: 9,  surface: "Dura",          country: "China",          minPoints: 450,  awards: [500, 300, 180, 90],    prizes: [520, 300, 175, 95],   cost: 55, field: 76, pool: "pro" },
  { id: "japan-open",           name: "Japan Open Tokyo",                 tier: "ATP 500",          month: 9,  surface: "Dura",          country: "Japón",          minPoints: 450,  awards: [500, 300, 180, 90],    prizes: [520, 300, 175, 95],   cost: 55, field: 76, pool: "pro" },
  // Noviembre (10) - Copa Davis también aparece en noviembre
  { id: "itf-santiago",         name: "ITF M25 Santiago",                 tier: "ITF Futures",      month: 10, surface: "Tierra batida", country: "Chile",          minPoints: 0,    awards: [40, 22, 12, 6],        prizes: [45, 25, 14, 8],       cost: 12, field: 50, pool: "local" },
  { id: "basel-open",           name: "Swiss Indoors Basel",              tier: "ATP 500",          month: 10, surface: "Dura cubierta", country: "Suiza",          minPoints: 450,  awards: [500, 300, 180, 90],    prizes: [520, 300, 175, 95],   cost: 55, field: 76, pool: "pro" },
  { id: "shanghai-masters",     name: "Shanghai Rolex Masters",           tier: "ATP Masters 1000", month: 10, surface: "Dura",          country: "China",          minPoints: 850,  awards: [1000, 600, 360, 180],  prizes: [1100, 620, 340, 180], cost: 80, field: 83, pool: "elite" },
  { id: "paris-masters",        name: "Rolex Paris Masters",              tier: "ATP Masters 1000", month: 10, surface: "Dura cubierta", country: "Francia",        minPoints: 850,  awards: [1000, 600, 360, 180],  prizes: [1100, 620, 340, 180], cost: 80, field: 83, pool: "elite" },
  // Diciembre (11)
  { id: "challenger-maia",      name: "Maia Open Challenger",             tier: "ATP Challenger",   month: 11, surface: "Tierra batida", country: "Internacional",  minPoints: 35,   awards: [100, 60, 35, 18],      prizes: [115, 68, 38, 20],     cost: 22, field: 60, pool: "challenger" },
  { id: "masters-cup",          name: "Copa de Maestros · ATP Finals",    tier: "Copa de Maestros", month: 11, surface: "Dura cubierta", country: "Italia",         minPoints: 3000, awards: [1500, 900, 500, 250],  prizes: [3600, 2000, 1100, 550],cost: 0, field: 92, pool: "elite", mastersCup: true }
];

// ===== Tienda: material de compra única y equipo técnico con contrato mensual =====
const SHOP_ITEMS = [
  // Staff (contratos con sueldo mensual recurrente)
  { id: "coach-1", name: "Entrenador de academia", brand: "Carlos Moyá", category: "Equipo Técnico (Contrato mensual)", type: "coach", price: 140, monthlyCost: 18, value: 0.25, effect: "+25% progreso técnico · Sueldo $18/mes" },
  { id: "coach-2", name: "Entrenador Grand Slam", brand: "Goran Ivanišević", category: "Equipo Técnico (Contrato mensual)", type: "coach", price: 450, monthlyCost: 55, value: 0.55, effect: "+55% progreso técnico y charla táctica · Sueldo $55/mes" },
  { id: "physio-1", name: "Fisioterapeuta de gira", brand: "Clínica Sport", category: "Equipo Técnico (Contrato mensual)", type: "recovery", price: 180, monthlyCost: 22, value: 0.18, effect: "+18% recuperación y -18% riesgo lesión · Sueldo $22/mes" },
  { id: "nutrition-1", name: "Equipo médico y nutrición élite", brand: "NutriTennis Pro", category: "Equipo Técnico (Contrato mensual)", type: "recovery", price: 420, monthlyCost: 50, value: 0.32, effect: "+32% recuperación y -32% riesgo lesión · Sueldo $50/mes" },
  { id: "psych-1", name: "Psicólogo deportivo", brand: "MindCourt", category: "Equipo Técnico (Contrato mensual)", type: "mentalCoach", price: 260, monthlyCost: 30, value: 0.04, effect: "+4% en tie-breaks y bolas de break · Sueldo $30/mes" },

  // Raquetas (compra única, bonus +3.5% si coincide con tu estilo)
  { id: "racket-1", name: "Pure Drive · 100 in² · 300 g", brand: "Babolat", category: "Raquetas", type: "racket", style: "Agresivo", price: 220, advantage: 0.02, effect: "+2% rendimiento (+4% extra si eres Agresivo)" },
  { id: "racket-2", name: "Blade 98 · 98 in² · 305 g", brand: "Wilson", category: "Raquetas", type: "racket", style: "Control", price: 320, advantage: 0.025, effect: "+2.5% rendimiento (+4% extra si eres Control)" },
  { id: "racket-3", name: "Speed Pro · 100 in² · 310 g", brand: "Head", category: "Raquetas", type: "racket", style: "Defensivo", price: 420, advantage: 0.03, effect: "+3% rendimiento (+4% extra si eres Defensivo)" },
  { id: "racket-4", name: "Pro Staff 97 · 97 in² · 315 g", brand: "Wilson", category: "Raquetas", type: "racket", style: "Saque y Red", price: 440, advantage: 0.03, effect: "+3% rendimiento (+4% extra si eres Saque y Red)" },
  { id: "racket-5", name: "EZONE 98 Tour · Polivalente", brand: "Yonex", category: "Raquetas", type: "racket", style: "Polivalente", price: 400, advantage: 0.03, effect: "+3% rendimiento (+4% extra si eres Polivalente)" },

  // Calzado por superficie (compra única)
  { id: "shoes-hard-1", name: "Zapatillas Dura Club", brand: "Nike", category: "Calzado · Dura", type: "surface", surface: "Dura", price: 80, advantage: 0.015, effect: "+1.5% en pista dura" },
  { id: "shoes-hard-2", name: "Zapatillas Dura Elite", brand: "Asics", category: "Calzado · Dura", type: "surface", surface: "Dura", price: 260, advantage: 0.035, effect: "+3.5% en pista dura" },
  { id: "shoes-clay-1", name: "Zapatillas Tierra Club", brand: "Lotto", category: "Calzado · Tierra batida", type: "surface", surface: "Tierra batida", price: 80, advantage: 0.015, effect: "+1.5% en tierra batida" },
  { id: "shoes-clay-2", name: "Zapatillas Tierra Elite", brand: "Asics", category: "Calzado · Tierra batida", type: "surface", surface: "Tierra batida", price: 260, advantage: 0.035, effect: "+3.5% en tierra batida" },
  { id: "shoes-grass-1", name: "Zapatillas Hierba Club", brand: "Lacoste", category: "Calzado · Hierba", type: "surface", surface: "Hierba", price: 90, advantage: 0.015, effect: "+1.5% en hierba" },
  { id: "shoes-grass-2", name: "Zapatillas Hierba Elite", brand: "Adidas", category: "Calzado · Hierba", type: "surface", surface: "Hierba", price: 280, advantage: 0.035, effect: "+3.5% en hierba" },
  { id: "shoes-indoor-1", name: "Zapatillas Cubierta Club", brand: "Yonex", category: "Calzado · Dura cubierta", type: "surface", surface: "Dura cubierta", price: 90, advantage: 0.015, effect: "+1.5% en cubierta" },
  { id: "shoes-indoor-2", name: "Zapatillas Cubierta Elite", brand: "Wilson", category: "Calzado · Dura cubierta", type: "surface", surface: "Dura cubierta", price: 280, advantage: 0.035, effect: "+3.5% en cubierta" }
];

// ===== Patrocinios con objetivos de temporada =====
const SPONSOR_CONTRACTS = [
  { id: "local-club", name: "Club Deportivo Local", monthly: 12, bonus: 80, objectiveType: "top", target: 400, label: "Entrar al Top 400 ATP" },
  { id: "joma-sport", name: "Joma Tennis", monthly: 28, bonus: 180, objectiveType: "top", target: 150, label: "Alcanzar el Top 150 ATP" },
  { id: "lacoste-tour", name: "Lacoste Pro", monthly: 55, bonus: 420, objectiveType: "titles", target: 1, label: "Ganar al menos 1 título ATP/Challenger en la temporada" },
  { id: "babolat-elite", name: "Babolat Elite Team", monthly: 95, bonus: 850, objectiveType: "top", target: 30, label: "Cerrar o entrar en el Top 30 Mundial" },
  { id: "nike-icon", name: "Nike Global Icon", monthly: 150, bonus: 1600, objectiveType: "slamSemi", target: 1, label: "Llegar a Semifinal o Título de Grand Slam" }
];

// ===== Rivales con datos reales + amplio elenco para evitar "Clasificado 1..20" =====
const RIVAL_STYLES = ["Defensivo", "Agresivo", "Fondista", "Saque y Red"];
const STYLE_INFO = {
  "Defensivo": "devuelve casi todo y alarga el punto",
  "Agresivo": "busca el golpe ganador desde el primer tiro",
  "Fondista": "domina desde el fondo con peso de bola",
  "Saque y Red": "presiona en la red tras cada buen saque"
};

const STAR_RIVALS = [
  { name: "Carlos Alcaraz", seed: 8, style: "Agresivo", brand: "Babolat", country: "España", baseAge: 22 },
  { name: "Jannik Sinner", seed: 9, style: "Agresivo", brand: "Head", country: "Italia", baseAge: 23 },
  { name: "Novak Djokovic", seed: 7, style: "Defensivo", brand: "Head", country: "Serbia", baseAge: 36 },
  { name: "Alexander Zverev", seed: 6, style: "Agresivo", brand: "Head", country: "Alemania", baseAge: 27 },
  { name: "Taylor Fritz", seed: 4, style: "Agresivo", brand: "Head", country: "Estados Unidos", baseAge: 26 },
  { name: "Daniil Medvedev", seed: 5, style: "Defensivo", brand: "Tecnifibre", country: "Rusia", baseAge: 28 },
  { name: "Jack Draper", seed: 4, style: "Agresivo", brand: "Dunlop", country: "Reino Unido", baseAge: 22 },
  { name: "Alex de Minaur", seed: 4, style: "Defensivo", brand: "Wilson", country: "Australia", baseAge: 25 }
];

const PRO_RIVALS = [
  { name: "Casper Ruud", seed: 2, style: "Fondista", brand: "Yonex", country: "Noruega", baseAge: 25 },
  { name: "Andrey Rublev", seed: 2, style: "Agresivo", brand: "Head", country: "Rusia", baseAge: 26 },
  { name: "Holger Rune", seed: 2, style: "Agresivo", brand: "Babolat", country: "Dinamarca", baseAge: 21 },
  { name: "Ben Shelton", seed: 1, style: "Saque y Red", brand: "Yonex", country: "Estados Unidos", baseAge: 21 },
  { name: "Stefanos Tsitsipas", seed: 1, style: "Fondista", brand: "Wilson", country: "Grecia", baseAge: 26 },
  { name: "Tommy Paul", seed: 1, style: "Polivalente", brand: "Yonex", country: "Estados Unidos", baseAge: 27 },
  { name: "Lorenzo Musetti", seed: 1, style: "Control", brand: "Head", country: "Italia", baseAge: 22 },
  { name: "Félix Auger-Aliassime", seed: 0, style: "Agresivo", brand: "Babolat", country: "Canadá", baseAge: 24 },
  { name: "Frances Tiafoe", seed: 0, style: "Agresivo", brand: "Yonex", country: "Estados Unidos", baseAge: 26 },
  { name: "Hubert Hurkacz", seed: 0, style: "Saque y Red", brand: "Yonex", country: "Polonia", baseAge: 27 },
  { name: "Ugo Humbert", seed: 0, style: "Agresivo", brand: "Wilson", country: "Francia", baseAge: 26 },
  { name: "Arthur Fils", seed: 0, style: "Agresivo", brand: "Babolat", country: "Francia", baseAge: 20 },
  { name: "Francisco Cerúndolo", seed: -1, style: "Fondista", brand: "Head", country: "Argentina", baseAge: 26 },
  { name: "Sebastián Báez", seed: -1, style: "Defensivo", brand: "Babolat", country: "Argentina", baseAge: 23 },
  { name: "Alejandro Davidovich", seed: -1, style: "Defensivo", brand: "Head", country: "España", baseAge: 25 },
  { name: "Nicolás Jarry", seed: -1, style: "Agresivo", brand: "Wilson", country: "Chile", baseAge: 28 },
  { name: "Alejandro Tabilo", seed: -1, style: "Control", brand: "Yonex", country: "Chile", baseAge: 27 },
  { name: "Matteo Berrettini", seed: -1, style: "Saque y Red", brand: "Head", country: "Italia", baseAge: 28 },
  { name: "Tallon Griekspoor", seed: -2, style: "Agresivo", brand: "Head", country: "Países Bajos", baseAge: 28 },
  { name: "Denis Shapovalov", seed: -2, style: "Agresivo", brand: "Yonex", country: "Canadá", baseAge: 25 },
  { name: "Kei Nishikori", seed: -2, style: "Control", brand: "Wilson", country: "Japón", baseAge: 34 },
  { name: "João Fonseca", seed: -1, style: "Agresivo", brand: "Yonex", country: "Brasil", baseAge: 18 },
  { name: "Pedro Martínez", seed: -2, style: "Defensivo", brand: "Wilson", country: "España", baseAge: 27 },
  { name: "Roberto Bautista", seed: -2, style: "Defensivo", brand: "Wilson", country: "España", baseAge: 36 }
];

const CHALLENGER_RIVALS = [
  { name: "Martín Landaluce", seed: 2, style: "Agresivo", brand: "Babolat", country: "España", baseAge: 19 },
  { name: "Federico Cina", seed: 1, style: "Control", brand: "Head", country: "Italia", baseAge: 18 },
  { name: "Thiago Tirante", seed: 1, style: "Fondista", brand: "Wilson", country: "Argentina", baseAge: 23 },
  { name: "Rodrigo Pacheco", seed: 0, style: "Control", brand: "Babolat", country: "México", baseAge: 19 },
  { name: "Daniel Galán", seed: 0, style: "Fondista", brand: "Wilson", country: "Colombia", baseAge: 28 },
  { name: "Billy Harris", seed: 0, style: "Saque y Red", brand: "Dunlop", country: "Reino Unido", baseAge: 29 },
  { name: "Harold Mayot", seed: -1, style: "Agresivo", brand: "Tecnifibre", country: "Francia", baseAge: 22 },
  { name: "Mikhail Kukushkin", seed: -1, style: "Defensivo", brand: "Head", country: "Internacional", baseAge: 36 },
  { name: "Maxime Cressy", seed: -1, style: "Saque y Red", brand: "Babolat", country: "Estados Unidos", baseAge: 27 },
  { name: "Seong-chan Hong", seed: -2, style: "Defensivo", brand: "Yonex", country: "Corea del Sur", baseAge: 27 }
];

const LOCAL_RIVALS = [
  { name: "Marc Ortega", seed: 3, style: "Control", brand: "Wilson", country: "España", baseAge: 21 },
  { name: "Lukas Brandt", seed: 2, style: "Agresivo", brand: "Head", country: "Alemania", baseAge: 22 },
  { name: "Teo Valdés", seed: 1, style: "Fondista", brand: "Babolat", country: "Argentina", baseAge: 20 },
  { name: "Iván Petrov", seed: 1, style: "Defensivo", brand: "Yonex", country: "Serbia", baseAge: 24 },
  { name: "Sam Whitaker", seed: 0, style: "Saque y Red", brand: "Dunlop", country: "Reino Unido", baseAge: 23 },
  { name: "Nico Ferrer", seed: -1, style: "Control", brand: "Prince", country: "España", baseAge: 19 },
  { name: "Davide Conti", seed: -2, style: "Fondista", brand: "Head", country: "Italia", baseAge: 25 },
  { name: "Hugo Lemaire", seed: -3, style: "Defensivo", brand: "Tecnifibre", country: "Francia", baseAge: 22 },
  { name: "Kenji Takahashi", seed: -1, style: "Defensivo", brand: "Yonex", country: "Japón", baseAge: 21 },
  { name: "Lucas Almeida", seed: 0, style: "Agresivo", brand: "Babolat", country: "Brasil", baseAge: 20 }
];

const FIRST_NAMES_POOL = ["Mateo", "Leo", "Gabriel", "Adrián", "Julian", "Liam", "Noah", "Marco", "Enzo", "Soren", "Kaito", "Dylan", "Bautista", "Pablo", "Arthur", "Filip"];
const LAST_NAMES_POOL = ["Navarro", "Keller", "Moretti", "Dupont", "Silva", "Kowalski", "Lindqvist", "Bianchi", "Vargas", "Haddad", "Sato", "Mercer", "Rojas", "Petrovic", "Vandenberg", "Arias"];

// ===== Estrategias de punto (sin porcentajes ni spoilers visuales) =====
const matchStrategies = [
  {
    id: "attack",
    title: "🔥 Atacar con potencia",
    serveTitle: "💥 Saque a la T",
    detail: "Acelera la derecha y busca el winner. Mayor desgaste.",
    serveDetail: "Primer saque plano a la línea central: busca ace o bola corta, pero arriesga más falta.",
    energy: -0.55,
    fault: 0.21,
    vs: { "Defensivo": 0.08, "Agresivo": -0.04, "Fondista": 0.03, "Saque y Red": 0.02, "Polivalente": 0.01 },
    winText: "Tu derecha paralela limpia la línea.",
    lossText: "El ataque se escapa por dos dedos."
  },
  {
    id: "control",
    title: "🎯 Peloteo con control",
    serveTitle: "🎯 Saque abierto",
    detail: "Bola profunda y con margen sobre la red. Gasta poca energía.",
    serveDetail: "Saque con efecto hacia fuera para abrir ángulo y dominar con seguridad.",
    energy: -0.20,
    fault: 0.09,
    vs: { "Defensivo": -0.04, "Agresivo": 0.09, "Fondista": 0.02, "Saque y Red": 0.01, "Polivalente": 0.01 },
    winText: "Construyes con paciencia hasta forzar el fallo.",
    lossText: "El rival toma la iniciativa sobre tu bola neutra."
  },
  {
    id: "net",
    title: "🚀 Subir a la red",
    serveTitle: "🚀 Saque y red",
    detail: "Cierra el ángulo con la volea. Castiga a quien juega lejos.",
    serveDetail: "Saque colocado y sprint inmediato hacia la cinta para cerrar el punto en dos golpes.",
    energy: -0.40,
    fault: 0.15,
    vs: { "Defensivo": 0.01, "Agresivo": -0.05, "Fondista": 0.09, "Saque y Red": -0.02, "Polivalente": 0.02 },
    winText: "Volea cortada impecable junto a la red.",
    lossText: "Te pasan con un passing cruzado milimétrico."
  },
  {
    id: "defend",
    title: "🪶 Dejada y defensa",
    serveTitle: "🛡️ Saque al cuerpo",
    detail: "Cambia el ritmo con dejadas, globos o defensa profunda.",
    serveDetail: "Saque incómodo al cuerpo que quita ángulo al restador y asegura el inicio del punto.",
    energy: -0.30,
    fault: 0.07,
    vs: { "Defensivo": 0.04, "Agresivo": 0.05, "Fondista": -0.02, "Saque y Red": 0.07, "Polivalente": 0.02 },
    winText: "Rompes su ritmo con una dejada venenosa.",
    lossText: "Llega a tu cambio de ritmo y te define en la red."
  }
];

// ===== Escenarios narrativos (26 escenarios con cadenas y contexto real) =====
const SCENARIOS = [
  {
    id: "primera-semana", onlyFirst: true,
    title: "📅 Primera Semana en la Academia",
    text: "Acabas de dar el salto al circuito profesional. ¿Cómo enfocas tus primeros entrenamientos?",
    choices: [
      { text: "🚀 Pulir el saque y la potencia", detail: "Sesiones de velocidad y mecánica de servicio. Ganas pegada y saque, pero desgastas energía.", effects: { energy: -14, serve: +6, groundstroke: +4, physical: +2, money: -10 }, log: "Ajustas la mecánica del servicio." },
      { text: "🎯 Precisión, red y lectura táctica", detail: "Ejercicios de pies, voleas y consistencia desde el fondo.", effects: { energy: -10, groundstroke: +5, net: +5, mental: +3, money: -10 }, log: "Mejoras colocación y toque cerca de la red." },
      { text: "💼 Dar clases en el club para hacer caja", detail: "Ingresas dinero para inscripciones y viajes, aunque entrenas menos.", effects: { energy: -8, physical: +2, money: +45 }, log: "Ahorras un buen colchón económico." }
    ]
  },
  {
    id: "entrenamiento",
    title: "🏋️ Bloque de Entrenamiento",
    text: "Tienes una semana limpia sin viajes. ¿Qué área de tu tenis priorizas?",
    choices: [
      { text: "🚀 Clínica de saque y derecha", detail: "Cargas de potencia para hacer más daño con el primer golpe.", effects: { energy: -12, serve: +4, groundstroke: +4 }, log: "Tu saque gana kilómetros por hora." },
      { text: "🕸️ Voleas, dejadas y juego de pies", detail: "Entrenamiento técnico de toque y transiciones a la red.", effects: { energy: -8, net: +5, mental: +2, money: -10 }, log: "Tu mano gana sensibilidad en la red." },
      { text: "⚡ Resistencia física y recuperación", detail: "Trabajo aeróbico controlado y fisioterapia preventiva.", effects: { energy: +16, physical: +4 }, log: "Ganas fondo físico y recargas pilas." }
    ]
  },
  {
    id: "sparring",
    title: "🎽 Partido de Entrenamiento",
    text: "Un jugador del circuito te propone disputar un partido de práctica con público.",
    choices: [
      { text: "🎾 Jugar el partido oficial de exhibición", detail: "Compites de verdad: suma experiencia, algo de dinero y puntos menores.", effects: { energy: -10, money: +25, match: true }, log: "Aceptas el partido de práctica." },
      { text: "🧠 Entrenar patrones tácticos sin marcador", detail: "Repites situaciones de break y tie-break sin desgaste competitivo.", effects: { energy: -4, mental: +4, groundstroke: +3 }, log: "Interiorizas patrones bajo presión." },
      { text: "🛌 Priorizar descanso activo", detail: "Declinas el partido para cuidar el cuerpo antes del torneo del mes.", effects: { energy: +18, physical: +2 }, log: "Llegas más fresco a la competición." }
    ]
  },
  {
    id: "prensa",
    title: "🎙️ Prensa y Redes",
    text: "Un medio deportivo quiere hacerte un reportaje y tus redes piden protagonismo.",
    choices: [
      { text: "🎤 Hacer la entrevista y sesión de fotos", detail: "Subes fama y consigues un bolo pagado, pero pierdes un día de pista.", effects: { energy: -6, fame: +10, money: +35, serve: -1 }, log: "Tu nombre gana fuerza en los medios." },
      { text: "🚫 Rechazar y entrenar a puerta cerrada", detail: "Evitas distracciones y mejoras tu juego, aunque baja algo tu exposición.", effects: { energy: -6, groundstroke: +3, mental: +3, fame: -2 }, log: "Cero ruido: 100% concentrado en la pista." },
      { text: "🏫 Clínic solidario con niños", detail: "Buen ambiente, fama sana y trabajo ligero de toque.", effects: { energy: -3, fame: +7, net: +2, mental: +2 }, log: "Los aficionados locales te ovacionan." }
    ]
  },
  {
    id: "fatiga", when: p => p.energy < 55 && p.injuryMonths === 0,
    title: "⚠️ Sobrecarga en Muñeca y Hombro",
    text: "Encadenar semanas de gira pasa factura: notas un pinchazo al sacar. El médico pide prudencia.",
    choices: [
      { text: "🧊 Parar 4 días y bajar carga", detail: "Descanso real: recuperas energía y reduces riesgo de lesión.", effects: { energy: +22, flags: { fatigueIgnored: false } }, log: "Frenas a tiempo y evitas males mayores." },
      { text: "💊 Infiltrarte y forzar el entrenamiento", detail: "Ganas chispa y fama por tu entrega, pero arriesgas lesión seria.", effects: { energy: -18, groundstroke: +4, fame: +10, risk: true, flags: { fatigueIgnored: true } }, log: "Fuerzas la máquina pese al dolor." },
      { text: "📞 Sesión intensiva con especialista", detail: "Pagas tratamiento avanzado para corregir biomecánica y recuperar.", effects: { energy: +14, physical: +3, money: -65, flags: { fatigueIgnored: false } }, log: "Tratamiento de élite: vuelves más fuerte." }
    ]
  },
  {
    id: "yips-saque", when: p => p.flags.serveCrisis || (p.matchesLost >= 4 && p.attributes.serve < 68 && !p.flags.serveSolved),
    title: "😰 Crisis con el Saque",
    text: "Llevas días dudando en el lanzamiento de bola y las dobles faltas te están costando partidos.",
    choices: [
      { text: "🎥 Grabación biomecánica con especialista", detail: "Pagas análisis de vídeo y corriges el lanzamiento desde cero.", effects: { energy: -8, serve: +6, mental: +4, money: -55, flags: { serveCrisis: false, serveSolved: true } }, log: "Desbloqueas tu mecánica de saque." },
      { text: "🧠 Sesión mental de rutina pre-saque", detail: "Trabajas respiración y enfoque antes de botar la bola.", effects: { energy: -4, mental: +6, serve: +2, flags: { serveCrisis: false, serveSolved: true } }, log: "Recuperas la calma en la línea de saque." },
      { text: "💥 Seguir sacando a máxima potencia", detail: "Confías en que la racha pase a base de repeticiones.", effects: { energy: -14, serve: +3, mental: -2, risk: true }, log: "Sacas por pura inercia, con mucha tensión." }
    ]
  },
  {
    id: "transicion-superficie", when: p => p.turn === 4 || p.turn === 6,
    title: "🌱 Cambio Brusco de Superficie",
    text: "La gira cambia de ritmo y bote esta semana. Toca adaptar apoyos y altura de impacto.",
    choices: [
      { text: "👟 Adaptación específica de desplazamientos", detail: "Practicas deslizamientos o flexión de rodillas según la pista.", effects: { energy: -10, physical: +4, net: +3, money: -20 }, log: "Tus pies ya leen el nuevo bote." },
      { text: "🎯 Ajustar el encordado y control", detail: "Subes o bajas tensión de raqueta y trabajas márgenes.", effects: { energy: -6, groundstroke: +4, mental: +2, money: -15 }, log: "Encuentras el toque exacto de la raqueta." },
      { text: "🧘 Descansar y adaptarte compitiendo", detail: "Ahorras energía para el cuadro del mes.", effects: { energy: +12, mental: +1 }, log: "Guardas piernas para el torneo." }
    ]
  },
  {
    id: "dobles-estrella", when: p => p.fame >= 25,
    title: "🤝 Invitación a Dobles con una Estrella",
    text: "Un jugador consagrado te propone formar pareja de dobles este mes para coger ritmo en la red.",
    choices: [
      { text: "🕸️ Aceptar y jugar el cuadro de dobles", detail: "Mejoras muchísimo reflejos en red, saque y fama, aunque desgasta energía.", effects: { energy: -14, net: +6, serve: +3, fame: +10, money: +70 }, log: "¡Gran semana en dobles! Tu volea da un salto." },
      { text: "🗣️ Entrenar solo unos sets con él", detail: "Aprendes sus trucos de servicio y resto sin cargar partidos oficiales.", effects: { energy: -6, net: +3, mental: +3, fame: +3 }, log: "Aprovechas sus consejos tácticos." },
      { text: "🎯 Declinar para centrarte en individuales", detail: "Prefieres guardar toda tu energía para tu propio cuadro.", effects: { energy: +8, groundstroke: +2 }, log: "Enfoque absoluto en tu carrera individual." }
    ]
  },
  {
    id: "jet-lag", when: p => p.turn === 1 || p.turn === 8 || p.turn === 10,
    title: "✈️ Viaje Transoceánico y Jet Lag",
    text: "El cambio de huso horario entre continentes te deja con el sueño cambiado antes de competir.",
    choices: [
      { text: "🏨 Llegar antes y pagar hotel + fisio", detail: "Te aclimatas con antelación y evitas perder chispa.", effects: { energy: +10, physical: +2, mental: +2, money: -45 }, log: "Llegas adaptado al horario local." },
      { text: "☕ Entrenar fuerte desde el primer día", detail: "Combates el sueño en pista para no perder ritmo de bola.", effects: { energy: -12, groundstroke: +4, mental: +2 }, log: "Sacrificas sueño por ritmo de competición." },
      { text: "😴 Dormir y hacer movilidad ligera", detail: "Recuperas horas de sueño sin exigir a los músculos.", effects: { energy: +16 }, log: "Priorizas el descanso tras el vuelo." }
    ]
  },
  {
    id: "racha-arcilla", when: p => p.lastSurface === "Tierra batida" && p.seasonMatchesWon >= 5 && !p.flags.clayKing,
    title: "🧱 Especialista de Tierra Batida",
    text: "Tu juego en arcilla empieza a ser temido en el vestuario: ganas puntos largos con autoridad.",
    choices: [
      { text: "👑 Asumir el reto físico de la gira", detail: "Refuerzas resistencia y peso de bola para dominar la primavera.", effects: { energy: -10, groundstroke: +5, physical: +5, fame: +12, flags: { clayKing: true } }, log: "Te consolidan como un hueso duro en tierra batida." },
      { text: "🕸️ Añadir dejadas para sorprender", detail: "Aprovechas que tus rivales se alejan de la línea para castigarlos.", effects: { energy: -6, net: +6, mental: +3, fame: +8, flags: { clayKing: true } }, log: "Tu repertorio en tierra ahora es impredecible." }
    ]
  },
  {
    id: "rival",
    title: "🔥 Desafío Directo",
    text: "Un rival de tu generación te reta a un duelo con cámaras y puntos menores en juego.",
    choices: [
      { text: "⚔️ Aceptar el duelo en pista", detail: "Partido tenso de alta exigencia: si ganas, subes fama y ranking.", effects: { energy: -14, match: true, highStakes: true }, log: "Aceptas el cara a cara." },
      { text: "📊 Estudiar sus partidos en vídeo", detail: "Analizas sus patrones al segundo saque y ajustas tu resto.", effects: { energy: -4, mental: +5, groundstroke: +2, money: -15 }, log: "Detectas sus debilidades en vídeo." },
      { text: "🤝 Proponer entreno conjunto", detail: "Compartís pista en buen ambiente y ambos mejoráis.", effects: { energy: -2, physical: +3, net: +3, fame: +4 }, log: "Gran sesión compartida." }
    ]
  },
  {
    id: "clasificatorio",
    title: "🏟️ Partido de Exhibición Regional",
    text: "Un club histórico organiza un partido espectáculo antes del calendario oficial.",
    choices: [
      { text: "✅ Jugarlo a tope", detail: "Buen cheque garantizado y partido para sumar ritmo.", effects: { energy: -10, money: +40, match: true }, log: "Sales a competir ante las gradas llenas." },
      { text: "📸 Solo actos promocionales", detail: "Cobras por acudir sin arriesgar físico.", effects: { energy: +4, money: +55, fame: +8 }, log: "Ingresos rápidos y piernas descansadas." },
      { text: "🏋️ Aprovechar sus pistas para entrenar", detail: "Rechazas el partido y entrenas a puerta cerrada.", effects: { energy: -4, serve: +3, groundstroke: +3 }, log: "Entrenamiento de calidad." }
    ]
  },
  {
    id: "patrocinio", when: p => p.fame >= 15 && (!p.sponsorContractId || p.fame >= 45),
    title: "🤝 Oferta de Patrocinio",
    text: "Tus resultados llaman la atención de marcas deportivas que quieren vestirte y ponerte objetivos de temporada.",
    choices: [
      { text: "✍️ Firmar el mejor contrato disponible", detail: "Aseguras ingresos mensuales fijos y un jugoso bonus si cumples el objetivo anual.", effects: { fame: +10, money: +60, upgradeSponsor: true }, log: "Estrenas acuerdo de patrocinio oficial." },
      { text: "🎾 Pedir menos dinero pero cero actos", detail: "Mantienes libertad total de calendario y mejoras concentración.", effects: { energy: +8, mental: +4, money: +25 }, log: "Priorizas tu tranquilidad deportiva." }
    ]
  },
  {
    id: "cuartos", when: p => p.rankingPoints >= 350,
    title: "📸 Foco Mediático en el Circuito",
    text: "La prensa internacional empieza a seguir tus ruedas de prensa tras tus últimas victorias.",
    choices: [
      { text: "🧠 Rutina mental blindada", detail: "Trabajas con tu psicólogo y llegas sereno al partido del mes.", effects: { energy: +8, mental: +5, match: true }, log: "Aíslas el ruido exterior." },
      { text: "🎙️ Rueda de prensa carismática", detail: "Respondes con desparpajo: sube mucho tu fama y atrae patrocinios.", effects: { energy: -8, fame: +18, money: +80 }, log: "Te conviertes en favorito del público." },
      { text: "🤫 Perfil bajo y entrenamiento silencioso", detail: "Evitas micrófonos para pulir golpes.", effects: { energy: +2, groundstroke: +4, serve: +3, fame: -3 }, log: "Todo el foco en la raqueta." }
    ]
  },
  {
    id: "polemica-arbitral", when: p => p.matchesWon + p.matchesLost >= 8,
    title: "⚖️ Polémica y Presión Mediática",
    text: "Un comentario tuyo sobre el calendario y las pelotas ha generado debate entre los jugadores.",
    choices: [
      { text: "🗣️ Mantener tu postura con argumentos", detail: "Ganas respeto en el vestuario y notoriedad, aunque asumes tensión.", effects: { fame: +12, mental: +3, energy: -5 }, log: "Defiendes a los jugadores ante la prensa." },
      { text: "🕊️ Matizar declaraciones y pasar página", detail: "Cierras el tema rápido para no perder sponsors ni foco.", effects: { fame: +2, money: +20, energy: +4 }, log: "Zanjas la polémica con elegancia." }
    ]
  },
  {
    id: "ultimo-empujon", when: p => p.rankingPoints >= 900 && p.rankingPoints < 3800,
    title: "💡 Mentoría de un Ex Número 1",
    text: "Una leyenda retirada se ofrece a pulir tu juego durante diez días antes de la gira grande.",
    choices: [
      { text: "🏆 Aceptar mentoría completa", detail: "Inversión fuerte, pero mejora todos tus golpes clave y tu lectura en tie-breaks.", effects: { energy: -10, serve: +4, groundstroke: +4, net: +4, mental: +5, money: -140, fame: +10 }, log: "Consejos de campeón: tu tenis sube un peldaño." },
      { text: "🎾 Entrenar con tu método habitual", detail: "Ahorras dinero y sigues puliendo tu plan.", effects: { energy: +4, groundstroke: +3, mental: +2 }, log: "Confías en tu equipo actual." }
    ]
  },
  {
    id: "lesion-grave", priority: true, when: p => p.injuryMonths === 0 && p.turn > 1 && Math.random() < injuryRisk(),
    title: "🏥 Alarma Física: Lesión por Sobrecarga",
    text: "Tras una sesión intensa notas un tirón agudo. Las pruebas confirman lesión y toca elegir tratamiento.",
    choices: [
      { text: "🩺 Rehabilitación corta (2 semanas)", detail: "Reposo y fisio suave para volver cuanto antes.", effects: { energy: +15, physical: -1, fame: -1, injuryMonths: 0.5, flags: { fatigueIgnored: false } }, log: "Baja corta de 2 semanas." },
      { text: "🩺 Rehabilitación funcional (1 mes)", detail: "Control de carga y readaptación segura durante un mes.", effects: { energy: +18, physical: -2, ovr: -1, fame: -2, injuryMonths: 1, flags: { fatigueIgnored: false } }, log: "Un mes de recuperación controlada." },
      { text: "🏥 Tratamiento conservador (3 meses)", detail: "Fisioterapia profunda para evitar recaídas crónicas.", effects: { energy: +25, physical: -3, ovr: -2, fame: -4, injuryMonths: 3, flags: { fatigueIgnored: false } }, log: "Tres meses fuera de las pistas." },
      { text: "⚕️ Cirugía y recuperación larga (6 meses)", detail: "Repara el daño estructural por completo a cambio de medio año de baja.", effects: { energy: +30, physical: -3, ovr: -3, money: -120, fame: -6, injuryMonths: 6, flags: { fatigueIgnored: false } }, log: "Pasas por quirófano: seis meses de rehabilitación." }
    ]
  },
  {
    id: "exhibicion", month: 11,
    title: "🎆 Cierre de Temporada",
    text: "Último mes del año tenístico: puedes jugar una exhibición con gran bolsa o preparar la pretemporada.",
    choices: [
      { text: "🔥 Jugar la exhibición de fin de año", detail: "Gran bolsa de premios y partido competitivo ante el público.", effects: { energy: -16, money: +140, match: true, highStakes: true }, log: "Cierras el año compitiendo bajo los focos." },
      { text: "🏋️ Pretemporada temprana", detail: "Trabajo físico y técnico para arrancar enero como un tiro.", effects: { energy: +6, physical: +4, serve: +3, groundstroke: +3, money: -40 }, log: "Adelantas trabajo de pretemporada." },
      { text: "🏝️ Vacaciones totales y desconexión", detail: "Descansas mente y cuerpo tras un año largo de viajes.", effects: { energy: +30, mental: +4, fame: +3 }, log: "Desconexión necesaria antes de enero." }
    ]
  }
];
