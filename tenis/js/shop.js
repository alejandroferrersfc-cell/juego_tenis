// ===== Tienda: material deportivo y contratos mensuales de equipo técnico =====
function shopItemById(id) {
  return SHOP_ITEMS.find(item => item.id === id) || null;
}

function ownsShopItem(id) {
  return player.inventory.includes(id);
}

function isStaffItem(item) {
  return Boolean(item && item.monthlyCost);
}

function bestOwnedShopItem(predicate, field) {
  return SHOP_ITEMS
    .filter(item => predicate(item) && ownsShopItem(item.id))
    .reduce((best, item) => (!best || item[field] > best[field] ? item : best), null);
}

function coachMultiplier() {
  const coach = bestOwnedShopItem(item => item.type === "coach", "value");
  return coach ? 1 + coach.value : 1;
}

function equipmentBonusForSurface(surface) {
  const shoes = bestOwnedShopItem(item => item.type === "surface" && item.surface === surface, "advantage");
  const racket = bestOwnedShopItem(item => item.type === "racket", "advantage");
  const bonus = (shoes ? shoes.advantage : 0) + (racket ? racket.advantage : 0);
  return clamp(bonus, 0, EQUIPMENT_CAP);
}

function recoveryBonus() {
  const recovery = bestOwnedShopItem(item => item.type === "recovery", "value");
  return recovery ? recovery.value : 0;
}

function mentalCoachBonus() {
  const psych = bestOwnedShopItem(item => item.type === "mentalCoach", "value");
  return psych ? psych.value : 0;
}

function monthlyStaffCost() {
  return SHOP_ITEMS
    .filter(item => isStaffItem(item) && ownsShopItem(item.id))
    .reduce((sum, item) => sum + item.monthlyCost, 0);
}

function equipmentLabel(surface) {
  const shoes = bestOwnedShopItem(item => item.type === "surface" && item.surface === surface, "advantage");
  const racket = bestOwnedShopItem(item => item.type === "racket", "advantage");
  if (!shoes && !racket) return "Sin material específico";
  return [shoes && `${shoes.brand} ${shoes.name}`, racket && racket.brand].filter(Boolean).join(" · ");
}

function buyShopItem(id) {
  const item = shopItemById(id);
  if (!item || ownsShopItem(id)) return;
  if (player.money < item.price) {
    addLog(`No tienes fondos suficientes para ${item.name} ($${item.price}).`, "negative");
    renderShop();
    return;
  }
  player.money -= item.price;
  // Si fichas un staff superior o distinto del mismo tipo, sustituye al anterior para no pagar doble sueldo
  if (isStaffItem(item)) {
    const previousSameType = SHOP_ITEMS.filter(other => other.type === item.type && ownsShopItem(other.id));
    previousSameType.forEach(prev => {
      player.inventory = player.inventory.filter(ownedId => ownedId !== prev.id);
    });
  }
  player.inventory.push(id);
  addLog(
    isStaffItem(item)
      ? `🤝 Contratas a ${item.brand} (${item.name}) por $${item.price} de fichaje + $${item.monthlyCost}/mes.`
      : `🛒 Compras ${item.brand} ${item.name} por $${item.price}.`,
    "positive"
  );
  saveGame();
  renderAll();
  showModal({
    icon: isStaffItem(item) ? "🤝" : "🛒",
    title: isStaffItem(item) ? "¡Nuevo miembro en tu equipo!" : "¡Compra realizada!",
    message: `${item.brand} · ${item.name}. ${item.effect}.`,
    stats: [
      { label: "Coste inicial", value: `$${item.price}` },
      { label: isStaffItem(item) ? "Sueldo mensual" : "Saldo restante", value: isStaffItem(item) ? `$${item.monthlyCost}/mes` : `$${player.money}` }
    ],
    actions: [{ label: "Seguir en la tienda", primary: true, onClick: () => showCareerTab("shop") }]
  });
}

function fireStaffItem(id) {
  const item = shopItemById(id);
  if (!item || !isStaffItem(item) || !ownsShopItem(id)) return;
  player.inventory = player.inventory.filter(ownedId => ownedId !== id);
  addLog(`📋 Rescindes el contrato de ${item.brand} (${item.name}). Ahorras $${item.monthlyCost}/mes.`);
  saveGame();
  renderAll();
}

function renderShop() {
  const container = document.getElementById("shop-items");
  if (!container) return;
  container.replaceChildren();

  const summary = document.getElementById("shop-summary");
  if (summary) {
    const staffCost = monthlyStaffCost();
    summary.textContent = `Entrenamiento: ×${coachMultiplier().toFixed(2)} · Recuperación: +${Math.round(recoveryBonus() * 100)}% · ` +
      `Sueldo equipo: $${staffCost}/mes · Estilo ${player.style} · Ventaja por pista: ` +
      SURFACES.map(surface => `${surface} ${Math.round(equipmentBonusForSurface(surface) * 100)}%`).join(" · ") +
      ` (tope +${Math.round(EQUIPMENT_CAP * 100)}%).`;
  }

  let lastCategory = "";
  SHOP_ITEMS.forEach(item => {
    if (item.category !== lastCategory) {
      lastCategory = item.category;
      const heading = document.createElement("h3");
      heading.className = "shop-category";
      heading.textContent = lastCategory;
      container.appendChild(heading);
    }
    const owned = ownsShopItem(item.id);
    const card = document.createElement("div");
    card.className = "shop-item";
    if (owned) card.classList.add("shop-owned");
    const info = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = `${item.brand} · ${item.name}`;
    const effect = document.createElement("span");
    effect.textContent = item.effect;
    info.append(title, effect);

    const actionsWrap = document.createElement("div");
    actionsWrap.className = "shop-actions";

    const button = document.createElement("button");
    button.type = "button";
    button.className = "shop-buy";
    button.textContent = owned ? (isStaffItem(item) ? "✔ Contratado" : "✔ En tu equipo") : `$${item.price}`;
    button.disabled = owned || player.money < item.price;
    button.title = !owned && player.money < item.price ? `Te faltan $${item.price - player.money}` : "";
    button.addEventListener("click", () => buyShopItem(item.id));
    actionsWrap.appendChild(button);

    if (owned && isStaffItem(item)) {
      const fireBtn = document.createElement("button");
      fireBtn.type = "button";
      fireBtn.className = "shop-fire";
      fireBtn.textContent = "Rescindir";
      fireBtn.addEventListener("click", () => fireStaffItem(item.id));
      actionsWrap.appendChild(fireBtn);
    }

    card.append(info, actionsWrap);
    container.appendChild(card);
  });
}
