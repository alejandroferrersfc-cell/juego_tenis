// ===== Torneos: inscripción, clasificatoria, cuadros reales, Copa Davis y premios =====
const ROUND_NAMES = ["Cuartos de final", "Semifinal", "Final"];
const ROUND_NAMES_R16 = ["Octavos de final", "Cuartos de final", "Semifinal", "Final"];
const ROUND_NAMES_R32 = ["Dieciseisavos de final", "Octavos de final", "Cuartos de final", "Semifinal", "Final"];
const QUALIFY_NAMES = ["Previa · Q1", "Previa · Q2"];
const GROUP_NAMES = ["Fase de grupos · Jornada 1", "Fase de grupos · Jornada 2", "Fase de grupos · Jornada 3"];
const PLACEMENT_NAMES = ["campeón", "finalista", "semifinalista", "cuartofinalista", "octavos de final", "dieciseisavos de final"];

function tournamentInProgress() {
  return Boolean(activeTournament && !activeTournament.finished);
}

function isHomeTournament(event) {
  return Boolean(event && event.country && event.country === player.country);
}

function tournamentEligibility(event) {
  if (!event) return { ok: false, reason: "No hay torneo." };
  if (player.injuryMonths > 0) {
    return { ok: false, reason: `Lesionado: ${formatInjuryDuration(player.injuryMonths)} de baja.` };
  }
  if (event.olympic && !olympicSummoned()) {
    return { ok: false, reason: `${player.country} pide 450 puntos, Top 150 o 70 de fama.` };
  }
  if (event.davisCup && !davisCupSummoned()) {
    return { ok: false, reason: `${player.country} te convocará al alcanzar el Top 220 o 45 de fama.` };
  }
  const position = rankingPositionForPoints(player.rankingPoints);
  const limit = entryPositionFor(event);
  let qualifying = false;
  let wildcard = false;
  if (!event.olympic && !event.davisCup) {
    const needed = event.minPoints > 0 ? event.minPoints : 120;
    if (position > limit || player.rankingPoints < event.minPoints) {
      const homeWc = isHomeTournament(event) && player.fame >= 25 && position <= limit * 3;
      const fameWc = !player.wildcardUsed && player.fame >= 55 && position <= limit * 2.5;
      wildcard = !player.wildcardUsed && (homeWc || fameWc);
      qualifying = !wildcard && position <= limit * 3 &&
        player.rankingPoints >= (event.minPoints > 0 ? needed * 0.45 : 0);
      if (!wildcard && !qualifying) {
        return { ok: false, reason: `Necesitas puesto ~${limit} (tienes #${position}) y ${event.minPoints} pts.` };
      }
    }
  }
  if (event.mastersCup && player.rankingPoints < event.minPoints && position > 8) {
    return { ok: false, reason: "La Copa de Maestros está reservada al Top 8 del ranking." };
  }
  if (player.money < event.cost) {
    return { ok: false, reason: `Necesitas $${event.cost} para inscripción y viaje.` };
  }
  return { ok: true, qualifying, wildcard, homeWc: wildcard && isHomeTournament(event) };
}

// ----- Utilidades del cuadro -----
function makeRivals(event, count) {
  if (typeof pickLiveRivalsForPool === "function") {
    let rivals = pickLiveRivalsForPool(
      event.pool || "pro",
      count,
      event.field,
      event.olympic || event.davisCup ? player.country : ""
    );
    if (event.davisCup) {
      const enemyCountry = randomItem(COUNTRIES.filter(c => c !== player.country));
      rivals = rivals.map(r => ({ ...r, country: enemyCountry }));
    }
    return rivals;
  }
  return [];
}

function pendingMatch(a, b) {
  if (b && b.you && !(a && a.you)) return { a: b, b: a, winner: null, score: "" };
  return { a, b, winner: null, score: "" };
}

function assignSeeds(rivals) {
  rivals.slice().sort((a, b) => (b.tourPoints || b.ovr) - (a.tourPoints || a.ovr))
    .slice(0, Math.min(8, rivals.length))
    .forEach((rival, index) => { rival.drawSeed = index + 1; });
  return rivals;
}

