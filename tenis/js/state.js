// ===== Estado de la partida, atributos y guardado =====
function initialAttributesFor(style = "Polivalente") {
  const profile = PLAYER_STYLE_PROFILES[style] || PLAYER_STYLE_PROFILES["Polivalente"];
  return {
    serve: profile.serve,
    groundstroke: profile.groundstroke,
    net: profile.net,
    physical: profile.physical,
    mental: profile.mental
  };
}

function computeSkillFromAttributes(attributes) {
  const vals = ATTRIBUTES_META.map(meta => attributes[meta.key] || 50);
  return clamp(Math.round(average(vals)), 1, 99);
}

function computePlayerOvr(p = player) {
  const attrs = p.attributes || initialAttributesFor(p.style);
  // Media ponderada de los 5 atributos (hasta 99) + ajuste por forma/lesiones/racha
  const weighted = (
    attrs.serve * 0.22 +
    attrs.groundstroke * 0.28 +
    attrs.net * 0.14 +
    attrs.physical * 0.18 +
    attrs.mental * 0.18
  );
  return clamp(Math.round(weighted + (p.ovrBonus || 0)), 1, 99);
}

function newPlayer(name, country = "España", style = "Polivalente") {
  const attributes = initialAttributesFor(style);
  const baseSkill = computeSkillFromAttributes(attributes);
  const p = {
    name, country, style,
    attributes,
    energy: 78, skill: baseSkill, ovr: baseSkill, ovrBonus: 0, fame: 10, money: 140,
    sponsor: 0, sponsorContractId: null, sponsorSeasonBonusPaid: false,
    rank: RANKS[0].name, rankingPoints: 0,
    careerHigh: 1200, monthsAtOne: 0,
    matchesWon: 0, matchesLost: 0,
    vsTop10: { wins: 0, losses: 0 },
    turn: 1, age: 18, season: 1,
    injuryMonths: 0, seasonsMissed: 0,
    seasonPoints: 0, seasonMatchesWon: 0, seasonMatchesLost: 0,
    seasonTitles: 0, seasonSlamSemiOrBetter: 0,
    seasonTournamentEntries: 0, seasonPointsExpired: 0,
    seasonNonTournamentPoints: 0, previousSeasonNonTournamentPoints: 0,
    seasonStartPosition: 1200, seasonStartRankingPoints: 0,
    phase: "scenario",
    currentScenarioId: null,
    usedScenarios: [], onceDone: [], flags: {},
    inventory: [],
    trophies: [],
    medals: [],
    finals: [],
    davisCups: [],
    headToHead: {},
    experience: 0,
    workload: 0,
    lastSurface: "Dura",
    wildcardUsed: false, olympicCalled: false, davisCalled: false
  };
  p.ovr = computePlayerOvr(p);
  return p;
}

let player = newPlayer("");
let tourPlayers = [];
let rankingHistory = [];
let currentSeasonTournamentPoints = {};
let previousSeasonTournamentPoints = {};
let tournamentProcessed = {};
let tournamentResults = {};
let selectedTournamentId = TOURNAMENTS[0].id;
// Estado temporal (no se guarda)
let activeTournament = null;
let activeMatch = null;
let seasonSummaryPending = false;
let skipInjuryTick = false;

function resetState(name, country = "España", style = "Polivalente") {
  player = newPlayer(name, country, style);
  tourPlayers = typeof createInitialTourRoster === "function" ? createInitialTourRoster(name) : [];
  rankingHistory = [];
  currentSeasonTournamentPoints = {};
  previousSeasonTournamentPoints = {};
  tournamentProcessed = {};
  tournamentResults = {};
  selectedTournamentId = TOURNAMENTS[0].id;
  activeTournament = null;
  activeMatch = null;
  seasonSummaryPending = false;
  skipInjuryTick = false;
}

function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      version: 2, player, tourPlayers, rankingHistory,
      currentSeasonTournamentPoints, previousSeasonTournamentPoints,
      tournamentProcessed, tournamentResults, selectedTournamentId
    }));
  } catch (error) { /* sin almacenamiento disponible */ }
}

function hasSave() {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_SAVE_KEY));
  } catch (error) { return false; }
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || !data.player) return false;
    const base = newPlayer(data.player.name || "Jugador", data.player.country || "España", data.player.style || "Polivalente");
    resetState(base.name, base.country, base.style);
    player = Object.assign(base, data.player);

    // Migración segura desde partidas v1 que solo tenían `skill`
    if (!data.player.attributes) {
      const s = clamp(data.player.skill || 50, 30, 95);
      player.attributes = { serve: s, groundstroke: s, net: s, physical: s, mental: s };
    }
    player.skill = computeSkillFromAttributes(player.attributes);
    player.ovr = computePlayerOvr(player);

    tourPlayers = Array.isArray(data.tourPlayers) && data.tourPlayers.length
      ? data.tourPlayers
      : createInitialTourRoster(player.name);
    rankingHistory = data.rankingHistory || [];
    currentSeasonTournamentPoints = data.currentSeasonTournamentPoints || {};
    previousSeasonTournamentPoints = data.previousSeasonTournamentPoints || {};
    tournamentProcessed = data.tournamentProcessed || {};
    tournamentResults = data.tournamentResults || {};
    Object.values(tournamentResults).forEach(result => {
      if (result.status === "in-progress") result.status = "passed";
    });
    player.inventory = Array.isArray(player.inventory) ? player.inventory : [];
    player.trophies = Array.isArray(player.trophies) ? player.trophies : [];
    player.medals = Array.isArray(player.medals) ? player.medals : [];
    player.finals = Array.isArray(player.finals) ? player.finals : [];
    player.davisCups = Array.isArray(player.davisCups) ? player.davisCups : [];
    player.headToHead = player.headToHead && typeof player.headToHead === "object" ? player.headToHead : {};
    player.vsTop10 = player.vsTop10 && typeof player.vsTop10 === "object" ? player.vsTop10 : { wins: 0, losses: 0 };
    player.careerHigh = player.careerHigh || 1200;
    player.monthsAtOne = player.monthsAtOne || 0;
    selectedTournamentId = data.selectedTournamentId || TOURNAMENTS[0].id;
    return true;
  } catch (error) { return false; }
}

function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(LEGACY_SAVE_KEY);
  } catch (error) { /* nada */ }
}
