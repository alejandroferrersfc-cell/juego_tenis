// ===== Partidos: sets reales (3/5), momento clave, 5 atributos, ojo de halcón y estadísticas =====
const MATCH_FORMATS = {
  scenario:   { setsToWin: 1, gamesPerSet: 6, tieAt: 6, label: "1 set a 6 juegos" },
  tour:       { setsToWin: 2, gamesPerSet: 6, tieAt: 6, label: "al mejor de 3 sets" },
  highStakes: { setsToWin: 2, gamesPerSet: 6, tieAt: 6, label: "al mejor de 3 sets" },
  final:      { setsToWin: 2, gamesPerSet: 6, tieAt: 6, label: "final al mejor de 3 sets" },
  slam:       { setsToWin: 3, gamesPerSet: 6, tieAt: 6, label: "Grand Slam al mejor de 5 sets" }
};

const MATCH_PLANS = [
  { id: "balanced",   label: "⚖️ Plan equilibrado",   desc: "Sin bonos ni penalizaciones extra." },
  { id: "aggressive", label: "🔥 Buscar líneas",     desc: "+3% al atacar, +2% riesgo de falta al saque." },
  { id: "patient",    label: "🧱 Desgastar al rival", desc: "+3% en control y defensa, y -15% de desgaste físico." },
  { id: "rushNet",    label: "🕸️ Presionar la red",  desc: "+4% en subidas a la red, voleas y dejadas." }
];

function createEmptyMatchStats() {
  return {
    player: { aces: 0, doubleFaults: 0, winners: 0, unforcedErrors: 0, firstIn: 0, firstTotal: 0, bpWon: 0, bpTotal: 0 },
    rival:  { aces: 0, doubleFaults: 0, winners: 0, unforcedErrors: 0, firstIn: 0, firstTotal: 0, bpWon: 0, bpTotal: 0 }
  };
}

function pickRival(highStakes) {
  const rankIndex = currentRankIndex();
  const base = RANKS[rankIndex].rivalOvr + (highStakes ? 4 : -1);
  if (typeof pickLiveRivalsForPool === "function") {
    const poolName = rankIndex <= 0 ? "local" : rankIndex === 1 ? "challenger" : rankIndex <= 3 ? "pro" : "elite";
    const rival = pickLiveRivalsForPool(poolName, 1, base)[0];
    if (rival) return rival;
  }
  const pool = (rankIndex < 2 ? LOCAL_RIVALS : PRO_RIVALS).filter(r => r.name !== player.name);
  const picked = randomItem(pool);
  return {
    name: picked.name,
    ovr: clamp(base + randInt(-3, 3), 40, 96),
    style: picked.style || randomItem(RIVAL_STYLES),
    brand: picked.brand || randomItem(TENNIS_BRANDS),
    country: picked.country || "Internacional"
  };
}

function matchFormatFor(format = "scenario") {
  return MATCH_FORMATS[format] || MATCH_FORMATS.scenario;
}

function surfaceInfo(surface) {
  return SURFACE_STYLES[surface] || SURFACE_STYLES["Dura"];
}

function startMatch({ title, rival, highStakes = false, tournamentRound = null, intro = "", surface = null, format = "scenario", isFinal = false }) {
  const event = eventForTurn(player.turn);
  const fmt = matchFormatFor(format);
  const classicRival = typeof isClassicRivalry === "function" && isClassicRivalry(rival.name);
  activeMatch = {
    title,
    highStakes,
    tournamentRound,
    isFinal,
    rival,
    format,
    classicRival,
    surface: surface || (event ? event.surface : randomItem(SURFACES)),
    setsToWin: fmt.setsToWin,
    gamesPerSet: fmt.gamesPerSet,
    tieAt: fmt.tieAt,
    formatLabel: fmt.label,
    server: Math.random() < 0.5 ? "player" : "rival",
    serveNumber: 1,
    playerPoints: 0,
    rivalPoints: 0,
    playerGames: 0,
    rivalGames: 0,
    setsPlayer: 0,
    setsRival: 0,
    setIndex: 1,
    tieBreak: false,
    setHistory: [],
    pointNumber: 1,
    lastStrategyId: null,
    repeatCount: 0,
    styleCount: {},
    streak: { owner: "", count: 0 },
    plan: "balanced",
    challengesLeft: 3,
    pendingChallenge: null,
    stats: createEmptyMatchStats()
  };

  document.getElementById("game-screen").classList.add("in-match");
  document.getElementById("scenario-box").hidden = true;
  document.getElementById("choices-container").hidden = true;
  document.getElementById("match-screen").hidden = false;
  document.getElementById("match-title").textContent = classicRival ? `🔥 ${title} · Clásico` : title;
  document.getElementById("match-player-name").textContent = player.name;
  document.getElementById("court-player-name").textContent = player.name;
  document.getElementById("match-rival-name").textContent = rival.name;
  document.getElementById("court-rival-name").textContent = rival.name;
  document.getElementById("match-message").textContent = intro ||
    `${fmt.label} sobre ${activeMatch.surface}. ${surfaceInfo(activeMatch.surface).hint} Elige tu táctica o usa Momento clave.`;
  renderMatch();
}