function simulateSetScore(a, b, bestOfSets = 2) {
  const chance = clamp(0.5 + (a.ovr - b.ovr) * 0.02, 0.18, 0.82);
  const aWins = Math.random() < chance;
  let wA = 0, wB = 0;
  const sets = [];
  while (wA < bestOfSets && wB < bestOfSets) {
    const aSet = (wA === bestOfSets - 1 && wB === bestOfSets - 1) ? aWins : Math.random() < chance;
    const loser = Math.random() < 0.22 ? 6 : randInt(1, 4);
    sets.push(loser === 6
      ? (aSet ? `7-6(${randInt(3, 8)})` : `6-7(${randInt(3, 8)})`)
      : (aSet ? `6-${loser}` : `${loser}-6`));
    if (aSet) wA++; else wB++;
  }
  return { winner: wA >= bestOfSets ? a : b, score: sets.join(" ") };
}

function simulateMatchInPlace(match, event = null) {
  const { a, b } = match;
  const bestOf = event && event.tier === "Grand Slam" ? 3 : 2;
  const res = simulateSetScore(a, b, bestOf);
  match.winner = res.winner;
  match.score = res.score;
  return match;
}

function pairsFromWinners(matches) {
  const pairs = [];
  for (let i = 0; i < matches.length; i += 2) {
    pairs.push(pendingMatch(matches[i].winner, matches[i + 1].winner));
  }
  return pairs;
}

function tournamentEntryRound(event) {
  if (event.davisCup) return 1; // Eliminatoria directa: Semifinal + Final (2 rondas)
  const reference = event.minPoints > 0 ? event.minPoints : 120;
  const ratio = player.rankingPoints / reference;
  if (event.tier === "Grand Slam" || event.tier.startsWith("ATP Masters")) {
    return ratio < 1.6 ? -2 : -1;
  }
  if (ratio < 0.7) return -2;
  if (ratio < 1.3) return -1;
  return 0;
}

function roundNamesFor(totalRounds) {
  if (totalRounds === 2) return ["Semifinal", "Final"];
  if (totalRounds === 5) return ROUND_NAMES_R32.slice();
  if (totalRounds === 4) return ROUND_NAMES_R16.slice();
  return ROUND_NAMES.slice();
}

function bestRacketBrand() {
  const items = SHOP_ITEMS.filter(item => item.type === "racket" && player.inventory.includes(item.id));
  if (!items.length) return "Wilson";
  return items.reduce((best, item) => (item.advantage > best.advantage ? item : best)).brand;
}

function youInDraw() {
  return { name: player.name, ovr: player.ovr, you: true, brand: bestRacketBrand(), country: player.country, style: player.style };
}

function buildMainDraw(event, entryRound, deferPlayer) {
  const totalRounds = 3 - entryRound;
  const you = youInDraw();
  let matchIndex = 0;
  let firstRound = [];

  if (entryRound === 1) {
    // Formato Copa Davis: 4 selecciones (Semis y Final)
    const rivals = makeRivals(event, 3);
    firstRound = [
      pendingMatch(you, rivals[0]),
      simulateMatchInPlace(pendingMatch(rivals[1], rivals[2]), event)
    ];
    return { rounds: [firstRound], matchIndex: 0 };
  }

  if (entryRound < 0) {
    const rivals = assignSeeds(makeRivals(event, Math.pow(2, totalRounds) - 1));
    const placeholder = { name: "Clasificado de previa", ovr: player.ovr, you: false, placeholder: true, country: player.country };
    const participants = [deferPlayer ? placeholder : you, ...rivals];
    for (let i = 0; i < participants.length; i += 2) {
      const match = pendingMatch(participants[i], participants[i + 1]);
      if (i > 0) simulateMatchInPlace(match, event);
      firstRound.push(match);
    }
  } else {
    const rivals = assignSeeds(makeRivals(event, 7));
    const participants = [you, ...rivals];
    for (let i = 0; i < participants.length; i += 2) {
      const match = pendingMatch(participants[i], participants[i + 1]);
      if (i > 0) simulateMatchInPlace(match, event);
      firstRound.push(match);
    }
  }
  return { rounds: [firstRound], matchIndex };
}

