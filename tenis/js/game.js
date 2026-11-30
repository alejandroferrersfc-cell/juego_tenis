// ===== Flujo del juego: atributos, economía, patrocinios, temporadas y retiro =====
function computeOvr() {
  return computePlayerOvr(player);
}

function activeSponsorContract() {
  if (!player.sponsorContractId) return null;
  return SPONSOR_CONTRACTS.find(c => c.id === player.sponsorContractId) || null;
}

function upgradeSponsorContract() {
  const pos = liveRankingPosition();
  const eligible = SPONSOR_CONTRACTS.slice().reverse().find(c =>
    (c.id === "local-club") ||
    (c.id === "joma-sport" && (player.fame >= 20 || pos <= 300)) ||
    (c.id === "lacoste-tour" && (player.fame >= 38 || pos <= 150)) ||
    (c.id === "babolat-elite" && (player.fame >= 55 || pos <= 60)) ||
    (c.id === "nike-icon" && (player.fame >= 75 || pos <= 20))
  ) || SPONSOR_CONTRACTS[0];
  player.sponsorContractId = eligible.id;
  player.sponsor = eligible.monthly;
  player.sponsorSeasonBonusPaid = false;
  addLog(`✍️ Nuevo patrocinio oficial: ${eligible.name} ($${eligible.monthly}/mes · Objetivo: ${eligible.label}).`, "positive");
}

function checkSponsorObjectiveCompleted() {
  const contract = activeSponsorContract();
  if (!contract || player.sponsorSeasonBonusPaid) return null;
  const pos = liveRankingPosition();
  let ok = false;
  if (contract.objectiveType === "top") ok = pos <= contract.target;
  else if (contract.objectiveType === "titles") ok = (player.seasonTitles || 0) >= contract.target;
  else if (contract.objectiveType === "slamSemi") ok = (player.seasonSlamSemiOrBetter || 0) >= contract.target;
  if (ok) {
    player.sponsorSeasonBonusPaid = true;
    player.money += contract.bonus;
    player.fame = clamp(player.fame + 8, 0, 100);
    return contract;
  }
  return null;
}

function applyAttributeGain(key, delta) {
  if (!player.attributes) player.attributes = initialAttributesFor(player.style);
  const current = player.attributes[key] || 50;
  if (delta > 0) {
    // Rendimientos decrecientes suaves: permite llegar hasta 99 en carrera larga
    const factor = clamp((1.15 - current / 118) * coachMultiplier(), 0.25, 1.8);
    const gain = Math.max(1, Math.round(delta * factor));
    player.attributes[key] = clamp(current + gain, 1, 99);
  } else if (delta < 0) {
    player.attributes[key] = clamp(current + delta, 1, 99);
  }
}

function applyEffects(effects) {
  if (!effects) return;
  const energyChange = effects.energy || 0;
  player.energy = clamp(player.energy + (energyChange > 0 ? energyChange * (1 + recoveryBonus()) : energyChange), 0, 100);

  ATTRIBUTES_META.forEach(meta => {
    if (effects[meta.key]) applyAttributeGain(meta.key, effects[meta.key]);
  });
  if (effects.skill) {
    ATTRIBUTES_META.forEach(meta => applyAttributeGain(meta.key, Math.round(effects.skill * 0.35)));
  }

  player.skill = computeSkillFromAttributes(player.attributes);
  if (effects.ovr) player.ovrBonus = clamp((player.ovrBonus || 0) + effects.ovr, -10, 14);
  player.ovr = computeOvr();
  player.fame = clamp(player.fame + (effects.fame || 0), 0, 100);
  player.money = Math.max(0, player.money + (effects.money || 0));
  if (effects.sponsor !== undefined) player.sponsor = effects.sponsor;
  if (effects.upgradeSponsor) upgradeSponsorContract();
  if (effects.flags) Object.assign(player.flags, effects.flags);
  if (effects.injuryMonths) {
    player.injuryMonths = effects.injuryMonths;
    skipInjuryTick = true;
    addLog(`🏥 Lesión: ${formatInjuryDuration(player.injuryMonths)} de baja. No podrás competir hasta recuperarte.`, "negative");
  }
}

function formatInjuryDuration(months) {
  if (months === 0.5) return "2 semanas";
  return `${months} ${months === 1 ? "mes" : "meses"}`;
}

