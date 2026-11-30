// ===== Interfaz: atributos, ranking vivo, gráfica SVG, calendario y atajos =====
let modalOpen = false;
let currentModalPrimaryAction = null;

function addLog(text, type = "") {
  const log = document.getElementById("log");
  const entry = document.createElement("div");
  entry.className = `log-entry ${type}`;
  entry.textContent = `T${player.season}·M${player.turn}: ${text}`;
  log.prepend(entry);
}

function getScenario(id) {
  return SCENARIOS.find(scenario => scenario.id === id);
}

function tierIcon(eventOrTier) {
  const tier = typeof eventOrTier === "string" ? eventOrTier : eventOrTier.tier;
  if (tier === "Juegos Olímpicos") return "🥇";
  if (tier === "Copa Davis") return "🇺🇳";
  if (tier === "Copa de Maestros") return "🏆";
  if (tier === "Grand Slam") return "🎾";
  if (tier.startsWith("ATP Masters")) return "💎";
  if (tier === "ATP 500") return "🥈";
  if (tier === "ATP 250") return "🥉";
  if (tier === "ATP Challenger") return "⚡";
  return "🎽";
}

function renderAll() {
  renderStats();
  renderScenario();
  renderRanking();
  renderCalendar();
  renderShop();
}

function renderStats() {
  const pos = liveRankingPosition();
  const sponsor = activeSponsorContract();
  const staffCost = typeof monthlyStaffCost === "function" ? monthlyStaffCost() : 0;
  document.getElementById("name-val").textContent = `${player.name} · ${player.country} (#${pos})`;
  document.getElementById("rank-val").textContent = `${player.rank} · Career High #${player.careerHigh}`;
  document.getElementById("career-progress").textContent =
    `Temporada ${player.season} · ${player.age} años · ${MONTHS[player.turn - 1]} (${player.turn}/${SEASON_LENGTH}) · ` +
    `${player.matchesWon}V-${player.matchesLost}D · ${player.rankingPoints} pts · ` +
    `Neto/mes: ${monthlyIncome() - staffCost >= 0 ? "+" : ""}$${monthlyIncome() - staffCost} · Estilo ${player.style}` +
    (sponsor ? ` · Patrocinio: ${sponsor.name} (${sponsor.label})` : "");

  const injuryStatus = document.getElementById("injury-status");
  injuryStatus.hidden = player.injuryMonths <= 0;
  injuryStatus.textContent = player.injuryMonths > 0
    ? `🏥 Lesionado: ${formatInjuryDuration(player.injuryMonths)} de baja`
    : "";

  document.getElementById("ovr-val").textContent = player.ovr;
  document.getElementById("energy-val").textContent = Math.round(player.energy);
  document.getElementById("skill-val").textContent = player.skill;
  document.getElementById("fame-val").textContent = player.fame;
  document.getElementById("money-val").textContent = player.money;

  document.getElementById("energy-bar").style.width = `${player.energy}%`;
  document.getElementById("ovr-bar").style.width = `${player.ovr}%`;
  document.getElementById("skill-bar").style.width = `${player.skill}%`;
  document.getElementById("fame-bar").style.width = `${player.fame}%`;
  document.getElementById("energy-bar").style.backgroundColor = player.energy < 30 ? "#ef4444" : "#10b981";
  document.getElementById("ovr-bar").style.backgroundColor = "#f59e0b";
  document.getElementById("skill-bar").style.backgroundColor = player.skill < 45 ? "#f59e0b" : "#10b981";
  document.getElementById("fame-bar").style.backgroundColor = player.fame < 30 ? "#64748b" : "#3b82f6";

  // 5 Atributos de tenis
  const attrsStrip = document.getElementById("attributes-strip");
  if (attrsStrip && player.attributes) {
    attrsStrip.replaceChildren();
    ATTRIBUTES_META.forEach(meta => {
      const val = player.attributes[meta.key] || 50;
      const chip = document.createElement("div");
      chip.className = "attr-chip";
      chip.innerHTML = `<span>${meta.icon} ${meta.label}</span><strong>${val}</strong>`;
      attrsStrip.appendChild(chip);
    });
  }

  const muteBtn = document.getElementById("mute-btn");
  if (muteBtn && typeof TennisAudio !== "undefined") {
    muteBtn.textContent = TennisAudio.isMuted() ? "🔇 Sonido" : "🔊 Sonido";
  }
}