function buildQualifyingRounds(event) {
  const rivals = makeRivals(event, 2).map(rival => ({ ...rival, ovr: clamp(rival.ovr - 6, 40, 90) }));
  return [
    [pendingMatch(youInDraw(), rivals[0])],
    [pendingMatch({ ...youInDraw(), name: "Ganador Q1", you: true, placeholder: true }, rivals[1])]
  ];
}

function groupStandings(tournament, isPlayerGroup) {
  const group = isPlayerGroup ? tournament.groupA : tournament.groupB;
  const score = group.map(playerItem => ({ player: playerItem, wins: 0, losses: 0 }));
  tournament.rounds.slice(0, 3).forEach(round => {
    const matches = isPlayerGroup ? [round[0], round[1]] : [round[2], round[3]];
    matches.forEach(match => {
      if (!match.winner) return;
      const entry = score.find(item => item.player.name === match.winner.name);
      if (entry) entry.wins++;
      const loser = match.winner === match.a ? match.b : match.a;
      const lost = score.find(item => item.player.name === loser.name);
      if (lost) lost.losses++;
    });
  });
  return score.sort((a, b) => b.wins - a.wins || b.player.ovr - a.player.ovr);
}

function buildSemis(tournament) {
  const a = groupStandings(tournament, true);
  const b = groupStandings(tournament, false);
  const qualified = a.slice(0, 2).some(entry => entry.player.you);
  const other = a.find(entry => !entry.player.you && entry.wins >= 2) || a.find(entry => !entry.player.you);
  const semi = qualified ? pendingMatch(youInDraw(), other.player) : pendingMatch(a[0].player, a[1].player);
  tournament.rounds[3] = [semi, pendingMatch(b[0].player, b[1].player)];
  tournament.rounds[3].forEach(match => {
    if (!match.a.you && !match.b.you) simulateMatchInPlace(match, tournament.event);
  });
  tournament.semisBuilt = true;
  return qualified;
}

function createMastersCupDraw(event) {
  const rivals = assignSeeds(makeRivals(event, 7));
  const groupA = [youInDraw(), rivals[0], rivals[1], rivals[2]];
  const groupB = rivals.slice(3);
  const rounds = [
    [pendingMatch(groupA[0], groupA[1]), pendingMatch(groupA[2], groupA[3]), pendingMatch(groupB[0], groupB[1]), pendingMatch(groupB[2], groupB[3])],
    [pendingMatch(groupA[0], groupA[2]), pendingMatch(groupA[1], groupA[3]), pendingMatch(groupB[0], groupB[2]), pendingMatch(groupB[1], groupB[3])],
    [pendingMatch(groupA[0], groupA[3]), pendingMatch(groupA[1], groupA[2]), pendingMatch(groupB[0], groupB[3]), pendingMatch(groupB[1], groupB[2])]
  ];
  rounds.forEach(round => round.slice(1).forEach(match => simulateMatchInPlace(match, event)));
  activeTournament = {
    event, rounds, roundNames: GROUP_NAMES.concat(["Semifinal", "Final"]),
    roundIndex: 0, matchIndex: 0, champion: "", entryRound: 0,
    totalRounds: 5, mainStartIndex: 3, mainRounds: 2, qualifying: false,
    format: "roundrobin", groupA, groupB, groupIndex: 0, groupWins: 0, groupLosses: 0, semisBuilt: false
  };
}