function injuryRisk() {
  const surfaceRisk = player.lastSurface === "Dura cubierta" ? 0.012 : player.lastSurface === "Dura" ? 0.006 : 0;
  const fatigueRisk = player.energy < 25 ? 0.045 : 0;
  const ignoredRisk = player.flags.fatigueIgnored ? 0.03 : 0;
  const workloadRisk = Math.max(0, player.workload - 1) * 0.018;
  const prevention = typeof recoveryBonus === "function" ? recoveryBonus() : 0;
  return clamp((workloadRisk + fatigueRisk + surfaceRisk + ignoredRisk) * (1 - prevention), 0.004, 0.14);
}

function registerWorkload(surface, intense = false) {
  player.workload = clamp(player.workload + (intense ? 2 : 1), 0, 6);
  player.lastSurface = surface;
}

function isScenarioEligible(scenario) {
  if (scenario.onlyFirst || scenario.month !== undefined) return false;
  if (scenario.once && player.onceDone.includes(scenario.id)) return false;
  return !scenario.when || scenario.when(player);
}

function pickScenarioId() {
  if (player.season === 1 && player.turn === 1) return "primera-semana";
  const fixed = SCENARIOS.find(scenario => scenario.month === player.turn - 1);
  if (fixed) return fixed.id;
  const eligible = SCENARIOS.filter(isScenarioEligible);
  const urgent = eligible.find(scenario => scenario.priority);
  let chosen = urgent;
  if (!chosen) {
    let pool = eligible.filter(scenario => !player.usedScenarios.includes(scenario.id));
    if (!pool.length) { player.usedScenarios = []; pool = eligible; }
    chosen = randomItem(pool);
    player.usedScenarios.push(chosen.id);
  }
  if (chosen.once) player.onceDone.push(chosen.id);
  return chosen.id;
}

function monthlyIncome() {
  const sponsorMonthly = activeSponsorContract() ? activeSponsorContract().monthly : (player.sponsor || 0);
  return 6 + sponsorMonthly + Math.floor(player.fame / 4);
}

function processMonthlyFinances() {
  const gross = monthlyIncome();
  const staffCost = typeof monthlyStaffCost === "function" ? monthlyStaffCost() : 0;
  const net = gross - staffCost;
  if (player.money + net < 0 && staffCost > 0) {
    // Despedir al miembro más caro si no se puede pagar la nómina
    const staffOwned = SHOP_ITEMS.filter(item => isStaffItem(item) && ownsShopItem(item.id))
      .sort((a, b) => b.monthlyCost - a.monthlyCost);
    if (staffOwned.length) {
      const dropped = staffOwned[0];
      player.inventory = player.inventory.filter(id => id !== dropped.id);
      addLog(`💸 Sin liquidez para sueldos: ${dropped.brand} (${dropped.name}) deja tu equipo.`, "negative");
    }
  }
  const finalCost = typeof monthlyStaffCost === "function" ? monthlyStaffCost() : 0;
  player.money = Math.max(0, player.money + gross - finalCost);
  if (player.turn > 1 || player.season > 1) {
    addLog(`💶 Balance del mes: +$${gross} ingresos${finalCost ? ` · -$${finalCost} equipo técnico` : ""}.`);
  }
}

function beginTurn() {
  expireEventPoints();
  // Simular torneos pasados del mes anterior para mantener vivo el ranking ATP
  if (player.turn > 1 && typeof ensureSimulatedResult === "function") {
    eventsForTurn(player.turn - 1).forEach(ev => ensureSimulatedResult(ev));
  }
  const pos = liveRankingPosition();
  if (pos === 1) player.monthsAtOne = (player.monthsAtOne || 0) + 1;
  updateRank();

  player.energy = clamp(player.energy + 9 * (1 + recoveryBonus()), 0, 100);
  player.experience += 1;
  processMonthlyFinances();

  player.currentScenarioId = pickScenarioId();
  player.phase = "scenario";
  if (olympicEvent() && !player.olympicCalled) {
    player.olympicCalled = true;
    addLog(olympicSummoned()
      ? `🏅 ${player.country} te convoca para los Juegos Olímpicos de ${olympicHost()} en agosto.`
      : `🏅 Este año hay Juegos Olímpicos en ${olympicHost()}, pero ${player.country} pide 450 pts, Top 150 o 70 de fama.`,
      olympicSummoned() ? "positive" : "");
  }
  if (player.turn === 11 && !player.davisCalled) {
    player.davisCalled = true;
    addLog(davisCupSummoned()
      ? `🏆 ¡Convocatoria de Copa Davis! ${player.country} cuenta contigo este mes.`
      : `🏆 Copa Davis este mes: alcanza el Top 220 o 45 de fama para que ${player.country} te convoque.`);
  }
  saveGame();
  renderAll();
}