function tennisScore(points, opponentPoints, tieBreak = false) {
  if (tieBreak) return String(points);
  if (points >= 3 && opponentPoints >= 3) {
    if (points === opponentPoints) return "40";
    return points > opponentPoints ? "AD" : "40";
  }
  return ["0", "15", "30", "40"][Math.min(points, 3)];
}

function currentGamesPerSet(match) {
  return match.gamesPerSet;
}

function pointSituation(match) {
  const youServe = match.server === "player";
  const p = match.playerPoints, r = match.rivalPoints;
  const gLimit = currentGamesPerSet(match);
  if (match.tieBreak) {
    if (p >= 6 && p - r >= 1) return match.setsPlayer === match.setsToWin - 1 ? "¡BOLA DE PARTIDO!" : "¡Punto de set!";
    if (r >= 6 && r - p >= 1) return match.setsRival === match.setsToWin - 1 ? "Bola de partido en contra" : "Punto de set en contra";
    return "Tie-break";
  }
  const breakFor = !youServe && p >= 3 && p > r;
  const breakAgainst = youServe && r >= 3 && r > p;
  const setPointFor = match.playerGames >= gLimit - 1 && match.playerGames >= match.rivalGames && p >= 3 && p > r;
  const setPointAgainst = match.rivalGames >= gLimit - 1 && match.rivalGames >= match.playerGames && r >= 3 && r > p;
  if (setPointFor) return match.setsPlayer === match.setsToWin - 1 ? "¡BOLA DE PARTIDO!" : "¡Bola de set!";
  if (setPointAgainst) return match.setsRival === match.setsToWin - 1 ? "Bola de partido en contra" : "Bola de set en contra";
  if (breakFor) return "¡Bola de break!";
  if (breakAgainst) return "Bola de break en contra";
  if (match.setsPlayer === match.setsToWin - 1 && match.setsRival === match.setsToWin - 1) return "Set decisivo";
  return "";
}

function isKeyPoint(match) {
  if (!match) return false;
  if (match.pendingChallenge) return true;
  const sit = pointSituation(match);
  if (/break|set|partido/i.test(sit)) return true;
  if (match.tieBreak && (match.playerPoints + match.rivalPoints === 0 || match.playerPoints >= 5 || match.rivalPoints >= 5)) return true;
  if ((match.playerGames >= 4 || match.rivalGames >= 4) && match.playerPoints >= 2 && match.rivalPoints >= 2) return true;
  return false;
}

function currentShotSituation(match) {
  if (!match) return SHOT_SITUATIONS[0];
  if (match.server === "player" && match.serveNumber === 2) {
    return SHOT_SITUATIONS.find(situation => situation.id === "second-serve");
  }
  if (/en contra/.test(pointSituation(match))) {
    return SHOT_SITUATIONS.find(situation => situation.id === "pressure");
  }
  const pool = SHOT_SITUATIONS.filter(situation =>
    !situation.manual && (!situation.surfaces || situation.surfaces.includes(match.surface)));
  return pool[(match.pointNumber - 1) % pool.length] || SHOT_SITUATIONS[2];
}

function patternRead(match) {
  const repeated = clamp((match.repeatCount - 1) * 28, 0, 84);
  const total = Object.values(match.styleCount).reduce((sum, value) => sum + value, 0);
  const dominant = Math.max(0, ...Object.values(match.styleCount));
  const habit = total >= 4 ? Math.round((dominant / total) * 24) : 0;
  return clamp(repeated + habit, 0, 100);
}

function patternMessage(read) {
  if (read >= 75) return "Te tienen leído: cambia de patrón ya.";
  if (read >= 50) return "El rival anticipa tu golpe: varía la táctica.";
  if (read >= 25) return "El rival empieza a leer tus zonas.";
  return "El rival todavía no descifra tu juego.";
}

const STYLE_HINTS = {
  "Defensivo": "Muro defensivo: sufre si le sacas de pista o cambias ritmo.",
  "Agresivo": "Pegador directo: falla más si alargas con control o varías alturas.",
  "Fondista": "Dominador de fondo: sufre si acortas el punto en la red.",
  "Saque y Red": "Atacante de red: vulnerable a restos bajos y globos/defensa.",
  "Polivalente": "Equilibrado: lee cada situación del punto."
};

function surfaceEffect(surface, strategyId) {
  const styles = surfaceInfo(surface).swing || {};
  return styles[strategyId] || 0;
}

function racketStyleBonus() {
  const racket = bestOwnedShopItem(item => item.type === "racket", "advantage");
  return racket && racket.style && racket.style === (player.style || "Polivalente") ? 0.04 : 0;
}

