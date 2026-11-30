// ===== Ranking, categorías, caducidad de puntos, JJ.OO. y Copa Davis =====
function currentRankIndex() {
  return Math.max(0, RANKS.findIndex(rank => rank.name === player.rank));
}

function rankingPositionForPoints(points) {
  if (typeof liveRankingPosition === "function" && Array.isArray(tourPlayers) && tourPlayers.length) {
    return liveRankingPosition(points);
  }
  const score = Math.max(0, points);
  for (let i = 1; i < RANKS.length; i++) {
    if (score <= RANKS[i].minPoints) {
      const prev = RANKS[i - 1];
      const next = RANKS[i];
      const progress = (score - prev.minPoints) / (next.minPoints - prev.minPoints);
      return Math.max(1, Math.round(prev.position + (next.position - prev.position) * progress));
    }
  }
  return 1;
}

function updateRank() {
  const previousIndex = currentRankIndex();
  const current = RANKS.slice().reverse().find(rank => player.rankingPoints >= rank.minPoints) || RANKS[0];
  player.rank = current.name;
  const pos = liveRankingPosition();
  if (!player.careerHigh || pos < player.careerHigh) {
    player.careerHigh = pos;
  }
  const currentIndex = currentRankIndex();
  if (currentIndex !== previousIndex) {
    const promotion = currentIndex > previousIndex;
    addLog(`${promotion ? "📈 ¡Subiste" : "📉 Bajaste"} de categoría: ${player.rank} (Puesto #${pos}).`, promotion ? "positive" : "negative");
  }
}

// ----- Juegos Olímpicos: un ciclo de cuatro años y convocatoria del país -----
function isOlympicSeason() {
  return (player.season - 1) % 4 === 0;
}

function olympicHost() {
  const cycle = Math.floor((player.season - 1) / 4);
  return OLYMPIC_HOSTS[cycle % OLYMPIC_HOSTS.length];
}

function olympicCountryQuota(country) {
  return ["España", "Argentina", "Serbia", "Alemania", "Francia", "Estados Unidos", "Reino Unido", "Italia", "Canadá", "Australia", "Rusia"].includes(country) ? 2 : 1;
}

function olympicSummoned() {
  return (player.rankingPoints >= 450 || liveRankingPosition() <= 150 || player.fame >= 70) && olympicCountryQuota(player.country) >= 1;
}

function olympicEvent() {
  if (!isOlympicSeason()) return null;
  return {
    id: `olympics-${player.season}`,
    name: `Juegos Olímpicos · ${olympicHost()}`,
    tier: "Juegos Olímpicos",
    month: 7,
    surface: "Dura",
    country: "Internacional",
    minPoints: 450,
    awards: [0, 0, 0, 0],
    prizes: [0, 0, 0, 0],
    cost: 0,
    field: 85,
    pool: "elite",
    olympic: true,
    medals: ["Oro", "Plata", "Bronce"]
  };
}

// ----- Copa Davis: eliminatoria anual por países en noviembre (mes 10) -----
function davisCupSummoned() {
  return liveRankingPosition() <= 220 || player.fame >= 45 || player.rankingPoints >= 220;
}

function davisCupEvent() {
  return {
    id: `davis-cup-${player.season}`,
    name: `Copa Davis · Selección de ${player.country}`,
    tier: "Copa Davis",
    month: 10,
    surface: "Dura cubierta",
    country: player.country,
    minPoints: 200,
    awards: [0, 0, 0, 0],
    prizes: [380, 190, 90, 0],
    cost: 0,
    field: 80,
    pool: "elite",
    davisCup: true
  };
}

function entryPositionFor(event) {
  if (!event) return 1200;
  if (event.mastersCup) return 8;
  if (event.olympic) return 150;
  if (event.davisCup) return 220;
  if (event.tier === "Grand Slam") return 110;
  if (event.tier.startsWith("ATP Masters")) return 130;
  if (event.tier === "ATP 500") return 220;
  if (event.tier === "ATP 250") return 350;
  if (event.tier === "ATP Challenger") return 650;
  return 1200;
}

function eventsForTurn(turn) {
  const events = TOURNAMENTS.filter(event => event.month === turn - 1);
  const olympics = olympicEvent();
  if (olympics && olympics.month === turn - 1) events.push(olympics);
  const davis = davisCupEvent();
  if (davis && davis.month === turn - 1) events.push(davis);
  return events;
}

function eventForTurn(turn) {
  return eventsForTurn(turn)[0] || null;
}

function eventsForSeason() {
  const events = [];
  for (let turn = 1; turn <= SEASON_LENGTH; turn++) events.push(...eventsForTurn(turn));
  return events;
}

function findEventById(id) {
  const base = TOURNAMENTS.find(event => event.id === id);
  if (base) return base;
  const olympics = olympicEvent();
  if (olympics && olympics.id === id) return olympics;
  const davis = davisCupEvent();
  if (davis && davis.id === id) return davis;
  return null;
}

function expireEventPoints() {
  eventsForTurn(player.turn).forEach(event => {
    if (tournamentProcessed[event.id]) return;
    const expired = previousSeasonTournamentPoints[event.id] || 0;
    if (expired > 0) {
      player.rankingPoints = Math.max(0, player.rankingPoints - expired);
      player.seasonPointsExpired += expired;
      delete previousSeasonTournamentPoints[event.id];
      addLog(`⌛ Caducan ${expired} puntos de ${event.name}; toca defenderlos esta edición.`, "negative");
      updateRank();
    }
    tournamentProcessed[event.id] = true;
  });
}

function recordSeasonRanking(missed = false) {
  const position = liveRankingPosition(player.rankingPoints);
  rankingHistory.push({
    season: player.season,
    age: player.age,
    rank: player.rank,
    points: missed ? -player.seasonPointsExpired : player.seasonPoints - player.seasonPointsExpired,
    earnedPoints: missed ? 0 : player.seasonPoints,
    expiredPoints: player.seasonPointsExpired,
    totalPoints: player.rankingPoints,
    wins: missed ? 0 : player.seasonMatchesWon,
    losses: missed ? 0 : player.seasonMatchesLost,
    position,
    positionChange: player.seasonStartPosition - position,
    missed
  });
}
