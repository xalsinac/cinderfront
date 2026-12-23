import './style.css';
import {
  AI_PERSONALITIES,
  AI_PERSONALITY_ORDER,
  MAX_WIND,
} from './ai';
import { sound } from './audio';
import { drawCockpitDial } from './cockpitDial';
import { GameEngine } from './game';
import { autoBuyForAI, purchaseShopItem, SHOP_ITEMS } from './shop';
import { loadSettings, saveSettings } from './storage';
import {
  renderTankPreview,
  TANK_MODEL_ORDER,
  TANK_MODELS,
} from './tankSprites';
import type {
  AIPersonality,
  BorderMode,
  GameMode,
  PlayerSetup,
  Tank,
  TankModelId,
  TerrainProfile,
  WorldTheme,
} from './types';
import { WEAPON_ORDER, WEAPONS } from './weapons';

const TANK_COLORS = [
  '#f97316', // Orange
  '#38bdf8', // Sky
  '#4ade80', // Green
  '#f43f5e', // Rose
  '#a78bfa', // Violet
  '#facc15', // Yellow
  '#2dd4bf', // Teal
  '#fb7185', // Pink
];

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hudTop = document.getElementById('hud-top-stack')!;
const squadStrip = document.getElementById('squad-strip')!;
const hudBottom = document.getElementById('hud-bottom')!;
const homeScreen = document.getElementById('home-screen')!;
const homeTankShowcase = document.getElementById('home-tank-showcase')!;
const setupModal = document.getElementById('setup-modal')!;
const victoryModal = document.getElementById('victory-modal')!;
const shopModal = document.getElementById('shop-modal')!;

const btnHomePlay = document.getElementById('btn-home-play')!;
const btnHomeQuick = document.getElementById('btn-home-quick')!;
const btnHomeTester = document.getElementById('btn-home-tester')!;
const btnSetupBack = document.getElementById('btn-setup-back')!;

const turnColorDot = document.getElementById('turn-color-dot')!;
const turnPlayerName = document.getElementById('turn-player-name')!;
const turnAiTag = document.getElementById('turn-ai-tag')!;
const roundInfo = document.getElementById('round-info')!;
const testerBadge = document.getElementById('tester-badge')!;
const creditsInfo = document.getElementById('credits-info')!;
const fuelInfo = document.getElementById('fuel-info')!;
const windBarLeft = document.getElementById('wind-bar-left')!;
const windBarRight = document.getElementById('wind-bar-right')!;
const windValue = document.getElementById('wind-value')!;

const btnOpenShop = document.getElementById('btn-open-shop')!;
const btnCamMode = document.getElementById('btn-cam-mode')!;
const btnMute = document.getElementById('btn-mute')!;
const btnMenu = document.getElementById('btn-menu')!;

const hudDialCanvas = document.getElementById(
  'hud-dial-canvas'
) as HTMLCanvasElement;
const btnMoveLeft = document.getElementById(
  'btn-move-left'
) as HTMLButtonElement;
const btnMoveRight = document.getElementById(
  'btn-move-right'
) as HTMLButtonElement;
const btnJumpJet = document.getElementById(
  'btn-jump-jet'
) as HTMLButtonElement;
const jumpCountEl = document.getElementById('jump-count')!;
const cockpitFuelVal = document.getElementById('cockpit-fuel-val')!;
const fuelLedBar = document.getElementById('fuel-led-bar')!;
const powerLedBar = document.getElementById('power-led-bar')!;
const btnAngleDec = document.getElementById(
  'btn-angle-dec'
) as HTMLButtonElement;
const btnAngleInc = document.getElementById(
  'btn-angle-inc'
) as HTMLButtonElement;
const btnPowerDec = document.getElementById(
  'btn-power-dec'
) as HTMLButtonElement;
const btnPowerInc = document.getElementById(
  'btn-power-inc'
) as HTMLButtonElement;
const activeWeaponName = document.getElementById('active-weapon-name')!;
const activeWeaponDesc = document.getElementById('active-weapon-desc')!;
const launchLed = document.getElementById('launch-led')!;
const launchStatusText = document.getElementById('launch-status-text')!;

const inputAngle = document.getElementById('input-angle') as HTMLInputElement;
const inputPower = document.getElementById('input-power') as HTMLInputElement;
const valAngle = document.getElementById('val-angle')!;
const valPower = document.getElementById('val-power')!;
const weaponsBar = document.getElementById('weapons-bar')!;
const btnFire = document.getElementById('btn-fire') as HTMLButtonElement;

const themePills = document.getElementById('theme-pills')!;
const selectProfile = document.getElementById(
  'select-profile'
) as HTMLSelectElement;
const selectPlayers = document.getElementById(
  'select-players'
) as HTMLSelectElement;
const selectBorders = document.getElementById(
  'select-borders'
) as HTMLSelectElement;
const selectMode = document.getElementById('select-mode') as HTMLSelectElement;
const selectRounds = document.getElementById(
  'select-rounds'
) as HTMLSelectElement;
const playersList = document.getElementById('players-list')!;
const btnStartGame = document.getElementById('btn-start-game')!;