function attributeBonusForStrategy(strategyId, match) {
  const attrs = player.attributes || initialAttributesFor(player.style);
  const serveFactor = (attrs.serve - 50) * 0.0014;
  const groundFactor = (attrs.groundstroke - 50) * 0.0015;
  const netFactor = (attrs.net - 50) * 0.0015;
  const mentalFactor = (attrs.mental - 50) * 0.0014;
  let bonus = 0;
  if (match.server === "player") bonus += serveFactor;
  if (strategyId === "attack") bonus += groundFactor + (match.server === "player" ? serveFactor * 0.5 : 0);
  if (strategyId === "control") bonus += groundFactor * 0.7 + mentalFactor * 0.4;
  if (strategyId === "net" || strategyId === "defend") bonus += netFactor;
  if (isKeyPoint(match)) {
    bonus += mentalFactor + (typeof mentalCoachBonus === "function" ? mentalCoachBonus() : 0);
  }
  return bonus;
}

function planBonusForStrategy(planId, strategyId) {
  if (planId === "aggressive" && strategyId === "attack") return 0.03;
  if (planId === "patient" && (strategyId === "control" || strategyId === "defend")) return 0.03;
  if (planId === "rushNet" && (strategyId === "net" || strategyId === "defend")) return 0.04;
  return 0;
}

function pointWinChance(strategy, situation = null) {
  const match = activeMatch;
  const ratingAdvantage = (player.ovr - match.rival.ovr) * 0.011;
  const energyAdvantage = (player.energy - 50) * 0.0018;
  const materialAdvantage = equipmentBonusForSurface(match.surface);
  const predictabilityPenalty = clamp((match.repeatCount - 1) * 0.045, 0, 0.14);
  const activeSituation = situation || currentShotSituation(match);
  const situationBonus = activeSituation.swing[strategy.id] || 0;
  const serveAdvantage = match.server === "player" ? 0.045 : -0.065;
  const secondServePenalty = match.server === "player" && match.serveNumber === 2 ? -0.05 : 0;
  const momentum = match.streak.owner === "player" && match.streak.count >= 3 ? 0.025
    : match.streak.owner === "rival" && match.streak.count >= 3 ? -0.025 : 0;

  return clamp(
    0.5 + ratingAdvantage + energyAdvantage + (strategy.vs[match.rival.style] || 0)
      + surfaceEffect(match.surface, strategy.id) + situationBonus + materialAdvantage
      + racketStyleBonus() + attributeBonusForStrategy(strategy.id, match)
      + planBonusForStrategy(match.plan, strategy.id)
      + serveAdvantage + secondServePenalty + momentum - predictabilityPenalty,
    0.12, 0.88
  );
}

function serveFaultChance(strategy, match) {
  const attrs = player.attributes || initialAttributesFor(player.style);
  const serveControl = (attrs.serve - 50) * 0.0018;
  const base = match.serveNumber === 1 ? (strategy.fault || 0.12) : 0.022;
  const planRisk = match.plan === "aggressive" ? 0.02 : 0;
  return clamp(base + surfaceInfo(match.surface).fault + planRisk - serveControl, 0.01, 0.34);
}

function energyCostFor(strategy, match) {
  const attrs = player.attributes || initialAttributesFor(player.style);
  const physFactor = clamp(1 - (attrs.physical - 50) * 0.006, 0.72, 1.15);
  const planFactor = match.plan === "patient" ? 0.85 : 1;
  const surfaceStamina = surfaceInfo(match.surface).stamina || 1;
  return (strategy.energy + racketStyleBonus() * 0.5) * surfaceStamina * physFactor * planFactor;
}

function updateStyleCount(strategy) {
  activeMatch.styleCount[strategy.id] = (activeMatch.styleCount[strategy.id] || 0) + 1;
}

function setMatchPlan(planId) {
  if (!activeMatch) return;
  activeMatch.plan = planId;
  renderMatch();
}

function animateCourtRally(wonPoint, strategyId, isFault = false) {
  const court = document.getElementById("court");
  if (!court) return;
  court.classList.remove("ball-to-you", "ball-to-rival", "ball-fault", "you-net", "rival-wide", "rally-flash");
  void court.offsetWidth;
  if (isFault) {
    court.classList.add("ball-fault");
    return;
  }
  if (strategyId === "net") court.classList.add("you-net");
  if (strategyId === "control" || strategyId === "defend") court.classList.add("rival-wide");
  court.classList.add("rally-flash");
  court.classList.add(wonPoint ? "ball-to-rival" : "ball-to-you");
}

