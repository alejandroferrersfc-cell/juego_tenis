// ===== Circuito ATP vivo: ranking real de rivales, evolución anual, rivalidades y Copa Davis =====
function createTourPlayerFromTemplate(template, tierPoints, indexOffset = 0) {
  const ovr = clamp(Math.round(70 + (template.seed || 0) * 2.6 + indexOffset), 46, 97);
  return {
    id: `npc-${template.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    name: template.name,
    country: template.country || randomItem(COUNTRIES),
    style: template.style || randomItem(RIVAL_STYLES),
    brand: template.brand || randomItem(TENNIS_BRANDS),
    age: template.baseAge || randInt(19, 31),
    ovr,
    peakOvr: Math.max(ovr, randInt(72, 96)),
    points: Math.max(0, Math.round(tierPoints)),
    titles: 0,
    retired: false
  };
}

function createInitialTourRoster(excludeName = "") {
  const roster = [];
  const seen = new Set([excludeName.toLowerCase()]);

  STAR_RIVALS.forEach((rival, idx) => {
    if (seen.has(rival.name.toLowerCase())) return;
    seen.add(rival.name.toLowerCase());
    roster.push(createTourPlayerFromTemplate(rival, 8200 - idx * 620 + randInt(-180, 180), 8));
  });
  PRO_RIVALS.forEach((rival, idx) => {
    if (seen.has(rival.name.toLowerCase())) return;
    seen.add(rival.name.toLowerCase());
    roster.push(createTourPlayerFromTemplate(rival, 3300 - idx * 105 + randInt(-90, 90), 2));
  });
  CHALLENGER_RIVALS.forEach((rival, idx) => {
    if (seen.has(rival.name.toLowerCase())) return;
    seen.add(rival.name.toLowerCase());
    roster.push(createTourPlayerFromTemplate(rival, 440 - idx * 32 + randInt(-20, 20), -6));
  });
  LOCAL_RIVALS.forEach((rival, idx) => {
    if (seen.has(rival.name.toLowerCase())) return;
    seen.add(rival.name.toLowerCase());
    roster.push(createTourPlayerFromTemplate(rival, 110 - idx * 9 + randInt(-5, 5), -14));
  });
  return roster;
}

function generateProspectName(existingNames) {
  for (let i = 0; i < 40; i++) {
    const candidate = `${randomItem(FIRST_NAMES_POOL)} ${randomItem(LAST_NAMES_POOL)}`;
    if (!existingNames.has(candidate.toLowerCase())) return candidate;
  }
  return `Alex ${randomItem(LAST_NAMES_POOL)} ${randInt(10, 99)}`;
}

function createProspectPlayer(existingNames, minOvr = 54, maxOvr = 72) {
  const name = generateProspectName(existingNames);
  existingNames.add(name.toLowerCase());
  const ovr = randInt(minOvr, maxOvr);
  return {
    id: `npc-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${randInt(100, 999)}`,
    name,
    country: randomItem(COUNTRIES),
    style: randomItem(RIVAL_STYLES),
    brand: randomItem(TENNIS_BRANDS),
    age: randInt(18, 20),
    ovr,
    peakOvr: randInt(Math.max(ovr + 8, 76), 95),
    points: randInt(15, 90),
    titles: 0,
    retired: false
  };
}

function ensureTourRoster() {
  if (!Array.isArray(tourPlayers) || tourPlayers.length < 25) {
    tourPlayers = createInitialTourRoster(player.name);
  }
}

function sortedTourStandings(includePlayer = true) {
  ensureTourRoster();
  const list = tourPlayers.filter(npc => !npc.retired).map(npc => ({
    ...npc,
    you: false
  }));
  if (includePlayer && player.name) {
    list.push({
      id: "you",
      name: player.name,
      country: player.country,
      style: player.style,
      brand: typeof bestRacketBrand === "function" ? bestRacketBrand() : "Wilson",
      age: player.age,
      ovr: player.ovr,
      points: player.rankingPoints,
      titles: (player.trophies || []).length,
      you: true
    });
  }
  return list.sort((a, b) => b.points - a.points || b.ovr - a.ovr);
}

function liveRankingPosition(points = player.rankingPoints) {
  const standings = sortedTourStandings(true);
  const idx = standings.findIndex(entry => entry.you);
  if (idx !== -1) {
    const lastNpc = standings[standings.length - 1];
    // Si el jugador aún está por debajo del corte del circuito principal, extrapolamos hasta el 1200
    if (idx === standings.length - 1 && standings.length > 1) {
      const floorNpc = standings[standings.length - 2];
      if (points < floorNpc.points) {
        const ratio = clamp(points / Math.max(1, floorNpc.points), 0, 1);
        return Math.max(standings.length, Math.round(1200 - (1200 - standings.length) * ratio));
      }
    }
    return idx + 1;
  }
  return rankingPositionForPoints(points);
}

function isTopTenRival(rivalName) {
  const top10 = sortedTourStandings(false).slice(0, 10);
  return top10.some(npc => npc.name === rivalName);
}

function isClassicRivalry(rivalName) {
  const h2h = (player.headToHead || {})[rivalName];
  if (!h2h) return false;
  return (h2h.wins + h2h.losses) >= 3 || (h2h.finals || 0) >= 1;
}

function pickLiveRivalsForPool(poolName, count, baseFieldOvr, excludedCountry = "") {
  ensureTourRoster();
  const standings = sortedTourStandings(false);
  let candidates;
  if (poolName === "elite") {
    candidates = standings.slice(0, Math.min(34, standings.length));
  } else if (poolName === "pro") {
    candidates = standings.slice(4, Math.min(38, standings.length));
  } else if (poolName === "challenger") {
    candidates = standings.slice(Math.max(0, standings.length - 26));
  } else {
    candidates = standings.slice(Math.max(0, standings.length - 14));
  }
  if (excludedCountry) {
    candidates = candidates.filter(npc => npc.country !== excludedCountry);
  }
  const picked = shuffle(candidates.slice()).slice(0, count).map(npc => ({
    name: npc.name,
    ovr: clamp(Math.round((npc.ovr * 0.65) + (baseFieldOvr * 0.35) + randInt(-2, 2)), 40, 98),
    style: npc.style,
    brand: npc.brand,
    country: npc.country,
    tourPoints: npc.points
  }));
  const existing = new Set([player.name.toLowerCase(), ...picked.map(r => r.name.toLowerCase())]);
  while (picked.length < count) {
    const extra = createProspectPlayer(existing, clamp(baseFieldOvr - 4, 42, 85), clamp(baseFieldOvr + 3, 48, 88));
    picked.push({
      name: extra.name,
      ovr: clamp(baseFieldOvr + randInt(-3, 3), 40, 94),
      style: extra.style,
      brand: extra.brand,
      country: excludedCountry && extra.country === excludedCountry
        ? randomItem(COUNTRIES.filter(country => country !== excludedCountry))
        : extra.country,
      tourPoints: extra.points
    });
  }
  return picked;
}

function awardTourPointsFromBracket(event, rounds) {
  if (!event || !rounds || !rounds.length || event.olympic || event.davisCup) return;
  ensureTourRoster();
  const awards = event.awards || [0, 0, 0, 0];
  const lastIdx = rounds.length - 1;
  const finalMatch = rounds[lastIdx]?.[0];
  if (!finalMatch || !finalMatch.winner) return;

  const credit = (participant, pts, isWinner = false) => {
    if (!participant || participant.you || participant.placeholder || !pts) return;
    const npc = tourPlayers.find(item => item.name === participant.name);
    if (!npc) return;
    // Ligera caducidad proporcional antes de sumar nuevos puntos
    npc.points = Math.max(0, Math.round(npc.points * 0.965 + pts * 0.65));
    if (isWinner) npc.titles = (npc.titles || 0) + 1;
  };

  const champion = finalMatch.winner;
  const runnerUp = finalMatch.winner.name === finalMatch.a.name ? finalMatch.b : finalMatch.a;
  credit(champion, awards[0], true);
  credit(runnerUp, awards[1], false);

  const semiRound = rounds[lastIdx - 1];
  if (semiRound) {
    semiRound.forEach(m => {
      if (!m.winner) return;
      const loser = m.winner.name === m.a.name ? m.b : m.a;
      credit(loser, awards[2], false);
    });
  }
  const qfRound = rounds[lastIdx - 2];
  if (qfRound) {
    qfRound.forEach(m => {
      if (!m.winner) return;
      const loser = m.winner.name === m.a.name ? m.b : m.a;
      credit(loser, awards[3], false);
    });
  }
}

function advanceTourSeason() {
  ensureTourRoster();
  const existingNames = new Set([player.name.toLowerCase()]);
  tourPlayers.forEach(npc => existingNames.add(npc.name.toLowerCase()));

  const retiredNames = [];
  tourPlayers.forEach((npc, index) => {
    npc.age += 1;
    // Evolución natural según edad y potencial
    if (npc.age <= 24 && npc.ovr < npc.peakOvr) {
      npc.ovr = clamp(npc.ovr + randInt(1, 3), 46, 98);
    } else if (npc.age >= 32) {
      npc.ovr = clamp(npc.ovr - randInt(1, 3), 45, 97);
    }
    // Ajuste anual de puntos coherente con el nuevo OVR para mantener el Top 10 competitivo
    const targetBaseline = Math.pow(Math.max(1, npc.ovr - 42), 2.28) * 1.45;
    npc.points = Math.max(20, Math.round(npc.points * 0.55 + targetBaseline * 0.45 + randInt(-80, 120)));

    if (npc.age >= 38 || (npc.age >= 35 && Math.random() < 0.35)) {
      retiredNames.push(npc.name);
      tourPlayers[index] = createProspectPlayer(existingNames, 56, 74);
    }
  });
  if (retiredNames.length) {
    addLog(`👋 Retiros en el circuito: ${retiredNames.slice(0, 3).join(", ")}. Llegan nuevas promesas de 18-20 años.`);
  }
}