function createTournamentDraw(event, qualifying = false) {
  if (event.mastersCup) { createMastersCupDraw(event); return; }
  const entryRound = qualifying ? -2 : tournamentEntryRound(event);
  const mainRounds = 3 - entryRound;
  const { rounds: mainRoundsData, matchIndex } = buildMainDraw(event, entryRound, qualifying);
  let rounds = mainRoundsData;
  let roundNames = roundNamesFor(mainRounds);
  let mainStartIndex = 0;
  if (qualifying) {
    rounds = buildQualifyingRounds(event).concat(rounds);
    roundNames = QUALIFY_NAMES.concat(roundNames);
    mainStartIndex = QUALIFY_NAMES.length;
  }
  activeTournament = {
    event, rounds, roundNames, roundIndex: 0,
    matchIndex: qualifying ? 0 : matchIndex,
    qualifierSlot: matchIndex, champion: "", entryRound,
    totalRounds: mainStartIndex + mainRounds, mainStartIndex, mainRounds, qualifying,
    format: "knockout", semisBuilt: false
  };
  if (qualifying) simulateMatchInPlace(activeTournament.rounds[mainStartIndex][matchIndex], event);
}

function simulateTournamentRoundsFrom(fromIndex) {
  const tournament = activeTournament;
  if (tournament.format === "roundrobin") {
    if (!tournament.semisBuilt) buildSemis(tournament);
    for (let index = fromIndex; index < tournament.totalRounds; index++) {
      if (index === tournament.mainStartIndex) continue;
      tournament.rounds[index] = pairsFromWinners(tournament.rounds[index - 1])
        .map(match => simulateMatchInPlace(match, tournament.event));
    }
  } else {
    for (let index = fromIndex; index < tournament.totalRounds; index++) {
      const previous = tournament.rounds[index - 1];
      if (!previous) break;
      tournament.rounds[index] = pairsFromWinners(previous)
        .map(match => simulateMatchInPlace(match, tournament.event));
    }
  }
  const final = tournament.rounds[tournament.totalRounds - 1];
  if (final && final[0] && final[0].winner) tournament.champion = final[0].winner.name;
}

function prepareNextTournamentRound(roundIndex, matchIndex) {
  const tournament = activeTournament;
  if (tournament.format === "roundrobin" && roundIndex < tournament.mainStartIndex) {
    tournament.roundIndex = roundIndex + 1;
    tournament.matchIndex = 0;
    return true;
  }
  if (roundIndex < tournament.mainStartIndex) {
    const nextIndex = roundIndex + 1;
    const winner = tournament.rounds[roundIndex][matchIndex].winner;
    if (nextIndex === tournament.mainStartIndex) {
      const slot = tournament.rounds[nextIndex][tournament.qualifierSlot];
      slot.a = { ...winner, you: true, placeholder: false };
      tournament.roundIndex = nextIndex;
      tournament.matchIndex = tournament.qualifierSlot;
    } else {
      tournament.rounds[nextIndex][0].a = winner;
      tournament.roundIndex = nextIndex;
      tournament.matchIndex = 0;
    }
    return true;
  }
  if (roundIndex === tournament.totalRounds - 1) return false;
  const round = tournament.rounds[roundIndex];
  const nextMatchIndex = Math.floor(matchIndex / 2);
  const next = [];
  for (let i = 0; i < round.length; i += 2) {
    const match = pendingMatch(round[i].winner, round[i + 1].winner);
    if (i / 2 !== nextMatchIndex) simulateMatchInPlace(match, tournament.event);
    next.push(match);
  }
  tournament.rounds[roundIndex + 1] = next;
  tournament.roundIndex = roundIndex + 1;
  tournament.matchIndex = nextMatchIndex;
  return true;
}

function hasPlayedTournamentThisTurn() {
  const ids = eventsForTurn(player.turn).map(event => event.id);
  return Object.entries(tournamentResults).some(([id, result]) =>
    ids.includes(id) && ["completed", "in-progress"].includes(result.status));
}

function closeOtherMonthEvents(event) {
  eventsForTurn(player.turn).forEach(other => {
    if (other.id === event.id || tournamentResults[other.id]) return;
    tournamentResults[other.id] = {
      status: "passed", winner: "", points: 0, name: other.name,
      reason: `Ese mes competiste en ${event.name}.`
    };
  });
}