function recordPointStats(match, wonPoint, strategy, isAce, isDoubleFault, playerServing) {
  const pStats = match.stats.player;
  const rStats = match.stats.rival;
  const isBreakChanceForPlayer = !playerServing && !match.tieBreak && match.playerPoints >= 3 && match.playerPoints > match.rivalPoints;
  const isBreakChanceForRival = playerServing && !match.tieBreak && match.rivalPoints >= 3 && match.rivalPoints > match.playerPoints;

  if (isBreakChanceForPlayer) {
    pStats.bpTotal++;
    if (wonPoint) pStats.bpWon++;
  }
  if (isBreakChanceForRival) {
    rStats.bpTotal++;
    if (!wonPoint) rStats.bpWon++;
  }

  if (isDoubleFault) {
    if (playerServing) pStats.doubleFaults++;
    else rStats.doubleFaults++;
    return;
  }
  if (isAce) {
    if (playerServing) pStats.aces++;
    else rStats.aces++;
  }
  if (wonPoint) {
    if (strategy.id === "attack" || strategy.id === "net" || isAce || Math.random() < 0.45) pStats.winners++;
    else rStats.unforcedErrors++;
  } else {
    if (Math.random() < 0.45) rStats.winners++;
    else pStats.unforcedErrors++;
  }
}

function resolveChallenge(acceptCall) {
  if (!activeMatch || !activeMatch.pendingChallenge) return;
  const match = activeMatch;
  const challenge = match.pendingChallenge;
  match.pendingChallenge = null;

  if (acceptCall) {
    awardPoint(challenge.defaultWon, challenge.strategy, challenge.defaultMsg, true);
    return;
  }
  match.challengesLeft = Math.max(0, match.challengesLeft - 1);
  const overturned = Math.random() < 0.58;
  if (overturned) {
    TennisAudio.play("pointWin");
    awardPoint(!challenge.defaultWon, challenge.strategy,
      `🦅 ¡Ojo de Halcón! La bola tocó línea por 2 milímetros. ¡Punto corregido a tu favor!`, true);
  } else {
    TennisAudio.play("fault");
    awardPoint(challenge.defaultWon, challenge.strategy,
      `🦅 Ojo de Halcón confirma que fue fuera (quedan ${match.challengesLeft} challenges).`, true);
  }
}

function playMatchPoint(strategy, silent = false) {
  if (!activeMatch || modalOpen) return;
  const match = activeMatch;
  if (match.pendingChallenge) return;

  const situation = currentShotSituation(match);
  if (!silent) {
    if (match.lastStrategyId === strategy.id) match.repeatCount++;
    else {
      match.lastStrategyId = strategy.id;
      match.repeatCount = 0;
    }
  }
  const predictable = !silent && match.repeatCount >= 2;
  updateStyleCount(strategy);
  applyEffects({ energy: energyCostFor(strategy, match) });
  if (!silent) renderStats();
  match.pointNumber++;

  const playerServing = match.server === "player";
  const serverStats = playerServing ? match.stats.player : match.stats.rival;
  if (match.serveNumber === 1) serverStats.firstTotal++;

  const faultChance = playerServing ? serveFaultChance(strategy, match) : (match.serveNumber === 1 ? 0.24 : 0.05);
  if (Math.random() < faultChance) {
    if (match.serveNumber === 1) {
      match.serveNumber = 2;
      if (!silent) {
        TennisAudio.play("fault");
        animateCourtRally(false, strategy.id, true);
        document.getElementById("match-message").textContent = playerServing
          ? "Primer saque largo. Toca segundo saque con margen."
          : "El rival falla el primero. Presiona su segundo servicio.";
        renderMatch();
      }
      return;
    }
    match.serveNumber = 1;
    recordPointStats(match, !playerServing, strategy, false, true, playerServing);
    if (!silent) TennisAudio.play(!playerServing ? "pointWin" : "pointLoss");
    const message = playerServing
      ? `¡Doble falta! Punto para ${match.rival.name}.`
      : `¡Doble falta de ${match.rival.name}! Punto gratis.`;
    awardPoint(!playerServing, strategy, message, false, silent);
    return;
  }

  if (match.serveNumber === 1) serverStats.firstIn++;
  const attrs = player.attributes || initialAttributesFor(player.style);
  const aceChance = playerServing && match.serveNumber === 1
    ? clamp(0.04 + (attrs.serve - 50) * 0.002 + (strategy.id === "attack" ? 0.05 : 0) + (match.surface === "Hierba" || match.surface === "Dura cubierta" ? 0.04 : 0), 0.02, 0.22)
    : (!playerServing && match.serveNumber === 1 ? 0.06 : 0);

  if (Math.random() < aceChance) {
    const aceWon = playerServing;
    recordPointStats(match, aceWon, strategy, true, false, playerServing);
    if (!silent) {
      TennisAudio.play("ace");
      animateCourtRally(aceWon, "attack");
    }
    awardPoint(aceWon, strategy, aceWon ? "⚡ ¡ACE limpio a la esquina!" : `⚡ Ace de ${match.rival.name}.`, true, silent);
    return;
  }

  const wonPoint = Math.random() < pointWinChance(strategy, situation);

  // Posibilidad ocasional de Ojo de Halcón cuando pierdes un punto importante jugando en vivo
  if (!silent && !wonPoint && match.challengesLeft > 0 && isKeyPoint(match) && Math.random() < 0.22) {
    match.pendingChallenge = {
      defaultWon: false,
      strategy,
      defaultMsg: `El juez canta bola fuera por milímetros. Punto para ${match.rival.name}.`
    };
    document.getElementById("match-message").textContent = "🦅 ¡Bola dudosa en la línea! El juez la canta fuera. ¿Pides Ojo de Halcón?";
    renderMatch();
    return;
  }

  recordPointStats(match, wonPoint, strategy, false, false, playerServing);
  if (!silent) {
    TennisAudio.play(wonPoint ? "hit" : "pointLoss");
    animateCourtRally(wonPoint, strategy.id);
  }
  let message = wonPoint ? `¡Punto para ti! ${strategy.winText}` : `Punto para ${match.rival.name}. ${strategy.lossText}`;
  if (predictable) message += wonPoint ? " (Ojo: tu patrón es predecible)." : " Te leyó la intención: varía el golpe.";
  awardPoint(wonPoint, strategy, message, true, silent);
}