const victoryNameplate = document.getElementById('victory-nameplate')!;
const tournamentBanner = document.getElementById('tournament-banner')!;
const victoryTitle = document.getElementById('victory-title')!;
const victorySubtitle = document.getElementById('victory-subtitle')!;
const scoreboardBody = document.getElementById('scoreboard-body')!;
const btnNextRound = document.getElementById('btn-next-round')!;
const btnBackSetup = document.getElementById('btn-back-setup')!;

let tournamentOverFlag = false;

const shopTankPreview = document.getElementById(
  'shop-tank-preview'
) as HTMLCanvasElement;
const shopTankStats = document.getElementById('shop-tank-stats')!;
const shopPlayerName = document.getElementById('shop-player-name')!;
const shopCredits = document.getElementById('shop-credits')!;
const shopItemsEl = document.getElementById('shop-items')!;
const btnShopDone = document.getElementById('btn-shop-done')!;
const shopTabs = document.querySelectorAll<HTMLButtonElement>('.shop-tab');

let selectedTheme: WorldTheme = 'highlands';
let shopCategory: 'all' | 'weapon' | 'defense' = 'all';
let shopQueue: Tank[] = [];
let shopIdx = 0;
let shopOpenedMidRound = false;

let playersSetup: PlayerSetup[] = [];

function ensureDistinctEnemyModels(): void {
  const humanModels = new Set<TankModelId>(
    playersSetup.filter((p) => !p.isAI).map((p) => p.model)
  );
  const enemyPool = TANK_MODEL_ORDER.filter((m) => !humanModels.has(m));
  const fallbackPool = enemyPool.length > 0 ? enemyPool : TANK_MODEL_ORDER;

  let enemyCounter = 0;
  for (const p of playersSetup) {
    if (p.isAI) {
      if (humanModels.has(p.model)) {
        p.model = fallbackPool[enemyCounter % fallbackPool.length];
      }
      enemyCounter++;
    }
  }
}

function persistCurrentSettings(): void {
  saveSettings({
    theme: selectedTheme,
    profile: selectProfile.value as TerrainProfile,
    borders: selectBorders.value as BorderMode,
    mode: selectMode.value as GameMode,
    maxRounds: Number(selectRounds.value),
    muted: sound.muted,
    playerCount: Number(selectPlayers.value),
    playersSetup,
  });
}

function buildPlayersSetup(count: number): void {
  const next: PlayerSetup[] = [];
  for (let i = 0; i < count; i++) {
    const existing = playersSetup[i];
    next.push(
      existing ?? {
        name: i === 0 ? 'Jugador 1' : `Bot ${i}`,
        isAI: i > 0,
        aiPersonality: AI_PERSONALITY_ORDER[i % AI_PERSONALITY_ORDER.length],
        color: TANK_COLORS[i % TANK_COLORS.length],
        model: TANK_MODEL_ORDER[i % TANK_MODEL_ORDER.length],
      }
    );
  }
  playersSetup = next;
  ensureDistinctEnemyModels();
  renderPlayersList();
}

function renderPlayersList(): void {
  playersList.innerHTML = '';
  playersSetup.forEach((p, idx) => {
    const row = document.createElement('div');
    row.className = 'player-item';

    const preview = document.createElement('canvas');
    preview.className = 'player-tank-preview';
    preview.width = 52;
    preview.height = 36;
    renderTankPreview(preview, p.model, p.color);

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.value = p.name;
    nameInput.maxLength = 18;
    nameInput.addEventListener('input', () => {
      p.name = nameInput.value.trim() || `Tanque ${idx + 1}`;
      persistCurrentSettings();
    });

    const modelBtn = document.createElement('button');
    modelBtn.type = 'button';
    modelBtn.className = 'model-btn';
    modelBtn.textContent = TANK_MODELS[p.model].name;
    modelBtn.title = 'Cambiar diseño del tanque';
    modelBtn.addEventListener('click', () => {
      sound.playClick();
      const curIdx = TANK_MODEL_ORDER.indexOf(p.model);
      if (p.isAI) {
        const humanModels = new Set<TankModelId>(
          playersSetup.filter((pl) => !pl.isAI).map((pl) => pl.model)
        );
        const allowed = TANK_MODEL_ORDER.filter((m) => !humanModels.has(m));
        const pool = allowed.length > 0 ? allowed : TANK_MODEL_ORDER;
        const nextIdx = (pool.indexOf(p.model) + 1) % pool.length;
        p.model = pool[nextIdx];
      } else {
        p.model = TANK_MODEL_ORDER[(curIdx + 1) % TANK_MODEL_ORDER.length];
        ensureDistinctEnemyModels();
      }
      renderPlayersList();
      persistCurrentSettings();
    });

    const aiBtn = document.createElement('button');
    aiBtn.type = 'button';
    aiBtn.className = `ai-toggle ${p.isAI ? 'is-ai' : ''}`;
    aiBtn.textContent = p.isAI ? 'IA' : 'Humano';
    aiBtn.addEventListener('click', () => {
      sound.playClick();
      p.isAI = !p.isAI;
      if (p.isAI && p.name.startsWith('Jugador')) {
        p.name = `Bot ${idx + 1}`;
      } else if (!p.isAI && p.name.startsWith('Bot')) {
        p.name = `Jugador ${idx + 1}`;
      }
      if (p.isAI && !p.aiPersonality) {
        p.aiPersonality = 'gunner';
      }
      ensureDistinctEnemyModels();
      renderPlayersList();
      persistCurrentSettings();
    });

    row.append(preview, nameInput, modelBtn, aiBtn);

    if (p.isAI) {
      const pers: AIPersonality = p.aiPersonality ?? 'gunner';
      const pBtn = document.createElement('button');
      pBtn.type = 'button';
      pBtn.className = `personality-btn ${pers === 'chaotic' ? 'is-chaotic' : pers === 'sniper' ? 'is-sniper' : ''}`;
      pBtn.textContent = AI_PERSONALITIES[pers].label;
      pBtn.title = 'Personalidad de la IA';
      pBtn.addEventListener('click', () => {
        sound.playClick();
        const cur = AI_PERSONALITY_ORDER.indexOf(pers);
        p.aiPersonality =
          AI_PERSONALITY_ORDER[(cur + 1) % AI_PERSONALITY_ORDER.length];
        renderPlayersList();
        persistCurrentSettings();
      });
      row.appendChild(pBtn);
    }

    playersList.appendChild(row);
  });
}