function handleChoice(index) {
  if (modalOpen || seasonSummaryPending || activeMatch || tournamentInProgress() || player.phase !== "scenario") return;
  const scenario = getScenario(player.currentScenarioId);
  const choice = scenario?.choices[index];
  if (!choice) return;

  const cost = Math.max(0, -(choice.effects.money || 0));
  if (player.money < cost) {
    addLog(`No tienes fondos suficientes. Necesitas $${cost}.`, "negative");
    renderScenario();
    return;
  }
  if (player.injuryMonths > 0 && choice.effects.match) {
    addLog(`No puedes competir hasta completar la rehabilitación (${formatInjuryDuration(player.injuryMonths)} restantes).`, "negative");
    return;
  }

  applyEffects(choice.effects);
  if (choice.log) addLog(choice.log);

  if (choice.effects.match) {
    const surface = (eventForTurn(player.turn) || {}).surface || randomItem(SURFACES);
    registerWorkload(surface, Boolean(choice.effects.highStakes));
    startMatch({
      title: scenario.title,
      rival: pickRival(choice.effects.highStakes),
      highStakes: choice.effects.highStakes,
      surface,
      format: choice.effects.highStakes ? "highStakes" : "scenario"
    });
    renderStats();
    return;
  }
  if (choice.effects.risk && (player.energy < 20 || Math.random() < injuryRisk())) {
    applyEffects({ energy: -22, physical: -2, fame: -4 });
    addLog("⚠️ ¡Colapso físico! Forzar sin descanso pasó factura.", "negative");
  }
  finishScenario();
}

function finishScenario() {
  const events = eventsForTurn(player.turn);
  const available = events.filter(event => !tournamentResults[event.id] && tournamentEligibility(event).ok);
  if (available.length) {
    player.phase = "tournament";
    selectedTournamentId = available[0].id;
    renderAll();
    return;
  }
  events.forEach(event => {
    if (tournamentResults[event.id]) return;
    tournamentResults[event.id] = {
      status: player.injuryMonths > 0 ? "lesion" : "ineligible",
      winner: "", points: 0, name: event.name
    };
  });
  endTurn();
}

function endTurn() {
  updateRank();
  if (player.injuryMonths > 0 && !skipInjuryTick) {
    player.injuryMonths = Math.max(0, player.injuryMonths - (player.injuryMonths === 0.5 ? 0.5 : 1));
    if (player.injuryMonths === 0) {
      player.ovrBonus = clamp((player.ovrBonus || 0) + 3, -10, 14);
      player.ovr = computeOvr();
      addLog("✅ Completas la rehabilitación y vuelves a competir.", "positive");
    }
  }
  skipInjuryTick = false;
  if (player.turn < SEASON_LENGTH) {
    player.turn++;
    beginTurn();
  } else {
    showSeasonSummary();
  }
}

