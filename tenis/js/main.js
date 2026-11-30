// ===== Arranque: enlaza eventos de interfaz y atajos de teclado =====
document.getElementById("start-btn").addEventListener("click", startGame);
document.getElementById("continue-btn").addEventListener("click", continueGame);
document.getElementById("restart-btn").addEventListener("click", () => location.reload());
document.getElementById("retire-btn").addEventListener("click", retireCareer);
document.getElementById("season-continue-btn").addEventListener("click", continueAfterSeasonSummary);
document.getElementById("simulate-match-btn").addEventListener("click", simulateMatch);
document.getElementById("key-point-btn").addEventListener("click", simulateToKeyPoint);
document.getElementById("mute-btn").addEventListener("click", () => {
  if (typeof TennisAudio !== "undefined") {
    TennisAudio.toggleMute();
    renderStats();
  }
});

document.getElementById("player-name").addEventListener("keydown", event => {
  if (event.key === "Enter") startGame();
});

document.querySelectorAll(".career-tab").forEach(button => {
  button.addEventListener("click", () => showCareerTab(button.dataset.tab));
});

const countrySelect = document.getElementById("player-country");
COUNTRIES.forEach(country => {
  const option = document.createElement("option");
  option.value = country;
  option.textContent = country;
  countrySelect.appendChild(option);
});
countrySelect.value = "España";
if (hasSave()) document.getElementById("continue-btn").hidden = false;

// Atajos de teclado: 1-4 en partido o escenario, K para momento clave, Enter/Espacio en modales
document.addEventListener("keydown", event => {
  if (event.target && ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName)) return;
  if (modalOpen) {
    if ((event.key === "Enter" || event.key === " ") && typeof currentModalPrimaryAction === "function") {
      event.preventDefault();
      currentModalPrimaryAction();
    }
    return;
  }
  const gameActive = document.getElementById("game-screen").classList.contains("active");
  if (!gameActive) return;

  if (activeMatch) {
    if (["1", "2", "3", "4"].includes(event.key)) {
      const idx = Number(event.key) - 1;
      if (activeMatch.pendingChallenge) {
        if (idx === 0) resolveChallenge(false);
        else if (idx === 1) resolveChallenge(true);
        return;
      }
      const strat = matchStrategies[idx];
      if (strat) playMatchPoint(strat);
    } else if (event.key.toLowerCase() === "k") {
      simulateToKeyPoint();
    }
    return;
  }

  if (player.phase === "scenario" && ["1", "2", "3", "4"].includes(event.key)) {
    const idx = Number(event.key) - 1;
    const scenario = getScenario(player.currentScenarioId);
    if (scenario && scenario.choices[idx]) handleChoice(idx);
  }
});