function makeChoiceButton(titleText, detailText, onClick, disabled = false, tooltip = "") {
  const button = document.createElement("button");
  button.className = "choice-btn";
  const title = document.createElement("strong");
  title.textContent = titleText;
  const detail = document.createElement("small");
  detail.textContent = detailText;
  button.append(title, detail);
  button.disabled = disabled;
  if (tooltip) button.title = tooltip;
  button.addEventListener("click", onClick);
  return button;
}

function renderScenario() {
  const container = document.getElementById("choices-container");
  container.replaceChildren();

  if (player.phase === "tournament") {
    const events = eventsForTurn(player.turn);
    if (tournamentInProgress() && !activeMatch) {
      container.appendChild(makeChoiceButton(
        "▶️ Seguir con el torneo",
        `${activeTournament.event.name} · ${activeTournament.roundNames[activeTournament.roundIndex]}.`,
        () => startTournamentMatch()
      ));
    }
    document.getElementById("scenario-title").textContent = `🏟️ Torneos de ${MONTHS[player.turn - 1]}`;
    document.getElementById("scenario-text").textContent =
      `Tu puesto actual: #${liveRankingPosition()}. Empieza en ITF/Challenger para sumar puntos y desbloquear ATP 250, ATP 500, Masters y Grand Slams.`;
    events.forEach(event => {
      const result = tournamentResults[event.id];
      const eligibility = tournamentEligibility(event);
      const blocked = hasPlayedTournamentThisTurn();
      const pos = liveRankingPosition();
      const homeLabel = isHomeTournament(event) ? " · 🏠 En tu país" : "";
      const detail = `${tierIcon(event)} ${event.tier} · ${event.surface}${homeLabel} · ` +
        `Acceso ~#${entryPositionFor(event)} (tú #${pos}) · Coste $${event.cost}` +
        (eligibility.qualifying ? " · Vía fase previa" : "") +
        (eligibility.wildcard ? " · 🎟️ Wildcard disponible" : "");
      const tooltip = result ? result.reason || "Ya hay resultado."
        : blocked ? "Ya jugaste otro torneo este mes."
        : !eligibility.ok ? eligibility.reason : "";
      container.appendChild(makeChoiceButton(
        result ? `${event.name} (cerrado)` : event.name,
        detail,
        () => enterTournament(event.id),
        Boolean(result) || blocked || !eligibility.ok,
        tooltip
      ));
    });
    container.appendChild(makeChoiceButton(
      "⏭️ Saltarme los torneos del mes",
      "Descansas, recuperas +10 de energía y bajas carga física, pero no sumas puntos.",
      skipTournament
    ));
    return;
  }

  const scenario = getScenario(player.currentScenarioId);
  if (!scenario) return;
  document.getElementById("scenario-title").textContent = scenario.title;
  document.getElementById("scenario-text").textContent = scenario.text;
  scenario.choices.forEach((choice, index) => {
    const cost = Math.max(0, -(choice.effects.money || 0));
    const canAfford = player.money >= cost;
    const blockedByInjury = player.injuryMonths > 0 && choice.effects.match;
    const tooltip = !canAfford ? `Necesitas $${cost}.`
      : blockedByInjury ? `Lesionado (${formatInjuryDuration(player.injuryMonths)}).` : "";
    container.appendChild(makeChoiceButton(
      `[${index + 1}] ` + (canAfford ? choice.text : `${choice.text} (Necesitas $${cost})`),
      choice.detail, () => handleChoice(index), !canAfford || blockedByInjury, tooltip
    ));
  });
}