function awardPoint(wonPoint, strategy, message, playNormal, silent = false) {
  const match = activeMatch;
  if (!match) return;
  if (wonPoint) match.playerPoints++; else match.rivalPoints++;
  const owner = wonPoint ? "player" : "rival";
  if (match.streak.owner === owner) match.streak.count++;
  else match.streak = { owner, count: 1 };
  const streakText = match.streak.count >= 3
    ? ` 🔥 ${wonPoint ? "¡Racha de" : "El rival suma"} ${match.streak.count} puntos seguidos!`
    : "";

  const p = match.playerPoints, r = match.rivalPoints;
  let gameWinner = null;

  if (match.tieBreak) {
    if (p >= 7 && p - r >= 2) gameWinner = "player";
    else if (r >= 7 && r - p >= 2) gameWinner = "rival";
    if (gameWinner) {
      const loserPts = gameWinner === "player" ? r : p;
      match.setHistory.push(gameWinner === "player" ? `7-6(${loserPts})` : `6-7(${loserPts})`);
      endSet(gameWinner === "player", `¡Tie-break ${gameWinner === "player" ? "para ti" : "del rival"} (${Math.max(p, r)}-${loserPts})!`, silent);
      return;
    }
    // En tie-break cambia el saque cada 2 puntos impares
    if ((p + r) % 2 === 1) match.server = match.server === "player" ? "rival" : "player";
    match.serveNumber = 1;
  } else if (p >= 4 && p - r >= 2) {
    gameWinner = "player";
  } else if (r >= 4 && r - p >= 2) {
    gameWinner = "rival";
  } else {
    match.serveNumber = 1;
  }

  if (gameWinner) {
    if (gameWinner === "player") match.playerGames++; else match.rivalGames++;
    match.playerPoints = 0;
    match.rivalPoints = 0;
    match.serveNumber = 1;
    match.server = match.server === "player" ? "rival" : "player";
    if (!silent) TennisAudio.play("game");
    message = gameWinner === "player" ? "✅ ¡Juego para ti!" : `Juego para ${match.rival.name}.`;

    const games = gameWinner === "player" ? match.playerGames : match.rivalGames;
    const other = gameWinner === "player" ? match.rivalGames : match.playerGames;
    const limit = currentGamesPerSet(match);
    if (games >= limit && games - other >= 2) {
      match.setHistory.push(`${match.playerGames}-${match.rivalGames}`);
      endSet(gameWinner === "player", message + streakText, silent);
      return;
    }
    if (match.playerGames >= match.tieAt && match.rivalGames >= match.tieAt && match.playerGames === match.rivalGames) {
      match.tieBreak = true;
      match.playerPoints = 0;
      match.rivalPoints = 0;
      message = `Empate a ${match.tieAt}: ¡se decide en el TIE-BREAK!`;
    }
  }

  if (!silent) {
    document.getElementById("match-message").textContent = message + streakText;
    renderMatch();
  }
}

function endSet(wonSet, message, silent = false) {
  const match = activeMatch;
  if (wonSet) match.setsPlayer++; else match.setsRival++;
  if (match.setsPlayer >= match.setsToWin || match.setsRival >= match.setsToWin) {
    finishMatch(match.setsPlayer >= match.setsToWin);
    return;
  }
  match.setIndex++;
  match.playerGames = 0;
  match.rivalGames = 0;
  match.playerPoints = 0;
  match.rivalPoints = 0;
  match.tieBreak = false;
  match.serveNumber = 1;
  match.challengesLeft = 3;
  if (!silent) {
    const coachTip = match.setsPlayer < match.setsRival
      ? "Tu entrenador desde el palco: «Ajusta el resto y varía alturas para cambiar la dinámica»."
      : "Tu entrenador asiente: «Mantén la intensidad al servicio y no regales errores»." ;
    document.getElementById("match-message").textContent = `${message} Set ${match.setIndex - 1} cerrado (${match.setsPlayer}-${match.setsRival}). ${coachTip}`;
    renderMatch();
  }
}