function enterTournament(eventId) {
  const event = findEventById(eventId) || TOURNAMENTS.find(item => item.id === eventId);
  if (!event || player.phase !== "tournament" || tournamentInProgress()) return;
  if (!eventsForTurn(player.turn).some(item => item.id === event.id)) return;
  if (hasPlayedTournamentThisTurn()) return;
  const eligibility = tournamentEligibility(event);
  if (!eligibility.ok) return;

  player.money -= event.cost;
  if (eligibility.wildcard) {
    player.wildcardUsed = true;
    addLog(eligibility.homeWc
      ? `🎟️ ¡Wildcard en casa! La organización de ${event.name} (${player.country}) te invita al cuadro principal.`
      : `🎟️ Recibes una invitación (wildcard) para ${event.name} gracias a tu fama.`, "positive");
  }
  if (eligibility.qualifying) addLog(`🎯 Disputarás la fase previa (Q1-Q2) de ${event.name}.`, "positive");
  if (event.olympic) addLog(`🏅 Representas a ${player.country} en los Juegos Olímpicos de ${olympicHost()}.`, "positive");
  if (event.davisCup) addLog(`🏆 Saltas a la pista con la selección de ${player.country} en Copa Davis.`, "positive");

  player.seasonTournamentEntries++;
  registerWorkload(event.surface, true);
  closeOtherMonthEvents(event);
  selectedTournamentId = event.id;
  tournamentResults[event.id] = { status: "in-progress", winner: "", points: 0, name: event.name, tier: event.tier };
  createTournamentDraw(event, eligibility.qualifying);
  addLog(`✈️ Te inscribes en ${event.name} (-$${event.cost}).`, "positive");
  startTournamentMatch();
}

function skipTournament() {
  if (tournamentInProgress()) return;
  eventsForTurn(player.turn).forEach(event => {
    if (tournamentResults[event.id]) return;
    tournamentResults[event.id] = { status: "passed", winner: "", points: 0, name: event.name };
  });
  player.workload = Math.max(0, player.workload - 1);
  player.energy = clamp(player.energy + 10 * (1 + recoveryBonus()), 0, 100);
  addLog("Decides descansar este mes: bajas carga física y recuperas energía.");
  endTurn();
}

function startTournamentMatch() {
  if (!activeTournament) return;
  const { roundIndex, matchIndex, event, roundNames } = activeTournament;
  const match = activeTournament.rounds[roundIndex][matchIndex];
  showCareerTab("career");
  const isFinal = roundIndex === activeTournament.totalRounds - 1;
  const format = event.tier === "Grand Slam" && roundIndex >= activeTournament.mainStartIndex
    ? "slam"
    : isFinal ? "final" : "tour";
  const roundName = roundNames[roundIndex];
  const classic = typeof isClassicRivalry === "function" && isClassicRivalry(match.b.name);
  startMatch({
    title: `${event.name} · ${roundName}`,
    rival: match.b,
    tournamentRound: { roundIndex, matchIndex },
    isFinal,
    surface: event.surface,
    format,
    intro: `${event.tier} sobre ${event.surface}. ${surfaceInfo(event.surface).hint} Rival: ${match.b.name} (${match.b.country}${match.b.drawSeed ? `, cabeza de serie #${match.b.drawSeed}` : ""})${classic ? " — 🔥 ¡Duelo de máxima rivalidad!" : ""}.`
  });
}

function placementForRound(roundIndex, totalRounds, tournament = activeTournament) {
  if (!tournament) return 0;
  if (roundIndex < tournament.mainStartIndex) return PLACEMENT_NAMES.length - 1;
  if (tournament.format === "roundrobin" && roundIndex < tournament.mainStartIndex) return PLACEMENT_NAMES.length - 1;
  return tournament.mainRounds - (roundIndex - tournament.mainStartIndex);
}