function showCareerTab(tab) {
  if (!["career", "ranking", "calendar", "shop"].includes(tab) || modalOpen) return;
  ["career", "ranking", "calendar", "shop"].forEach(name => {
    const selected = name === tab;
    document.getElementById(`${name}-panel`).hidden = !selected;
    document.getElementById(`${name}-tab`).setAttribute("aria-selected", String(selected));
  });
  if (tab === "career") renderScenario();
  if (tab === "calendar") renderCalendar();
  if (tab === "shop") renderShop();
  if (tab === "ranking") renderRanking();
}

function showModal({ icon = "🎾", title = "", message = "", stats = [], actions = [], celebration = false }) {
  const overlay = document.getElementById("modal-overlay");
  document.getElementById("modal-icon").textContent = icon;
  document.getElementById("modal-title").textContent = title;
  document.getElementById("modal-message").textContent = message;

  const statsBox = document.getElementById("modal-stats");
  statsBox.replaceChildren();
  stats.forEach(stat => {
    const cell = document.createElement("div");
    cell.className = "modal-stat";
    const label = document.createElement("span");
    label.textContent = stat.label;
    const value = document.createElement("strong");
    value.textContent = stat.value;
    cell.append(label, value);
    statsBox.appendChild(cell);
  });

  const actionsBox = document.getElementById("modal-actions");
  actionsBox.replaceChildren();
  currentModalPrimaryAction = null;
  actions.forEach((action, idx) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `modal-btn${action.primary ? " primary" : ""}`;
    button.textContent = action.label;
    const trigger = () => {
      closeModal();
      action.onClick();
    };
    if (action.primary || idx === 0) currentModalPrimaryAction = trigger;
    button.addEventListener("click", trigger);
    actionsBox.appendChild(button);
  });

  overlay.hidden = false;
  modalOpen = true;
  if (celebration) startConfetti(); else stopConfetti();
  const firstButton = actionsBox.querySelector("button");
  if (firstButton) firstButton.focus();
}

function closeModal() {
  document.getElementById("modal-overlay").hidden = true;
  modalOpen = false;
  currentModalPrimaryAction = null;
  stopConfetti();
}

function startConfetti() {
  const layer = document.getElementById("confetti-layer");
  if (!layer) return;
  layer.replaceChildren();
  layer.hidden = false;
  const colors = ["#f59e0b", "#10b981", "#3b82f6", "#ef4444", "#e879f9", "#fde047"];
  for (let i = 0; i < 70; i++) {
    const piece = document.createElement("i");
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.8}s`;
    piece.style.animationDuration = `${1.8 + Math.random() * 1.6}s`;
    layer.appendChild(piece);
  }
}

function stopConfetti() {
  const layer = document.getElementById("confetti-layer");
  if (!layer) return;
  layer.hidden = true;
  layer.replaceChildren();
}

// ----- Gráfica SVG de evolución de ranking y tabla ATP viva -----
function renderRankingChart(seasons) {
  const wrap = document.getElementById("ranking-chart");
  if (!wrap) return;
  if (seasons.length < 2) {
    wrap.innerHTML = `<p class="trophy-empty">Completa al menos una temporada para ver la curva de evolución de tu ranking.</p>`;
    return;
  }
  const ordered = seasons.slice().reverse();
  const w = 520, h = 130, pad = 22;
  const maxPos = Math.max(100, ...ordered.map(s => s.position));
  const points = ordered.map((s, i) => {
    const x = pad + (i / Math.max(1, ordered.length - 1)) * (w - pad * 2);
    // Escala logarítmica para que subir del 20 al 1 luzca tan épico como del 1000 al 100
    const yNorm = Math.log10(Math.max(1, s.position)) / Math.log10(maxPos);
    const y = pad + yNorm * (h - pad * 2);
    return { x, y, pos: s.position, label: `T${s.season}` };
  });
  const pathD = points.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");
  const dots = points.map(pt =>
    `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="4" fill="#10b981"><title>${pt.label}: #${pt.pos}</title></circle>` +
    `<text x="${pt.x.toFixed(1)}" y="${(pt.y - 8).toFixed(1)}" text-anchor="middle" fill="#f8fafc" font-size="10">#${pt.pos}</text>`
  ).join("");
  wrap.innerHTML = `<svg viewBox="0 0 ${w} ${h}" class="ranking-svg" role="img" aria-label="Evolución de ranking por temporada">` +
    `<path d="${pathD}" fill="none" stroke="#f59e0b" stroke-width="2.5" />${dots}</svg>`;
}