function pickAiTacticalStrategy(match) {
  const sit = currentShotSituation(match);
  const candidates = matchStrategies.filter(s => s.id !== match.lastStrategyId);
  const chosen = candidates.reduce((best, item) =>
    ((sit.swing[item.id] || 0) + (item.vs[match.rival.style] || 0)) >
    ((sit.swing[best.id] || 0) + (best.vs[match.rival.style] || 0)) ? item : best
  , candidates[0]);
  match.lastStrategyId = chosen.id;
  match.repeatCount = 0;
  return chosen;
}

function simulateToKeyPoint() {
  if (!activeMatch || modalOpen) return;
  const match = activeMatch;
  if (match.pendingChallenge) return;

  let guard = 0;
  const startSet = match.setIndex;
  // Avanza al menos 1 punto para no quedarse atascado si ya está en momento clave
  do {
    if (!activeMatch) return;
    playMatchPoint(pickAiTacticalStrategy(activeMatch), true);
    guard++;
  } while (
    activeMatch &&
    guard < 160 &&
    !isKeyPoint(activeMatch) &&
    activeMatch.setIndex === startSet
  );

  if (activeMatch) {
    renderStats();
    const sit = pointSituation(activeMatch);
    document.getElementById("match-message").textContent = sit
      ? `⚡ Momento clave: ${sit}. ¡Toma el control del punto!`
      : `⚡ Cambio de escenario en Set ${activeMatch.setIndex} (${activeMatch.playerGames}-${activeMatch.rivalGames}). Tú decides.`;
    renderMatch();
  }
}

function matchScoreSummary() {
  if (!activeMatch) return "";
  const sets = activeMatch.setHistory.slice();
  if (activeMatch.playerGames || activeMatch.rivalGames) {
    sets.push(`${activeMatch.playerGames}-${activeMatch.rivalGames}`);
  }
  return sets.join(" · ");
}

function updateHeadToHead(rivalName, won, isFinal = false) {
  const record = player.headToHead[rivalName] || { wins: 0, losses: 0, finals: 0 };
  if (won) record.wins++; else record.losses++;
  if (isFinal) record.finals = (record.finals || 0) + 1;
  player.headToHead[rivalName] = record;
}

function simulateMatch() {
  if (!activeMatch || modalOpen) return;
  const match = activeMatch;
  if (match.pendingChallenge) match.pendingChallenge = null;

  // Probabilidad de ganar basada en OVR, energía y materiales (igual que en partido real)
  const ovrAdv = (player.ovr - match.rival.ovr) * 0.012;
  const eneAdv = (player.energy - 50) * 0.0018;
  const matAdv = equipmentBonusForSurface(match.surface);
  const winChance = clamp(0.5 + ovrAdv + eneAdv + matAdv, 0.1, 0.9);

  // 1. Resolver el set en curso si ya hay juegos jugados (o puntos)
  if (match.playerGames > 0 || match.rivalGames > 0 ||
      match.playerPoints > 0 || match.rivalPoints > 0) {
    const pTakesCurrentSet = Math.random() < winChance;
    if (pTakesCurrentSet) {
      // Ganamos: terminar el set con un marcador verosímil
      const pFinal = 6;
      const rFinal = Math.min(match.rivalGames, Math.floor(Math.random() * 2) + (match.rivalGames >= 5 ? 5 : Math.min(match.rivalGames, 4)));
      match.setHistory.push(`${pFinal}-${Math.min(rFinal, 4)}`);
      match.setsPlayer++;
    } else {
      // Perdemos el set en curso
      const rFinal = 6;
      const pFinal = Math.min(match.playerGames, Math.floor(Math.random() * 2) + (match.playerGames >= 5 ? 5 : Math.min(match.playerGames, 4)));
      match.setHistory.push(`${Math.min(pFinal, 4)}-${rFinal}`);
      match.setsRival++;
    }
    match.playerGames = 0;
    match.rivalGames = 0;
    match.playerPoints = 0;
    match.rivalPoints = 0;
    match.tieBreak = false;
    // Si ya terminó el partido, salir
    if (match.setsPlayer >= match.setsToWin || match.setsRival >= match.setsToWin) {
      applyEffects({ energy: -3 * match.setHistory.length });
      finishMatch(match.setsPlayer >= match.setsToWin);
      return;
    }
  }

  // 2. Simular los sets restantes de forma estadística (nunca excede setsToWin)
  while (match.setsPlayer < match.setsToWin && match.setsRival < match.setsToWin) {
    const pTakes = Math.random() < winChance;
    const tieBreak = Math.random() < 0.18;
    let setStr;
    if (tieBreak) {
      const loserTbPts = randInt(3, 8);
      setStr = pTakes ? `7-6(${loserTbPts})` : `6-7(${loserTbPts})`;
    } else {
      const loserGames = randInt(0, 4);
      setStr = pTakes ? `6-${loserGames}` : `${loserGames}-6`;
    }
    match.setHistory.push(setStr);
    if (pTakes) match.setsPlayer++; else match.setsRival++;
  }

  // Desgaste energético proporcional a sets totales jugados
  applyEffects({ energy: -3 * match.setHistory.length });
  finishMatch(match.setsPlayer >= match.setsToWin);
}