function advanceTournament(won, tournamentRound, score, matchStats = null) {
  const tournament = activeTournament;
  if (!tournament) return;
  const { roundIndex, matchIndex } = tournamentRound;
  const match = tournament.rounds[roundIndex][matchIndex];
  match.winner = won ? match.a : match.b;
  match.score = score;

  if (tournament.format === "roundrobin" && roundIndex < tournament.mainStartIndex) {
    advanceGroupPhase(won, score, roundIndex);
    return;
  }
  if (roundIndex < tournament.mainStartIndex) {
    if (!won) {
      simulateTournamentRoundsFrom(tournament.mainStartIndex + 1);
      showTournamentEliminationModal(placementForRound(roundIndex, tournament.totalRounds, tournament),
        "Caíste en la fase previa. Sigue sumando nivel para entrar directo al cuadro.", matchStats);
      return;
    }
    prepareNextTournamentRound(roundIndex, matchIndex);
    showTournamentVictoryModal(match.b.name, score, matchStats);
    return;
  }
  if (won && roundIndex === tournament.totalRounds - 1) {
    tournament.champion = player.name;
    showChampionCelebration(score, matchStats);
    return;
  }
  if (!won) {
    simulateTournamentRoundsFrom(roundIndex + 1);
    if (roundIndex === tournament.totalRounds - 1) tournament.champion = match.winner.name;
    showTournamentEliminationModal(placementForRound(roundIndex, tournament.totalRounds, tournament), "", matchStats);
    return;
  }
  prepareNextTournamentRound(roundIndex, matchIndex);
  showTournamentVictoryModal(match.b.name, score, matchStats);
}

function advanceGroupPhase(won, score, roundIndex) {
  const tournament = activeTournament;
  if (won) tournament.groupWins++; else tournament.groupLosses++;
  const groupRound = tournament.roundNames[roundIndex];
  if (tournament.groupIndex < 2) {
    tournament.groupIndex++;
    prepareNextTournamentRound(roundIndex, 0);
    showModal({
      icon: won ? "🎾" : "😬",
      title: won ? "Victoria en la Copa de Maestros" : "Tropiezo en el grupo",
      message: `${groupRound} (${score}). Balance: ${tournament.groupWins}V-${tournament.groupLosses}D.`,
      stats: [{ label: "Marcador", value: score }, { label: "Balance", value: `${tournament.groupWins}V-${tournament.groupLosses}D` }],
      actions: [{ label: "Siguiente partido de grupo", primary: true, onClick: startTournamentMatch },
        { label: "Ver cuadro", onClick: () => showCareerTab("calendar") }]
    });
    return;
  }
  if (tournament.groupWins >= 2) {
    buildSemis(tournament);
    tournament.roundIndex = tournament.mainStartIndex;
    tournament.matchIndex = 0;
    showModal({
      icon: "🏆",
      title: "¡A semifinales de las ATP Finals!",
      message: `Pasas la fase de grupos con ${tournament.groupWins}V-${tournament.groupLosses}D.`,
      stats: [{ label: "Grupo", value: `${tournament.groupWins}V-${tournament.groupLosses}D` }, { label: "Siguiente", value: "Semifinal" }],
      actions: [{ label: "Jugar semifinal", primary: true, onClick: startTournamentMatch },
        { label: "Ver cuadro", onClick: () => showCareerTab("calendar") }]
    });
    return;
  }
  simulateTournamentRoundsFrom(tournament.mainStartIndex);
  showTournamentEliminationModal(PLACEMENT_NAMES.length - 1,
    "No pasaste la fase de grupos: necesitabas al menos dos victorias.");
}

function showTournamentVictoryModal(rivalName, score = "", matchStats = null) {
  const tournament = activeTournament;
  const nextRound = tournament.roundNames[tournament.roundIndex].toLowerCase();
  const stats = [
    { label: "Marcador", value: score || "Victoria" },
    { label: "Siguiente", value: tournament.roundNames[tournament.roundIndex] }
  ];
  if (matchStats) {
    stats.push({ label: "Aces / Winners", value: `${matchStats.aces} / ${matchStats.winners}` });
  }
  showModal({
    icon: "🎾",
    title: "¡Avanzas de ronda!",
    message: `Vences a ${rivalName} y te metes en ${nextRound} de ${tournament.event.name}.`,
    stats,
    actions: [
      { label: `Jugar ${nextRound}`, primary: true, onClick: startTournamentMatch },
      { label: "Ver el cuadro", onClick: () => showCareerTab("calendar") }
    ]
  });
}