function renderLiveAtpStandings() {
  const body = document.getElementById("atp-live-body");
  if (!body || typeof sortedTourStandings !== "function") return;
  body.replaceChildren();
  const standings = sortedTourStandings(true);
  const top = standings.slice(0, 15);
  const playerIdx = standings.findIndex(item => item.you);
  const rows = top.slice();
  if (playerIdx >= 15) {
    rows.push({ divider: true });
    rows.push({ ...standings[playerIdx], customPos: liveRankingPosition() });
  }
  rows.forEach((item, idx) => {
    const tr = document.createElement("tr");
    if (item.divider) {
      tr.innerHTML = `<td colspan="6" class="tour-divider">···</td>`;
      body.appendChild(tr);
      return;
    }
    if (item.you) tr.className = "current-season";
    const pos = item.customPos || (idx + 1);
    const cells = [
      `#${pos}`,
      `${item.name}${item.you ? " (Tú)" : ""}`,
      item.country,
      item.style,
      item.ovr,
      item.points.toLocaleString("es-ES")
    ];
    cells.forEach(val => {
      const td = document.createElement("td");
      td.textContent = val;
      tr.appendChild(td);
    });
    body.appendChild(tr);
  });
}

function renderRanking() {
  const rankIndex = currentRankIndex();
  const nextRank = RANKS[rankIndex + 1];
  const pos = liveRankingPosition();
  const top10 = player.vsTop10 || { wins: 0, losses: 0 };

  document.getElementById("ranking-current").textContent = player.rank;
  document.getElementById("ranking-position").textContent =
    `Puesto ATP actual: #${pos} · Career High: #${player.careerHigh} · Meses #1: ${player.monthsAtOne || 0}`;
  document.getElementById("ranking-points").textContent =
    `${player.rankingPoints.toLocaleString("es-ES")} puntos · Balance vs Top 10: ${top10.wins}V-${top10.losses}D`;
  const bar = document.getElementById("ranking-progress-bar");
  const track = bar.parentElement;
  if (nextRank) {
    const current = RANKS[rankIndex];
    const progress = clamp(((player.rankingPoints - current.minPoints) / (nextRank.minPoints - current.minPoints)) * 100, 0, 100);
    document.getElementById("ranking-next").textContent =
      `Siguiente categoría: ${nextRank.name} · ${Math.max(0, nextRank.minPoints - player.rankingPoints)} pts restantes`;
    bar.style.width = `${progress}%`;
    track.setAttribute("aria-valuenow", Math.round(progress));
  } else {
    document.getElementById("ranking-next").textContent = "Has alcanzado la cima del tenis mundial.";
    bar.style.width = "100%";
    track.setAttribute("aria-valuenow", "100");
  }

  renderLiveAtpStandings();

  const body = document.getElementById("ranking-history");
  body.replaceChildren();
  const currentSeason = {
    season: player.season, age: player.age, rank: player.rank,
    points: player.seasonPoints - player.seasonPointsExpired,
    wins: player.seasonMatchesWon, losses: player.seasonMatchesLost,
    position: pos, current: true
  };
  const seasons = seasonSummaryPending
    ? rankingHistory.slice().reverse()
    : [currentSeason, ...rankingHistory.slice().reverse()];
  seasons.forEach(season => {
    const row = document.createElement("tr");
    if (season.current) row.className = "current-season";
    [
      season.current ? `T${season.season} · En curso` : `T${season.season}${season.missed ? " · Baja" : ""}`,
      `${season.age} años`, season.rank, season.points, `#${season.position}`,
      season.missed ? "—" : `${season.wins}V - ${season.losses}D`
    ].forEach(value => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });
    body.appendChild(row);
  });
  renderRankingChart(seasons);
  renderTrophyCabinet();
}