function renderMatch() {
  if (!activeMatch) return;
  const match = activeMatch;
  const court = document.getElementById("court");
  court.classList.remove("court-clay", "court-grass", "court-indoor");
  if (match.surface === "Tierra batida") court.classList.add("court-clay");
  if (match.surface === "Hierba") court.classList.add("court-grass");
  if (match.surface === "Dura cubierta") court.classList.add("court-indoor");

  document.getElementById("match-ovr").textContent = `OVR ${player.ovr} vs ${match.rival.ovr}`;
  document.getElementById("match-player-ovr").textContent = player.ovr;
  document.getElementById("match-rival-ovr").textContent = match.rival.ovr;
  document.getElementById("match-rival-style").textContent =
    `${match.rival.style} (${STYLE_INFO[match.rival.style] || ""}) · ${match.rival.brand || "Wilson"} · ${match.rival.country || "Internacional"}${match.classicRival ? " · 🔥 Rival clásico" : ""}`;
  document.getElementById("match-player-games").textContent = match.playerGames;
  document.getElementById("match-rival-games").textContent = match.rivalGames;
  document.getElementById("match-player-score").textContent = tennisScore(match.playerPoints, match.rivalPoints, match.tieBreak);
  document.getElementById("match-rival-score").textContent = tennisScore(match.rivalPoints, match.playerPoints, match.tieBreak);
  document.getElementById("match-player-serve").textContent = match.server === "player" ? "•" : "";
  document.getElementById("match-rival-serve").textContent = match.server === "rival" ? "•" : "";
  const historyStr = match.setHistory.length ? ` (${match.setHistory.join(" ")})` : "";
  document.getElementById("match-sets").textContent = `Sets ${match.setsPlayer} - ${match.setsRival}${historyStr}`;
  document.getElementById("match-set-label").textContent =
    `Set ${match.setIndex}/${match.setsToWin * 2 - 1} · ${match.formatLabel} · ${match.surface} · Challenges: ${match.challengesLeft}`;
  document.getElementById("match-serve-label").textContent =
    `${match.server === "player" ? "Tu saque" : "Al resto"}${match.serveNumber === 2 ? " · 2º saque" : " · 1º saque"}`;
  document.getElementById("match-break-alert").textContent = pointSituation(match);
  document.getElementById("match-turn-label").textContent = `Punto ${match.pointNumber}`;

  // Mini tira de estadísticas en vivo
  const pSt = match.stats.player;
  const rSt = match.stats.rival;
  const firstPct = pSt.firstTotal ? Math.round((pSt.firstIn / pSt.firstTotal) * 100) : 0;
  const liveStatsEl = document.getElementById("match-live-stats");
  if (liveStatsEl) {
    liveStatsEl.textContent =
      `Aces: ${pSt.aces}-${rSt.aces} · Winners: ${pSt.winners}-${rSt.winners} · ` +
      `Errores: ${pSt.unforcedErrors}-${rSt.unforcedErrors} · 1º Saque: ${firstPct}% · ` +
      `BP: ${pSt.bpWon}/${pSt.bpTotal}`;
  }

  // Selector compacto de plan táctico y descripción visible de su efecto
  const planBar = document.getElementById("match-plan-bar");
  const planDesc = document.getElementById("match-plan-desc");
  if (planBar) {
    planBar.replaceChildren();
    MATCH_PLANS.forEach(plan => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `plan-chip${match.plan === plan.id ? " active" : ""}`;
      btn.textContent = plan.label;
      btn.title = plan.desc;
      btn.addEventListener("click", () => setMatchPlan(plan.id));
      planBar.appendChild(btn);
    });
    const activePlan = MATCH_PLANS.find(p => p.id === match.plan) || MATCH_PLANS[0];
    if (planDesc) planDesc.textContent = `Plan activo (${activePlan.label}): ${activePlan.desc}`;
  }

  const situation = currentShotSituation(match);
  document.getElementById("match-situation").textContent =
    `${situation.icon} ${situation.title}: ${situation.detail}`;
  const read = patternRead(match);
  const bar = document.getElementById("pattern-bar");
  bar.style.width = `${read}%`;
  bar.classList.toggle("pattern-high", read >= 50);
  document.getElementById("pattern-label").textContent = patternMessage(read);

  const container = document.getElementById("match-choices");
  container.replaceChildren();

  if (match.pendingChallenge) {
    const yesBtn = document.createElement("button");
    yesBtn.className = "choice-btn challenge-btn";
    yesBtn.innerHTML = `<strong>🦅 [1] Pedir Ojo de Halcón (${match.challengesLeft} restantes)</strong><small>Reclama la bola dudosa en la línea.</small>`;
    yesBtn.addEventListener("click", () => resolveChallenge(false));
    const noBtn = document.createElement("button");
    noBtn.className = "choice-btn";
    noBtn.innerHTML = `<strong>✋ [2] Aceptar el canto del juez</strong><small>Conservas tus challenges para más adelante.</small>`;
    noBtn.addEventListener("click", () => resolveChallenge(true));
    container.append(yesBtn, noBtn);
    return;
  }

  matchStrategies.forEach((strategy, idx) => {
    const button = document.createElement("button");
    button.className = "choice-btn";
    button.dataset.shortcut = String(idx + 1);
    const title = document.createElement("strong");
    title.textContent = `[${idx + 1}] ` + (match.server === "player" ? strategy.serveTitle : strategy.title);
    const detail = document.createElement("small");
    detail.textContent = match.server === "player" ? strategy.serveDetail : strategy.detail;
    button.append(title, detail);
    button.addEventListener("click", () => playMatchPoint(strategy));
    container.appendChild(button);
  });
}