function olympicMedalFor(placement) {
  if (!activeTournament || !activeTournament.event.olympic) return "";
  return ["Oro", "Plata", "Bronce"][placement] || "";
}

function showTournamentEliminationModal(placement = PLACEMENT_NAMES.length - 1, customMessage = "", matchStats = null) {
  const tournament = activeTournament;
  const points = tournament.event.awards[placement] || 0;
  const prize = tournament.event.prizes[placement] || 0;
  const medal = olympicMedalFor(placement);
  const stats = [
    { label: medal || "Puntos sumados", value: medal ? `¡${medal}!` : `+${points}` },
    { label: "Premio", value: `$${prize}` }
  ];
  if (matchStats) {
    stats.push({ label: "1º Saque / Aces", value: `${matchStats.firstPct}% · ${matchStats.aces}` });
  }
  showModal({
    icon: medal === "Bronce" ? "🥉" : "🏁",
    title: medal === "Bronce" ? "¡Medalla de bronce olímpica!" : "Eliminado del torneo",
    message: customMessage || `${tournament.champion || "Otro jugador"} conquista ${tournament.event.name}. Te despides como ${PLACEMENT_NAMES[placement]}.`,
    stats,
    actions: [
      { label: "Continuar carrera", primary: true, onClick: () => finishTournament(placement, "career") },
      { label: "Ver el cuadro", onClick: () => finishTournament(placement, "calendar") }
    ]
  });
}

function showChampionCelebration(score = "", matchStats = null) {
  const tournament = activeTournament;
  const event = tournament.event;
  const points = event.awards[0];
  const prize = event.prizes[0];
  const gold = Boolean(event.olympic);
  const cup = Boolean(event.mastersCup);
  const davis = Boolean(event.davisCup);
  TennisAudio.play("trophy");
  const stats = [
    { label: gold ? "Medalla" : davis ? "País" : "Puntos", value: gold ? "🥇 Oro" : davis ? player.country : `+${points}` },
    { label: "Premio", value: `$${prize}` },
    { label: "Final", value: score || event.surface }
  ];
  if (matchStats) stats.push({ label: "Winners / Aces", value: `${matchStats.winners} / ${matchStats.aces}` });

  showModal({
    icon: gold ? "🥇" : "🏆",
    title: gold ? "¡ORO OLÍMPICO!" : davis ? `¡CAMPEÓN DE COPA DAVIS CON ${player.country.toUpperCase()}!` : cup ? "¡MAESTRO DE MAESTROS!" : "¡CAMPEÓN DEL TORNEO!",
    message: gold
      ? `¡${player.name} hace historia en ${olympicHost()} con la bandera de ${player.country}!`
      : davis
        ? `Levantas la Ensaladera para ${player.country}. ¡Gloria nacional en pista cubierta!`
        : `¡Levantar el trofeo de ${event.name} ante toda la grada es inolvidable!`,
    stats,
    celebration: true,
    actions: [
      { label: "Ver mi vitrina", primary: true, onClick: () => finishTournament(0, "ranking") },
      { label: "Seguir con la carrera", onClick: () => finishTournament(0, "calendar") }
    ]
  });
}