function renderTrophyCabinet() {
  const box = document.getElementById("trophy-cabinet");
  if (!box) return;
  box.replaceChildren();
  const summary = document.getElementById("trophy-summary");
  const trophies = player.trophies || [];
  if (summary) {
    const counts = {
      total: trophies.length,
      gs: trophies.filter(t => t.tier === "Grand Slam").length,
      masters: trophies.filter(t => t.tier.startsWith("ATP Masters")).length,
      atp: trophies.filter(t => t.tier === "ATP 500" || t.tier === "ATP 250").length,
      lower: trophies.filter(t => t.tier === "ITF Futures" || t.tier === "ATP Challenger").length,
      olympic: trophies.filter(t => t.olympic).length,
      davis: trophies.filter(t => t.davisCup).length,
      cup: trophies.filter(t => t.mastersCup).length
    };
    summary.textContent = `${counts.total} títulos · ${counts.gs} Grand Slams · ${counts.masters} Masters 1000 · ` +
      `${counts.atp} ATP · ${counts.lower} ITF/Challenger · ${counts.cup} ATP Finals · ${counts.olympic} Oros JJ.OO. · ${counts.davis} Copas Davis`;
  }
  if (!trophies.length) {
    const empty = document.createElement("p");
    empty.className = "trophy-empty";
    empty.textContent = "Todavía no has ganado ningún torneo. Empieza en ITF o Challenger.";
    box.appendChild(empty);
  }
  trophies.slice().reverse().forEach(trophy => {
    const card = document.createElement("div");
    card.className = `trophy-card${trophy.olympic ? " olympic" : ""}${trophy.mastersCup ? " masters-cup" : ""}`;
    const icon = document.createElement("span");
    icon.className = "trophy-icon";
    icon.textContent = trophy.olympic ? "🥇" : trophy.mastersCup ? "🏆" : tierIcon(trophy.tier);
    const info = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = trophy.name;
    const detail = document.createElement("small");
    detail.textContent = `T${trophy.season} · ${trophy.age} años · ${trophy.tier} · ${trophy.surface}`;
    info.append(name, detail);
    card.append(icon, info);
    box.appendChild(card);
  });

  const medalBox = document.getElementById("medal-cabinet");
  if (medalBox) {
    const medals = player.medals || [];
    medalBox.textContent = medals.length
      ? medals.slice().reverse().map(m => `${m.medal === "Oro" ? "🥇" : m.medal === "Plata" ? "🥈" : "🥉"} ${m.medal} · ${m.host || olympicHost()} · T${m.season}`).join(" · ")
      : "Sin medallas todavía (los JJ.OO. se disputan cada 4 años sin puntos ATP).";
  }

  const surfaceBox = document.getElementById("trophy-surfaces");
  if (surfaceBox) {
    const counts = Object.fromEntries(SURFACES.map(s => [s, 0]));
    trophies.forEach(t => { if (t.surface in counts) counts[t.surface]++; });
    const finals = player.finals || [];
    surfaceBox.textContent =
      SURFACES.map(s => `${s}: ${counts[s]}`).join(" · ") +
      ` · Finales: ${finals.length} (${finals.filter(f => f.won).length} ganadas)`;
  }

  const headBox = document.getElementById("head-to-head");
  if (headBox) {
    const records = Object.entries(player.headToHead || {})
      .sort((a, b) => (b[1].wins + b[1].losses) - (a[1].wins + a[1].losses))
      .slice(0, 10);
    headBox.textContent = records.length
      ? records.map(([name, rec]) =>
          `${isClassicRivalry(name) ? "🔥 " : ""}${name}: ${rec.wins}V-${rec.losses}D`
        ).join(" · ")
      : "Aún no hay enfrentamientos registrados.";
  }
}