function showSeasonSummary() {
  if (seasonSummaryPending) return;
  seasonSummaryPending = true;
  if (typeof ensureSimulatedResult === "function") {
    eventsForTurn(SEASON_LENGTH).forEach(ev => ensureSimulatedResult(ev));
  }
  if (player.previousSeasonNonTournamentPoints > 0) {
    const expired = player.previousSeasonNonTournamentPoints;
    player.rankingPoints = Math.max(0, player.rankingPoints - expired);
    player.seasonPointsExpired += expired;
    addLog(`⌛ Caducan ${expired} puntos de partidos de la temporada anterior.`, "negative");
    updateRank();
  }
  const sponsorBonus = checkSponsorObjectiveCompleted();
  const endingPosition = liveRankingPosition(player.rankingPoints);
  const positionChange = player.seasonStartPosition - endingPosition;
  const netPoints = player.rankingPoints - player.seasonStartRankingPoints;
  recordSeasonRanking();

  document.getElementById("season-summary-title").textContent = `¡Fin de la temporada ${player.season}!`;
  document.getElementById("season-summary-message").textContent =
    `Cierras el año en el puesto #${endingPosition} (${player.rank}) · Mejor puesto histórico: #${player.careerHigh}.` +
    (sponsorBonus ? ` 🎯 ¡Objetivo de ${sponsorBonus.name} cumplido (+$${sponsorBonus.bonus})!` : "");
  document.getElementById("summary-record").textContent = `${player.seasonMatchesWon}V - ${player.seasonMatchesLost}D`;
  document.getElementById("summary-ranking-change").textContent = positionChange > 0 ? `↑ ${positionChange} puestos`
    : positionChange < 0 ? `↓ ${Math.abs(positionChange)} puestos` : "Sin cambios";
  document.getElementById("summary-points-change").textContent =
    `${netPoints > 0 ? "+" : ""}${netPoints} (${player.seasonPoints} ganados · ${player.seasonPointsExpired} caducados)`;
  document.getElementById("summary-tournaments").textContent = `${player.seasonTournamentEntries} / ${SEASON_LENGTH}`;

  const winners = Object.values(tournamentResults)
    .filter(result => result.status === "completed" && result.winner === player.name)
    .map(result => result.name);
  document.getElementById("summary-tournament-winners").textContent = winners.length
    ? `🏆 Títulos de la temporada: ${winners.join(" · ")}`
    : "No levantaste ningún título esta temporada.";
  const seasonMedals = player.medals.filter(medal => medal.season === player.season);
  if (seasonMedals.length) {
    document.getElementById("summary-tournament-winners").textContent +=
      ` 🥇 Medallas olímpicas: ${seasonMedals.map(medal => medal.medal).join(" · ")}.`;
  }

  document.getElementById("career-tabs").hidden = true;
  ["career-panel", "ranking-panel", "calendar-panel", "shop-panel"].forEach(id => { document.getElementById(id).hidden = true; });
  document.getElementById("season-summary").hidden = false;
  renderStats();
  renderRanking();
}

function continueAfterSeasonSummary() {
  if (!seasonSummaryPending) return;
  seasonSummaryPending = false;
  document.getElementById("season-summary").hidden = true;
  document.getElementById("career-tabs").hidden = false;
  startNextSeason();
}

function startNextSeason() {
  if (player.age + 1 > MAX_AGE) {
    endGame(`Con ${player.age} años cuelgas la raqueta tras una carrera inolvidable.`);
    return;
  }
  player.previousSeasonNonTournamentPoints = player.seasonNonTournamentPoints;
  previousSeasonTournamentPoints = { ...currentSeasonTournamentPoints };
  currentSeasonTournamentPoints = {};
  player.season++;
  player.age++;
  player.turn = 1;
  player.seasonPoints = 0;
  player.seasonMatchesWon = 0;
  player.seasonMatchesLost = 0;
  player.seasonTitles = 0;
  player.seasonSlamSemiOrBetter = 0;
  player.seasonTournamentEntries = 0;
  player.seasonPointsExpired = 0;
  player.seasonNonTournamentPoints = 0;
  player.sponsorSeasonBonusPaid = false;
  player.seasonStartPosition = liveRankingPosition(player.rankingPoints);
  player.seasonStartRankingPoints = player.rankingPoints;
  player.wildcardUsed = false;
  player.olympicCalled = false;
  player.davisCalled = false;
  player.usedScenarios = [];
  tournamentResults = {};
  tournamentProcessed = {};
  activeTournament = null;
  selectedTournamentId = TOURNAMENTS[0].id;
  player.energy = clamp(player.energy + 25 * (1 + recoveryBonus()), 0, 100);
  player.workload = Math.max(0, player.workload - 2);

  if (typeof advanceTourSeason === "function") advanceTourSeason();
  addLog(`📅 Temporada ${player.season} (${player.age} años). ¡A por un gran año!`, "positive");

  if (player.age >= 32) {
    const drop = Math.max(0, player.age - 31 - Math.floor(player.experience / 45));
    if (drop > 0) {
      applyEffects({ physical: -drop });
      addLog(`⏳ El paso de los años reduce tu físico (-${drop}), aunque tu experiencia mantiene la lectura táctica.`, "negative");
    }
  }

  while (player.injuryMonths >= SEASON_LENGTH) {
    player.injuryMonths -= SEASON_LENGTH;
    player.seasonsMissed++;
    Object.entries(previousSeasonTournamentPoints).forEach(([eventId, points]) => {
      player.rankingPoints = Math.max(0, player.rankingPoints - points);
      player.seasonPointsExpired += points;
      delete previousSeasonTournamentPoints[eventId];
    });
    player.rankingPoints = Math.max(0, player.rankingPoints - player.previousSeasonNonTournamentPoints);
    player.seasonPointsExpired += player.previousSeasonNonTournamentPoints;
    player.previousSeasonNonTournamentPoints = 0;
    updateRank();
    recordSeasonRanking(true);
    addLog(`🏥 Te pierdes la temporada ${player.season} completa por lesión.`, "negative");
    player.seasonPointsExpired = 0;
    player.season++;
    player.age++;
    player.seasonStartPosition = liveRankingPosition(player.rankingPoints);
    player.seasonStartRankingPoints = player.rankingPoints;
  }

  if (player.age > MAX_AGE) {
    endGame("La lesión te ha mantenido demasiado tiempo fuera: toca despedirse del circuito.");
    return;
  }
  showCareerTab("career");
  beginTurn();
}