function finishTournament(placement, tabAfter = "calendar") {
  const tournament = activeTournament;
  if (!tournament) return;
  const { event, champion, rounds, roundNames } = tournament;
  const points = event.awards[placement] || 0;
  const prize = event.prizes[placement] || 0;
  player.rankingPoints += points;
  player.seasonPoints += points;
  player.money += prize;
  if (!event.olympic && !event.davisCup) currentSeasonTournamentPoints[event.id] = points;

  if (typeof awardTourPointsFromBracket === "function") {
    awardTourPointsFromBracket(event, rounds);
  }

  if (event.tier === "Grand Slam" && placement <= 2) {
    player.seasonSlamSemiOrBetter = (player.seasonSlamSemiOrBetter || 0) + 1;
  }

  if (placement <= 1) {
    player.finals.push({
      name: event.name, tier: event.tier, surface: event.surface,
      season: player.season, age: player.age, won: placement === 0, champion
    });
  }

  let medal = "";
  if (event.olympic && placement <= 2) {
    medal = ["Oro", "Plata", "Bronce"][placement];
    player.medals.push({ medal, season: player.season, age: player.age, country: player.country, host: olympicHost(), event: event.name });
  }

  tournamentResults[event.id] = {
    status: "completed",
    winner: champion,
    points, prize, placement,
    name: event.name, tier: event.tier, surface: event.surface, medal,
    bracket: rounds.map(round => round.map(match => ({
      a: { ...match.a }, b: { ...match.b }, winner: match.winner ? { ...match.winner } : null, score: match.score
    }))),
    roundNames,
    mainStartIndex: tournament.mainStartIndex,
    format: tournament.format
  };

  if (champion === player.name) {
    player.seasonTitles = (player.seasonTitles || 0) + 1;
    if (event.davisCup) {
      player.davisCups.push({ season: player.season, country: player.country, age: player.age });
    }
    player.trophies.push({
      eventId: event.id, name: event.name, tier: event.tier, surface: event.surface,
      season: player.season, age: player.age, points,
      olympic: Boolean(event.olympic), mastersCup: Boolean(event.mastersCup), davisCup: Boolean(event.davisCup)
    });
    applyEffects({
      fame: event.olympic || event.davisCup ? 28 : event.tier === "Grand Slam" || event.mastersCup ? 24 : 12,
      mental: 2, groundstroke: 1, ovr: 1
    });
    addLog(`🏆 ¡Campeón de ${event.name}! ${medal ? `¡${medal} olímpico! ` : ""}+${points} pts y $${prize}.`, "positive");
  } else {
    const reached = PLACEMENT_NAMES[placement] || "ronda previa";
    addLog(`🏁 ${champion} gana ${event.name}. Llegaste a ${reached}${medal ? ` (${medal})` : ""}: +${points} pts y $${prize}.`);
  }

  updateRank();
  selectedTournamentId = event.id;
  activeTournament = null;
  endTurn();
  if (!seasonSummaryPending) showCareerTab(tabAfter);
  saveGame();
}

// ----- Cuadros simulados de torneos no disputados (también actualizan el ranking ATP vivo) -----
function buildSimulatedBracket(event) {
  const rivals = assignSeeds(makeRivals(event, 8));
  let current = [];
  for (let i = 0; i < rivals.length; i += 2) current.push(pendingMatch(rivals[i], rivals[i + 1]));
  const rounds = [current.map(match => simulateMatchInPlace(match, event))];
  for (let index = 1; index < 3; index++) {
    rounds.push(pairsFromWinners(rounds[index - 1]).map(match => simulateMatchInPlace(match, event)));
  }
  return { rounds, winner: rounds[2][0].winner.name, roundNames: ROUND_NAMES.slice() };
}

function ensureSimulatedResult(event) {
  if (!event || tournamentResults[event.id]) return tournamentResults[event.id] || null;
  const { rounds, winner, roundNames } = buildSimulatedBracket(event);
  if (typeof awardTourPointsFromBracket === "function") {
    awardTourPointsFromBracket(event, rounds);
  }
  tournamentResults[event.id] = {
    status: "simulado",
    winner, points: 0, prize: 0,
    name: event.name, tier: event.tier, surface: event.surface,
    bracket: rounds.map(round => round.map(match => ({
      a: { ...match.a }, b: { ...match.b }, winner: match.winner ? { ...match.winner } : null, score: match.score
    }))),
    roundNames
  };
  saveGame();
  return tournamentResults[event.id];
}