function renderCalendar() {
  const events = eventsForSeason();
  document.getElementById("calendar-intro").textContent =
    `${events.length} torneos en la temporada (ITF, Challengers, ATP 250/500, Masters 1000, Grand Slams, Copa Davis, JJ.OO. y ATP Finals). Puedes consultar cualquier cuadro.`;
  const container = document.getElementById("calendar-events");
  container.replaceChildren();
  events.forEach(event => {
    const result = tournamentResults[event.id];
    const isCurrent = event.month === player.turn - 1;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-event";
    button.dataset.eventId = event.id;
    if (isCurrent && !result && !seasonSummaryPending) button.classList.add("calendar-current");
    button.setAttribute("aria-pressed", String(selectedTournamentId === event.id));
    const name = document.createElement("strong");
    name.textContent = `${MONTHS[event.month]} · ${tierIcon(event)} ${event.name}`;
    const info = document.createElement("span");
    let status = "Próximamente";
    if (result?.status === "completed") status = `Disputado · campeón: ${result.winner} · ${result.points} pts`;
    else if (result?.status === "in-progress") status = "En curso";
    else if (result?.status === "simulado") status = `Celebrado · campeón: ${result.winner}`;
    else if (result?.status === "lesion") status = "Baja por lesión";
    else if (result?.status === "ineligible") status = "Sin ranking suficiente";
    else if (result?.status === "passed") status = result.reason || "No disputado";
    else if (event.month < player.turn - 1) status = "Fecha pasada";
    else if (isCurrent) status = "Este mes";
    info.textContent = `${event.tier} (${event.surface}) · ${status}`;
    button.append(name, info);
    button.addEventListener("click", () => renderTournamentDetails(event.id));
    container.appendChild(button);
  });
  renderTournamentDetails(selectedTournamentId, false);
}

function renderTournamentDetails(eventId, updateSelection = true) {
  const event = findEventById(eventId) || TOURNAMENTS.find(item => item.id === eventId);
  if (!event) return;
  if (updateSelection) selectedTournamentId = event.id;
  document.querySelectorAll(".calendar-event").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.eventId === event.id));
  });
  const detail = document.getElementById("tournament-detail");
  detail.replaceChildren();
  const add = (tag, text, className = "") => {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) element.className = className;
    detail.appendChild(element);
    return element;
  };
  const entryRound = tournamentEntryRound(event);
  const drawSize = event.mastersCup ? 8 : Math.pow(2, 3 - entryRound);
  const entryText = entryRound === 1 ? "semifinal de Copa Davis"
    : entryRound === 0 ? "cuartos de final"
    : entryRound === -1 ? "octavos de final" : "dieciseisavos de final";
  add("h3", `${tierIcon(event)} ${event.name}`);
  add("strong", `${event.tier}${event.country ? ` · ${event.country}` : ""}`);
  add("p", `${MONTHS[event.month]} · ${event.surface} · Cuadro de ${drawSize} · Nivel medio OVR ${event.field}`, "tournament-meta");
  add("p", `Ronda de entrada estimada: ${entryText}.`, "tournament-meta");
  add("p", `Puntos: ${event.awards[0]} / ${event.awards[1]} / ${event.awards[2]} / ${event.awards[3]} · Premios: $${event.prizes[0]} / $${event.prizes[1]} / $${event.prizes[2]}.`);
  add("p", `Requisito: puesto ~#${entryPositionFor(event)} y ${event.minPoints} pts (tienes #${liveRankingPosition()} y ${player.rankingPoints} pts). Coste: $${event.cost}.`);

  const result = tournamentResults[event.id];
  if (result) {
    add("p", {
      completed: `Campeón: ${result.winner}. Sumaste ${result.points} pts y $${result.prize}.`,
      "in-progress": "Estás compitiendo en este torneo.",
      simulado: `Campeón: ${result.winner}. No jugaste esta edición.`,
      lesion: "Lesión: no pudiste participar.",
      ineligible: "No cumplías requisitos de entrada.",
      passed: result.reason || "No participaste este mes."
    }[result.status] || "");
  }

  const isCurrent = event.month === player.turn - 1;
  const eligibility = tournamentEligibility(event);
  const isActiveEvent = Boolean(activeTournament && activeTournament.event.id === event.id && tournamentInProgress());
  const canEnterNow = isCurrent && player.phase === "tournament" && !result && !seasonSummaryPending &&
    !tournamentInProgress() && !hasPlayedTournamentThisTurn();
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn";
  if (isActiveEvent) {
    button.textContent = activeMatch ? "Volver al partido" : "Jugar siguiente ronda";
    button.addEventListener("click", () => activeMatch ? showCareerTab("career") : startTournamentMatch());
  } else {
    button.textContent = result?.status === "in-progress" ? "Torneo en curso"
      : result ? "Torneo cerrado"
      : canEnterNow ? "Inscribirme en este torneo"
      : isCurrent ? "Completa primero el evento del mes"
      : event.month < player.turn - 1 ? "Fecha pasada" : `Disponible en ${MONTHS[event.month]}`;
    button.disabled = !canEnterNow || !eligibility.ok;
    button.title = canEnterNow && !eligibility.ok ? eligibility.reason : "";
    button.addEventListener("click", () => enterTournament(event.id));
  }
  detail.appendChild(button);
  renderTournamentBracket(event.id);
}