function renderScoreboard(): void {
  const sorted = [...game.tanks].sort((a, b) => {
    if (b.roundsWon !== a.roundsWon) return b.roundsWon - a.roundsWon;
    if (b.score !== a.score) return b.score - a.score;
    return b.damageDealt - a.damageDealt;
  });

  scoreboardBody.innerHTML = '';
  sorted.forEach((t, idx) => {
    const tr = document.createElement('tr');
    if (idx === 0) tr.className = 'is-leader';
    const acc =
      t.shotsFired > 0 ? Math.round((t.shotsHit / t.shotsFired) * 100) : 0;

    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td><div class="sb-tank-cell"><span class="sb-dot" style="background:${t.color}"></span>${t.name}</div></td>
      <td>${t.roundsWon}</td>
      <td>${t.score}</td>
      <td>${t.damageDealt}</td>
      <td>${acc}%</td>
      <td>$${t.credits}</td>
    `;
    scoreboardBody.appendChild(tr);
  });
}

const game = new GameEngine(canvas, {
  onStateChange: syncHUD,
  onRoundOver: (winner: Tank | null, isTournamentOver: boolean) => {
    tournamentOverFlag = isTournamentOver;
    renderScoreboard();

    if (isTournamentOver) {
      const champion = [...game.tanks].sort((a, b) => {
        if (b.roundsWon !== a.roundsWon) return b.roundsWon - a.roundsWon;
        if (b.score !== a.score) return b.score - a.score;
        return b.damageDealt - a.damageDealt;
      })[0];
      victoryNameplate.textContent = 'TORNEO FINALIZADO';
      tournamentBanner.classList.remove('hidden');
      victoryTitle.textContent = champion
        ? `¡${champion.name} conquista el torneo!`
        : '¡Torneo empatado!';
      victorySubtitle.textContent = `${game.maxRounds} rondas completadas · Clasificación final`;
      btnNextRound.textContent = 'NUEVO TORNEO';
    } else {
      victoryNameplate.textContent = 'FIN DE RONDA';
      tournamentBanner.classList.add('hidden');
      if (winner) {
        victoryTitle.textContent = `¡${winner.name} gana!`;
        victorySubtitle.textContent =
          game.maxRounds > 0
            ? `Ronda ${game.round}/${game.maxRounds} completada`
            : `Ronda ${game.round} completada`;
      } else {
        victoryTitle.textContent = '¡Empate!';
        victorySubtitle.textContent = `Todos los tanques fueron destruidos en la ronda ${game.round}.`;
      }
      btnNextRound.textContent = 'IR A LA TIENDA';
    }
    victoryModal.classList.remove('hidden');
  },
});

function renderLedStrip(
  container: HTMLElement,
  total: number,
  filled: number,
  mode: 'fuel' | 'power'
): void {
  container.innerHTML = '';
  for (let i = 0; i < total; i++) {
    const seg = document.createElement('span');
    seg.className = 'led-seg';
    if (i < filled) {
      if (mode === 'power') {
        seg.classList.add(i < 5 ? 'on-green' : i < 8 ? 'on-amber' : 'on-red');
      } else {
        seg.classList.add(filled <= 2 ? 'on-red' : 'on-green');
      }
    }
    container.appendChild(seg);
  }
}

function syncHUD(): void {
  const active = game.getActiveTank();
  if (!active) return;

  turnColorDot.style.backgroundColor = active.color;
  turnColorDot.style.color = active.color;
  turnPlayerName.textContent = active.name;
  turnAiTag.classList.toggle('hidden', !active.isAI);
  roundInfo.textContent =
    game.maxRounds > 0
      ? `Ronda ${game.round}/${game.maxRounds}`
      : `Ronda ${game.round}`;
  const isTester = game.gameMode === 'tester';
  testerBadge.classList.toggle('hidden', !isTester);
  btnOpenShop.classList.toggle('hidden', !isTester);
  creditsInfo.textContent = `$${active.credits}`;
  fuelInfo.textContent = `Comb: ${active.fuel}`;
  cockpitFuelVal.textContent = String(active.fuel);
  btnCamMode.textContent =
    game.camera.mode === 'overview' ? 'Vista: Mapa' : 'Vista: Auto';

  // Wind bar
  const pct = Math.min(50, (Math.abs(game.wind) / MAX_WIND) * 50);
  if (game.wind < 0) {
    windBarLeft.style.width = `${pct}%`;
    windBarRight.style.width = '0%';
    windValue.textContent = `← ${Math.abs(game.wind)}`;
  } else if (game.wind > 0) {
    windBarLeft.style.width = '0%';
    windBarRight.style.width = `${pct}%`;
    windValue.textContent = `${game.wind} →`;
  } else {
    windBarLeft.style.width = '0%';
    windBarRight.style.width = '0%';
    windValue.textContent = '0';
  }

  // Controls & Digital CRT Readouts
  inputAngle.value = String(active.angle);
  inputPower.value = String(active.power);
  valAngle.textContent = `${String(active.angle).padStart(3, '0')}°`;
  valPower.textContent = `${String(active.power).padStart(3, '0')}%`;

  const canControl = !active.isAI && game.phase === 'aiming' && !active.jumping;
  inputAngle.disabled = !canControl;
  inputPower.disabled = !canControl;
  btnFire.disabled = !canControl;
  btnAngleDec.disabled = !canControl;
  btnAngleInc.disabled = !canControl;
  btnPowerDec.disabled = !canControl;
  btnPowerInc.disabled = !canControl;
  btnMoveLeft.disabled = !canControl || active.fuel <= 0;
  btnMoveRight.disabled = !canControl || active.fuel <= 0;
  btnJumpJet.disabled = !canControl || active.jumpJets <= 0;
  jumpCountEl.textContent = `×${active.jumpJets}`;

  // Launch status LED
  launchLed.className = `status-led ${canControl ? 'ready' : 'busy'}`;
  launchStatusText.textContent = active.jumping
    ? 'SALTO'
    : canControl
      ? 'LISTO'
      : active.isAI
        ? 'IA'
        : 'FUEGO';

  // Ultra-slim Squad HP Strip directly beneath top HUD
  squadStrip.innerHTML = '';
  for (const t of game.tanks) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `squad-chip ${t.id === active.id ? 'is-active' : ''} ${!t.alive ? 'is-dead' : ''}`;
    chip.title = t.alive ? `Enfocar a ${t.name}` : `${t.name} eliminado`;

    const hpPct = Math.max(0, Math.min(100, Math.round((t.hp / t.maxHp) * 100)));
    const hpColor =
      hpPct > 50 ? '#4ade80' : hpPct > 25 ? '#facc15' : '#ef4444';
    const shieldPct =
      t.shield > 0 ? Math.min(100, Math.round((t.shield / t.maxShield) * 100)) : 0;

    chip.innerHTML = `
      ${t.id === active.id && t.alive ? '<span class="sq-arrow">▶</span>' : ''}
      <span class="sq-swatch" style="background:${t.color}"></span>
      <span class="sq-name">${t.name}</span>
      <span class="sq-bar">
        <span class="sq-hp-fill" style="display:block;width:${hpPct}%;background:${hpColor}"></span>
        ${shieldPct > 0 ? `<span class="sq-shield-fill" style="width:${shieldPct}%"></span>` : ''}
      </span>
      <span class="sq-hp-num">${t.alive ? t.hp : '☠'}</span>
    `;
    if (t.alive) {
      chip.addEventListener('click', () => {
        sound.playClick();
        game.focusTankById(t.id);
      });
    }
    squadStrip.appendChild(chip);
  }

  // Live analog turret inclinometer dial + LED strips
  drawCockpitDial(
    hudDialCanvas,
    active.angle,
    active.power,
    game.wind,
    canControl
  );
  const fuelRatio = Math.min(1, active.fuel / 40);
  renderLedStrip(fuelLedBar, 8, Math.ceil(fuelRatio * 8), 'fuel');
  renderLedStrip(powerLedBar, 10, Math.round((active.power / 100) * 10), 'power');

  // Active weapon readout
  const curWeapon = WEAPONS[active.selectedWeapon];
  activeWeaponName.textContent = curWeapon.name.toUpperCase();
  activeWeaponDesc.textContent = curWeapon.description;

  // Weapons Rack with mini Nano Banana thumbnails
  weaponsBar.innerHTML = '';
  WEAPON_ORDER.forEach((wId, idx) => {
    const def = WEAPONS[wId];
    const ammo = active.ammo[wId];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `weapon-btn ${active.selectedWeapon === wId ? 'active' : ''}`;
    btn.disabled = !canControl || ammo === 0;
    const keyLabel =
      idx === 9 ? '0' : idx === 10 ? '-' : idx === 11 ? '=' : String(idx + 1);
    btn.title = `${def.name}: ${def.description} (Tecla ${keyLabel})`;

    if (wId === 'standard') {
      const stdThumb = document.createElement('span');
      stdThumb.className = 'weapon-thumb-std';
      stdThumb.textContent = '●';
      btn.appendChild(stdThumb);
    } else {
      const thumb = document.createElement('img');
      thumb.className = 'weapon-thumb';
      thumb.src = `./icons/buy_${wId}.jpg`;
      thumb.alt = def.shortName;
      btn.appendChild(thumb);
    }

    const labelWrap = document.createElement('div');
    labelWrap.className = 'weapon-label-wrap';

    const label = document.createElement('span');
    label.className = 'weapon-name-txt';
    label.textContent = def.shortName;

    const ammoSpan = document.createElement('span');
    ammoSpan.className = 'weapon-ammo';
    ammoSpan.textContent = ammo < 0 ? '∞' : `×${ammo}`;

    labelWrap.append(label, ammoSpan);
    btn.appendChild(labelWrap);
    btn.addEventListener('click', () => {
      sound.playClick();
      game.selectWeapon(wId);
    });
    weaponsBar.appendChild(btn);
  });
}

// Home Screen Showcase & Navigation
function renderHomeShowcase(): void {
  homeTankShowcase.innerHTML = '';
  TANK_MODEL_ORDER.forEach((modelId, idx) => {
    const slot = document.createElement('div');
    slot.className = 'showcase-slot';

    const c = document.createElement('canvas');
    c.width = 68;
    c.height = 46;
    renderTankPreview(c, modelId, TANK_COLORS[idx % TANK_COLORS.length]);

    const label = document.createElement('span');
    label.textContent = TANK_MODELS[modelId].name;

    slot.append(c, label);
    homeTankShowcase.appendChild(slot);
  });
}

function launchMatch(
  setup: PlayerSetup[],
  theme: WorldTheme,
  border: BorderMode,
  mode: GameMode,
  profile: TerrainProfile,
  maxRounds = Number(selectRounds.value)
): void {
  homeScreen.classList.add('hidden');
  setupModal.classList.add('hidden');
  victoryModal.classList.add('hidden');
  shopModal.classList.add('hidden');
  hudTop.classList.remove('hidden');
  hudBottom.classList.remove('hidden');
  persistCurrentSettings();
  game.startMatch(setup, theme, border, mode, profile, maxRounds);
  game.startLoop();
}

btnHomePlay.addEventListener('click', () => {
  sound.playClick();
  homeScreen.classList.add('hidden');
  setupModal.classList.remove('hidden');
});

btnSetupBack.addEventListener('click', () => {
  sound.playClick();
  setupModal.classList.add('hidden');
  homeScreen.classList.remove('hidden');
});

btnHomeQuick.addEventListener('click', () => {
  sound.playClick();
  buildPlayersSetup(2);
  launchMatch(playersSetup, selectedTheme, 'open', 'normal', 'random', 5);
});

btnHomeTester.addEventListener('click', () => {
  sound.playClick();
  buildPlayersSetup(2);
  launchMatch(playersSetup, selectedTheme, 'open', 'tester', 'alpine', 0);
});

// Biome choice pills
themePills.querySelectorAll<HTMLButtonElement>('.choice-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.playClick();
    themePills
      .querySelectorAll('.choice-pill')
      .forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedTheme = btn.dataset.theme as WorldTheme;
    persistCurrentSettings();
    // Live preview biome in background
    game.terrain.generate(selectedTheme, 800, 450, 'alpine');
  });
});

// Event Listeners
selectPlayers.addEventListener('change', () => {
  buildPlayersSetup(Number(selectPlayers.value));
  persistCurrentSettings();
});
selectProfile.addEventListener('change', persistCurrentSettings);
selectBorders.addEventListener('change', persistCurrentSettings);
selectMode.addEventListener('change', persistCurrentSettings);
selectRounds.addEventListener('change', persistCurrentSettings);

btnStartGame.addEventListener('click', () => {
  sound.playClick();
  launchMatch(
    playersSetup,
    selectedTheme,
    selectBorders.value as BorderMode,
    selectMode.value as GameMode,
    selectProfile.value as TerrainProfile,
    Number(selectRounds.value)
  );
});

shopTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    sound.playClick();
    shopTabs.forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    shopCategory = (tab.dataset.cat as 'all' | 'weapon' | 'defense') ?? 'all';
    renderShopForCurrent();
  });
});

function openShopPhase(midRoundPreview = false): void {
  shopOpenedMidRound = midRoundPreview;
  if (!midRoundPreview) {
    for (const t of game.tanks) {
      if (t.isAI) autoBuyForAI(t);
    }
  }
  shopQueue = game.tanks.filter((t) => !t.isAI);
  shopIdx = 0;

  if (shopQueue.length === 0) {
    if (!midRoundPreview) {
      game.round += 1;
      game.startRound(false);
    }
    return;
  }
  shopCategory = 'all';
  shopTabs.forEach((t) =>
    t.classList.toggle('active', t.dataset.cat === 'all')
  );
  btnShopDone.textContent = midRoundPreview
    ? 'VOLVER A LA BATALLA'
    : 'LISTO · SIGUIENTE RONDA';
  renderShopForCurrent();
  shopModal.classList.remove('hidden');
}

btnOpenShop.addEventListener('click', () => {
  openShopPhase(true);
});

function renderShopForCurrent(): void {
  const tank = shopQueue[shopIdx];
  if (!tank) return;

  renderTankPreview(shopTankPreview, tank.model, tank.color);
  shopPlayerName.textContent = tank.name;
  shopPlayerName.style.color = tank.color;
  shopCredits.textContent = `$${tank.credits}`;

  shopTankStats.innerHTML = `
    <span class="shop-stat-pill">Escudo: ${tank.shield}/${tank.maxShield}</span>
    <span class="shop-stat-pill">Paracaídas: ${tank.parachutes}</span>
    <span class="shop-stat-pill">Saltos: ${tank.jumpJets}</span>
    <span class="shop-stat-pill">Comb: ${tank.fuel}</span>
  `;

  shopItemsEl.innerHTML = '';

  const filtered = SHOP_ITEMS.filter(
    (item) => shopCategory === 'all' || item.category === shopCategory
  );

  for (const item of filtered) {
    const card = document.createElement('div');
    card.className = 'shop-item';

    const iconFrame = document.createElement('div');
    iconFrame.className = 'shop-icon-frame';
    if (item.id === 'buy_jumpjet') {
      iconFrame.innerHTML = `
        <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;padding:8px;">
          <g stroke="#171412" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
            <path d="M18 40 L12 56 L24 46 Z" fill="#f97316"/>
            <path d="M46 40 L52 56 L40 46 Z" fill="#f97316"/>
            <path d="M26 42 L32 58 L38 42 Z" fill="#38bdf8"/>
            <rect x="14" y="18" width="12" height="24" rx="4" fill="#64748b"/>
            <rect x="38" y="18" width="12" height="24" rx="4" fill="#64748b"/>
            <rect x="24" y="20" width="16" height="18" rx="3" fill="#475569"/>
            <path d="M14 22 L20 12 L26 22 Z" fill="#f59e0b"/>
            <path d="M38 22 L44 12 L50 22 Z" fill="#f59e0b"/>
            <circle cx="32" cy="29" r="4" fill="#fef08a"/>
          </g>
        </svg>`;
    } else {
      const img = document.createElement('img');
      img.src = `./icons/${item.id}.jpg`;
      img.alt = item.name;
      img.loading = 'lazy';
      iconFrame.appendChild(img);
    }

    const title = document.createElement('div');
    title.className = 'shop-item-title';
    title.textContent = item.name;

    const statLine = document.createElement('div');
    statLine.className = 'shop-item-stat-line';
    if (item.weaponId) {
      const def = WEAPONS[item.weaponId];
      statLine.textContent =
        def.damage > 0
          ? `DAÑO +${def.damage} · RADIO ${def.blastRadius}`
          : `TERRENO +${def.dirtRadius ?? 26}px`;
    } else if (item.id === 'buy_shield') {
      statLine.textContent = `ESCUDO +${item.amount}`;
    } else if (item.id === 'buy_parachute') {
      statLine.textContent = `CAÍDA SEGURA ×${item.amount}`;
    } else if (item.id === 'buy_jumpjet') {
      statLine.textContent = `PROPULSOR ×${item.amount}`;
    } else {
      statLine.textContent = `MOVILIDAD +${item.amount}`;
    }

    const desc = document.createElement('div');
    desc.className = 'shop-item-desc';
    desc.textContent = item.description;

    const footer = document.createElement('div');
    footer.className = 'shop-item-footer';

    const owned = document.createElement('span');
    owned.className = 'shop-item-owned';
    if (item.weaponId) {
      owned.textContent = `×${tank.ammo[item.weaponId]}`;
    } else if (item.id === 'buy_shield') {
      owned.textContent = `${tank.shield}/${tank.maxShield}`;
    } else if (item.id === 'buy_parachute') {
      owned.textContent = `×${tank.parachutes}`;
    } else if (item.id === 'buy_jumpjet') {
      owned.textContent = `×${tank.jumpJets}`;
    } else {
      owned.textContent = `${tank.fuel}`;
    }

    const buyBtn = document.createElement('button');
    buyBtn.type = 'button';
    buyBtn.className = 'shop-buy-btn';
    buyBtn.textContent = `$${item.cost}`;
    const maxedShield =
      item.id === 'buy_shield' && tank.shield >= tank.maxShield;
    buyBtn.disabled = tank.credits < item.cost || maxedShield;

    buyBtn.addEventListener('click', () => {
      if (purchaseShopItem(tank, item)) {
        sound.playClick();
        renderShopForCurrent();
        syncHUD();
      }
    });

    footer.append(owned, buyBtn);
    card.append(iconFrame, title, statLine, desc, footer);
    shopItemsEl.appendChild(card);
  }
}

btnNextRound.addEventListener('click', () => {
  sound.playClick();
  victoryModal.classList.add('hidden');
  if (tournamentOverFlag) {
    tournamentOverFlag = false;
    game.round = 1;
    game.startRound(true);
  } else {
    openShopPhase(false);
  }
});

btnShopDone.addEventListener('click', () => {
  sound.playClick();
  shopIdx += 1;
  if (shopIdx < shopQueue.length) {
    renderShopForCurrent();
  } else {
    shopModal.classList.add('hidden');
    if (!shopOpenedMidRound) {
      game.round += 1;
      game.startRound(false);
    } else {
      syncHUD();
    }
  }
});

btnBackSetup.addEventListener('click', () => {
  sound.playClick();
  sound.stopWhistle();
  sound.silenceWind();
  victoryModal.classList.add('hidden');
  hudTop.classList.add('hidden');
  hudBottom.classList.add('hidden');
  setupModal.classList.remove('hidden');
});

btnMenu.addEventListener('click', () => {
  sound.playClick();
  sound.stopWhistle();
  sound.silenceWind();
  hudTop.classList.add('hidden');
  hudBottom.classList.add('hidden');
  victoryModal.classList.add('hidden');
  shopModal.classList.add('hidden');
  setupModal.classList.add('hidden');
  homeScreen.classList.remove('hidden');
});

btnCamMode.addEventListener('click', () => {
  sound.playClick();
  toggleCameraMode();
});
btnMute.addEventListener('click', toggleMute);

function toggleCameraMode(): void {
  if (game.camera.mode === 'auto') {
    game.camera.mode = 'overview';
    game.camera.resetOverview();
    btnCamMode.textContent = 'Vista: Mapa';
  } else {
    game.camera.mode = 'auto';
    const active = game.getActiveTank();
    if (active) game.camera.focusTankTactical(active.x, active.y - 20);
    btnCamMode.textContent = 'Vista: Auto';
  }
}

function toggleMute(): void {
  sound.muted = !sound.muted;
  btnMute.textContent = sound.muted ? 'Audio: OFF' : 'Audio: ON';
  if (!sound.muted) sound.playClick();
  persistCurrentSettings();
}

inputAngle.addEventListener('input', () => {
  game.setActiveAngle(Number(inputAngle.value));
});

inputPower.addEventListener('input', () => {
  game.setActivePower(Number(inputPower.value));
});

btnAngleDec.addEventListener('click', (e) => {
  sound.playClick();
  const active = game.getActiveTank();
  if (active) game.setActiveAngle(active.angle - (e.shiftKey ? 5 : 1));
});

btnAngleInc.addEventListener('click', (e) => {
  sound.playClick();
  const active = game.getActiveTank();
  if (active) game.setActiveAngle(active.angle + (e.shiftKey ? 5 : 1));
});

btnPowerDec.addEventListener('click', (e) => {
  sound.playClick();
  const active = game.getActiveTank();
  if (active) game.setActivePower(active.power - (e.shiftKey ? 5 : 1));
});

btnPowerInc.addEventListener('click', (e) => {
  sound.playClick();
  const active = game.getActiveTank();
  if (active) game.setActivePower(active.power + (e.shiftKey ? 5 : 1));
});

btnMoveLeft.addEventListener('click', () => game.moveActiveTank(-1));
btnMoveRight.addEventListener('click', () => game.moveActiveTank(1));
btnJumpJet.addEventListener('click', () => game.jumpActiveTank());

btnFire.addEventListener('click', () => {
  game.fireActiveTank();
});

// Keyboard Controls
window.addEventListener('keydown', (e) => {
  if (
    document.activeElement?.tagName === 'INPUT' &&
    (document.activeElement as HTMLInputElement).type === 'text'
  ) {
    return;
  }

  const active = game.getActiveTank();
  const canControl = active && !active.isAI && game.phase === 'aiming';

  if (e.key === 'c' || e.key === 'C') {
    toggleCameraMode();
    return;
  }
  if (e.key === 'm' || e.key === 'M') {
    toggleMute();
    return;
  }

  if (!canControl) return;

  const step = e.shiftKey ? 5 : 1;
  switch (e.key) {
    case 'ArrowLeft':
    case 'a':
    case 'A':
      e.preventDefault();
      game.setActiveAngle(active.angle + step);
      break;
    case 'ArrowRight':
    case 'd':
    case 'D':
      e.preventDefault();
      game.setActiveAngle(active.angle - step);
      break;
    case 'ArrowUp':
    case 'w':
    case 'W':
      e.preventDefault();
      game.setActivePower(active.power + step);
      break;
    case 'ArrowDown':
    case 's':
    case 'S':
      e.preventDefault();
      game.setActivePower(active.power - step);
      break;
    case ' ':
      e.preventDefault();
      game.fireActiveTank();
      break;
    case 'q':
    case 'Q':
      e.preventDefault();
      game.moveActiveTank(-1);
      break;
    case 'e':
    case 'E':
      e.preventDefault();
      game.moveActiveTank(1);
      break;
    case 'j':
    case 'J':
      e.preventDefault();
      game.jumpActiveTank();
      break;
    case '1':
    case '2':
    case '3':
    case '4':
    case '5':
    case '6':
    case '7':
    case '8':
    case '9':
    case '0':
    case '-': {
      const idx =
        e.key === '0' ? 9 : e.key === '-' ? 10 : Number(e.key) - 1;
      const wId = WEAPON_ORDER[idx];
      if (wId) game.selectWeapon(wId);
      break;
    }
  }
});

// Camera Pan, Zoom & Optional Tank Drag-Aiming with Mouse
let isDragging = false;
let isAimDragging = false;
let lastMouseX = 0;
let lastMouseY = 0;

function updateAimFromPointer(clientX: number, clientY: number): void {
  const active = game.getActiveTank();
  if (!active || active.isAI || game.phase !== 'aiming') return;
  const rect = canvas.getBoundingClientRect();
  const px = clientX - rect.left;
  const py = clientY - rect.top;
  const tankScreen = game.camera.worldToScreen(active.x, active.y - 10);
  const dx = px - tankScreen.x;
  const dy = tankScreen.y - py; // up is positive
  const dist = Math.hypot(dx, dy);
  if (dist < 6) return;

  let angleDeg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
  if (angleDeg < 0) angleDeg = dx >= 0 ? 0 : 180;
  angleDeg = Math.max(0, Math.min(180, angleDeg));

  const powerPct = Math.max(10, Math.min(100, Math.round((dist / 160) * 100)));
  game.setActiveAngle(angleDeg);
  game.setActivePower(powerPct);
}

canvas.addEventListener('mousedown', (e) => {
  const active = game.getActiveTank();
  if (active && !active.isAI && game.phase === 'aiming' && hudBottom.classList.contains('hidden') === false) {
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const tankScreen = game.camera.worldToScreen(active.x, active.y - 10);
    if (Math.hypot(px - tankScreen.x, py - tankScreen.y) <= 38) {
      isAimDragging = true;
      canvas.style.cursor = 'crosshair';
      updateAimFromPointer(e.clientX, e.clientY);
      return;
    }
  }
  isDragging = true;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});

window.addEventListener('mousemove', (e) => {
  if (isAimDragging) {
    updateAimFromPointer(e.clientX, e.clientY);
    return;
  }
  if (!isDragging) return;
  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
  game.camera.panByScreenDelta(dx, dy);
});

window.addEventListener('mouseup', () => {
  isDragging = false;
  if (isAimDragging) {
    isAimDragging = false;
    canvas.style.cursor = 'grab';
  }
});

canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    game.camera.zoomByFactor(factor);
  },
  { passive: false }
);

window.addEventListener('resize', () => game.handleResize());

// Restore saved preferences from localStorage
const saved = loadSettings();
if (saved) {
  if (saved.theme) {
    selectedTheme = saved.theme;
    themePills.querySelectorAll<HTMLButtonElement>('.choice-pill').forEach((b) => {
      b.classList.toggle('active', b.dataset.theme === selectedTheme);
    });
  }
  if (saved.profile) selectProfile.value = saved.profile;
  if (saved.borders) selectBorders.value = saved.borders;
  if (saved.mode) selectMode.value = saved.mode;
  if (saved.maxRounds !== undefined) selectRounds.value = String(saved.maxRounds);
  if (saved.muted !== undefined) {
    sound.muted = saved.muted;
    btnMute.textContent = sound.muted ? 'Audio: OFF' : 'Audio: ON';
  }
  if (saved.playersSetup) {
    playersSetup = saved.playersSetup;
  }
  if (saved.playerCount) {
    selectPlayers.value = String(saved.playerCount);
  }
}

// Initial setup state & Home Screen backdrop
renderHomeShowcase();
buildPlayersSetup(Number(selectPlayers.value) || 2);
game.terrain.generate(selectedTheme, 800, 450, 'alpine');
game.camera.setWorldSize(800, 450);
game.camera.resetOverview(true);
game.startLoop();