function prepareGameScreen() {
  document.getElementById("game-screen").classList.remove("in-match");
  document.getElementById("match-screen").hidden = true;
  document.getElementById("scenario-box").hidden = false;
  document.getElementById("choices-container").hidden = false;
  document.getElementById("career-tabs").hidden = false;
  document.getElementById("season-summary").hidden = true;
  closeModal();
  document.getElementById("log").replaceChildren();
  document.getElementById("start-screen").classList.remove("active");
  document.getElementById("end-screen").classList.remove("active");
  document.getElementById("game-screen").classList.add("active");
  showCareerTab("career");
}

function startGame() {
  const name = document.getElementById("player-name").value.trim();
  if (!name) { alert("Por favor, ingresa un nombre o apodo."); return; }
  const country = document.getElementById("player-country").value || "España";
  const style = document.getElementById("player-style").value || "Polivalente";
  resetState(name, country, style);
  prepareGameScreen();
  addLog(`🎾 Comienza la carrera de ${player.name} (${country} · ${style}). ¡Objetivo: #1 del mundo!`, "positive");
  beginTurn();
}

function continueGame() {
  if (!loadSave()) { clearSave(); alert("No se pudo cargar la partida guardada."); return; }
  updateRank();
  prepareGameScreen();
  addLog(`📂 Carrera de ${player.name} cargada.`, "positive");
  renderAll();
}

function retireCareer() {
  if (modalOpen || !document.getElementById("game-screen").classList.contains("active") || activeMatch) return;
  if (!confirm("¿Seguro que quieres retirarte? Tu carrera terminará aquí.")) return;
  endGame(`Te retiras a los ${player.age} años tras ${player.season} temporadas en el circuito.`);
}

function endGame(message) {
  clearSave();
  document.getElementById("game-screen").classList.remove("active");
  document.getElementById("end-screen").classList.add("active");
  document.getElementById("end-title").textContent = "🏁 Salón de la Fama · Retiro";
  document.getElementById("end-message").textContent = message;
  const trophies = player.trophies || [];
  const gs = trophies.filter(t => t.tier === "Grand Slam").length;
  const m1000 = trophies.filter(t => t.tier.startsWith("ATP Masters")).length;
  const top10 = player.vsTop10 || { wins: 0, losses: 0 };
  document.getElementById("end-stats").textContent = [
    `🏅 Categoría final: ${player.rank} · Mejor ranking histórico: #${player.careerHigh}`,
    `👑 Meses como Nº 1 mundial: ${player.monthsAtOne || 0}`,
    `⭐ OVR final: ${player.ovr} · Estilo: ${player.style}`,
    `🎂 Edad al retirarte: ${player.age} años (${player.season} temporadas)`,
    `📊 Balance total: ${player.matchesWon}V - ${player.matchesLost}D · vs Top 10: ${top10.wins}V - ${top10.losses}D`,
    `🏆 Títulos totales: ${trophies.length} (${gs} Grand Slams · ${m1000} Masters 1000)`,
    `🥇 Medallas olímpicas: ${(player.medals || []).length} · 🏆 Copas Davis: ${(player.davisCups || []).length}`,
    `🌟 Fama final: ${player.fame} · 💰 Patrimonio: $${player.money}`
  ].join("\n");
}