function renderTournamentBracket(eventId) {
  const section = document.getElementById("tournament-bracket");
  let bracketData = null;
  let roundNames = ROUND_NAMES;
  let champion = "";
  let live = false;
  let title = "Cuadro del torneo";

  if (activeTournament && activeTournament.event.id === eventId) {
    bracketData = activeTournament.rounds;
    roundNames = activeTournament.roundNames;
    champion = activeTournament.champion;
    live = true;
    title = `Cuadro · ${activeTournament.event.name}`;
  } else {
    const event = findEventById(eventId) || TOURNAMENTS.find(item => item.id === eventId);
    const result = tournamentResults[eventId];
    if (result?.bracket) {
      bracketData = result.bracket;
      roundNames = result.roundNames || ROUND_NAMES;
      champion = result.winner;
      title = `Cuadro · ${result.name || (event ? event.name : eventId)}`;
    } else if (event && event.month < player.turn - 1) {
      const simulated = ensureSimulatedResult(event);
      if (simulated?.bracket) {
        bracketData = simulated.bracket;
        roundNames = simulated.roundNames || ROUND_NAMES;
        champion = simulated.winner;
        title = `Cuadro · ${event.name}`;
      }
    }
  }

  if (!bracketData) {
    section.hidden = true;
    return;
  }
  section.hidden = false;
  document.getElementById("bracket-title").textContent = title;
  const container = document.getElementById("bracket-rounds");
  container.replaceChildren();
  bracketData.forEach((matches, roundIndex) => {
    const round = document.createElement("div");
    round.className = "bracket-round";
    const heading = document.createElement("h4");
    heading.textContent = roundNames[roundIndex] || `Ronda ${roundIndex + 1}`;
    round.appendChild(heading);
    matches.forEach((match, matchIndex) => {
      const card = document.createElement("div");
      card.className = "bracket-match";
      [match.a, match.b].forEach(participant => {
        const line = document.createElement("span");
        const rivalryTag = !participant.you && isClassicRivalry(participant.name) ? " 🔥" : "";
        line.textContent = `${participant.name}${rivalryTag} (OVR ${participant.ovr})${participant.you ? " · tú" : ""}`;
        if (participant.you) line.classList.add("you-player");
        if (match.winner && match.winner.name === participant.name) line.className = "winner";
        card.appendChild(line);
      });
      const score = document.createElement("span");
      const isLive = live && activeTournament.roundIndex === roundIndex && activeTournament.matchIndex === matchIndex;
      score.textContent = match.score || (isLive ? "En juego" : "Pendiente");
      card.appendChild(score);
      round.appendChild(card);
    });
    container.appendChild(round);
  });
  const status = document.getElementById("bracket-status");
  if (champion) {
    status.textContent = `Campeón: ${champion}.`;
  } else if (live && bracketData[activeTournament.roundIndex]) {
    const match = bracketData[activeTournament.roundIndex][activeTournament.matchIndex];
    status.textContent = `Próximo rival: ${match.b.name} (${match.b.country || "Internacional"}).`;
  } else {
    status.textContent = "Cuadro pendiente de disputar.";
  }
}