function finishMatch(won) {
  const match = activeMatch;
  const score = matchScoreSummary();
  const pSt = match.stats.player;
  const rSt = match.stats.rival;
  const firstPct = pSt.firstTotal ? Math.round((pSt.firstIn / pSt.firstTotal) * 100) : 64;

  // IMPORTANTE: nunca sobrescribimos player.style para respetar la identidad elegida y el bono de raqueta
  player.experience += won ? 3 : 2;
  updateHeadToHead(match.rival.name, won, Boolean(match.isFinal));
  if (typeof isTopTenRival === "function" && isTopTenRival(match.rival.name)) {
    if (won) player.vsTop10.wins++;
    else player.vsTop10.losses++;
  }

  TennisAudio.play(won ? "game" : "pointLoss");
  activeMatch = null;
  document.getElementById("game-screen").classList.remove("in-match");
  document.getElementById("match-screen").hidden = true;
  document.getElementById("scenario-box").hidden = false;
  document.getElementById("choices-container").hidden = false;
  applyEffects({ energy: -3 });

  if (match.tournamentRound) {
    if (won) { player.matchesWon++; player.seasonMatchesWon++; }
    else { player.matchesLost++; player.seasonMatchesLost++; }
    applyEffects({
      serve: won ? 1 : 0,
      groundstroke: 1,
      mental: won ? 1 : 0,
      ovr: won ? 1 : 0
    });
    advanceTournament(won, match.tournamentRound, score, { aces: pSt.aces, winners: pSt.winners, firstPct, rAces: rSt.aces });
    return;
  }

  if (won) {
    player.matchesWon++;
    player.seasonMatchesWon++;
    const pointsEarned = match.highStakes ? 20 : 10;
    applyEffects({ groundstroke: 2, mental: 1, ovr: 1, fame: match.highStakes ? 10 : 6, money: match.highStakes ? 75 : 35 });
    player.rankingPoints += pointsEarned;
    player.seasonPoints += pointsEarned;
    player.seasonNonTournamentPoints += pointsEarned;
    addLog(`🏆 ¡Victoria ante ${match.rival.name} (${score})! +${pointsEarned} pts.`, "positive");
    showModal({
      icon: "🏆",
      title: "¡Victoria!",
      message: `Derrotas a ${match.rival.name} sobre ${match.surface} (${score}).`,
      stats: [
        { label: "Ranking", value: `+${pointsEarned} pts` },
        { label: "Aces / Winners", value: `${pSt.aces} / ${pSt.winners}` },
        { label: "1º Saque", value: `${firstPct}%` },
        { label: "Premio", value: `+$${match.highStakes ? 75 : 35}` }
      ],
      actions: [{ label: "Seguir con la carrera", primary: true, onClick: finishScenario }]
    });
  } else {
    player.matchesLost++;
    player.seasonMatchesLost++;
    applyEffects({ mental: 2, groundstroke: 1, ovr: -1, fame: -2, money: 10 });
    addLog(`💔 Derrota ante ${match.rival.name} (${score}).`, "negative");
    showModal({
      icon: "💔",
      title: "Derrota",
      message: `${match.rival.name} se impone sobre ${match.surface} (${score}).`,
      stats: [
        { label: "Aces / Winners", value: `${pSt.aces} / ${pSt.winners}` },
        { label: "1º Saque", value: `${firstPct}%` },
        { label: "Aprendizaje", value: "+2 Mental" }
      ],
      actions: [{ label: "Continuar", primary: true, onClick: finishScenario }]
    });
  }
}
