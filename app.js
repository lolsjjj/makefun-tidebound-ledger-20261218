// app.js — Tidebound Ledger's harbour master: screens, the 5-floor campaign, and
// lane battles where every card left unplayed raises a tide that floods a lane.
// Cards live in cards.js, foes in foes.js, chart/relics/events in campaign.js,
// synthesized sound in audio.js; this file wires them into a playable run.

import { ALL_CARDS, CARD_BY_ID, HOUSES, STARTER_DECK, cardsOfHouse, draftChoices } from './cards.js';
import { FOES, INTENT_LABEL, bossForFloor, foeArt, foesForFloor } from './foes.js';
import { EVENTS, FLOOR_NAMES, RELICS, ROOM_ICON, ROOM_LABEL, buildCampaign, campaignTotals, randomRelic, relicTotals } from './campaign.js';
import { sfx, startHarbourDrone, unlockAudio } from './audio.js';

const screenEl = document.getElementById('screen');
const toastEl = document.getElementById('toast');
const params = new URLSearchParams(location.search);
const LANE_NAMES = ['West Lane', 'Middle Lane', 'East Lane'];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let rng = mulberry32(1);
let uid = 1;
let view = 'title';            // title | vault | help | map | battle | draft | event | shop | rest | victory | defeat
let run = null;                // campaign state
let battle = null;             // current lane battle
let pending = null;            // draft / event / shop payloads
let vaultFilter = 'all';
let busy = false;
let floats = [];               // floating damage numbers to paint after render
let shakeLanes = new Set();

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const totals = () => relicTotals(run ? run.relics : []);
const score = () => (run ? run.gold + run.stats.battlesWon * 40 + run.stats.floods * 15 + run.deck.length * 5 : 0);

function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), 2400);
}

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  document.getElementById('stage').style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);

/* ---------------- shared pieces ---------------- */

function cardHtml(card, { mini = false, playable = false, index = -1, dealt = false } = {}) {
  const house = HOUSES.find((h) => h.id === card.house);
  const affordable = !battle || card.cost <= battle.energy || (totals().freeFirst && !battle.freeFirstUsed);
  const classes = ['card', mini ? 'mini' : '', playable ? 'playable' : '', dealt ? 'dealt' : '',
    playable && !affordable ? 'unaffordable' : ''].join(' ');
  const tag = playable ? 'button' : 'div';
  const attrs = playable ? `data-action="play-card" data-index="${index}" aria-label="Play ${esc(card.name)}"` : '';
  return `<${tag} class="${classes}" ${attrs} style="--house:${house.color};--deep:${house.deep};${dealt ? `animation-delay:${index * 70}ms` : ''}">
    <span class="cost">${card.cost}</span><span class="house-icon">${card.icon}</span>
    <span class="art">${card.icon}</span>
    <span class="name">${esc(card.name)}</span>
    <span class="meta">${card.rarity} · ${card.tideName.replace(' Tide', '')}</span>
    <span class="text">${esc(card.text)}</span>
    <span class="pips">${'≈'.repeat(card.pips)}</span>
    <span class="flavor">${esc(card.flavor)}</span>
    ${playable ? `<span class="key-hint">${index + 1}</span>` : ''}
  </${tag}>`;
}

function bannerHtml(tagline) {
  const chips = run ? `
    <span class="stat-chip">♥ <b>${run.hp}</b>/${run.maxHp}</span>
    <span class="stat-chip">◉ <b>${run.gold}</b> gold</span>
    <span class="stat-chip">Score <b>${score()}</b></span>
    <span class="stat-chip">Deck <b>${run.deck.length}</b></span>` : '';
  return `<header class="banner"><h1>≈ TIDEBOUND LEDGER</h1>
    <span class="tagline">${tagline}</span><span class="spacer"></span>${chips}</header>`;
}

function mapStripHtml() {
  const floor = run.campaign[run.floor - 1];
  const nodes = floor.map((room, i) => {
    const cls = room.done ? 'done' : i === run.room ? 'now' : '';
    return `${i ? '<span class="map-link"></span>' : ''}<span class="map-node ${cls}" title="${ROOM_LABEL[room.kind]}">${ROOM_ICON[room.kind]}</span>`;
  }).join('');
  const relicIcons = run.relics.map((id) => RELICS.find((r) => r.id === id).icon).join(' ');
  return `<div class="map-strip"><span class="floor-name">FLOOR ${run.floor}/5 · ${FLOOR_NAMES[run.floor - 1].toUpperCase()} · ROOM ${run.room + 1}/12</span>
    ${nodes}<span class="relics" title="Relics">${relicIcons || '— no relics yet —'}</span></div>`;
}

/* ---------------- title / vault / help ---------------- */

function renderTitle() {
  const counts = campaignTotals();
  const preview = ['ember-7-2', 'tide-5-1', 'gloom-9-2'].map((id) => CARD_BY_ID.get(id));
  const swatches = HOUSES.map((house) => [0, 1, 2].map(() =>
    `<span class="swatch" style="background:linear-gradient(160deg,${house.color},${house.deep})" title="${house.name}">${house.icon}</span>`).join('')).join('');
  screenEl.innerHTML = `
  <div class="title-layout">
    <section class="title-left">
      <div class="kicker">A card campaign in five flooded floors</div>
      <h1>TIDEBOUND<br>LEDGER</h1>
      <p class="hook">Every card you leave <b>unplayed</b> raises the tide in a lane.
        Flood a lane to drown its foe — but the backlash soaks <b>you</b>.
        Spending, holding and ebbing are all decisions.</p>
      <div class="density-row">
        <div class="density"><b>${ALL_CARDS.length}</b><span>cards</span></div>
        <div class="density"><b>${counts.relics}</b><span>relics</span></div>
        <div class="density"><b>${FOES.length}</b><span>foes</span></div>
        <div class="density"><b>${counts.floors}</b><span>floors</span></div>
        <div class="density"><b>${counts.rooms}</b><span>rooms</span></div>
        <div class="density"><b>${counts.events}</b><span>events</span></div>
      </div>
      <div class="title-menu">
        <button class="btn gold" data-action="start-run">⚓ Set Sail</button>
        <button class="btn" data-action="open-vault">▦ Card Vault (${ALL_CARDS.length})</button>
        <button class="btn ghost" data-action="open-help">? How to Play</button>
      </div>
      <p class="controls-note">Mouse or keys: <b>1–5</b> play a card · <b>← →</b> choose lane · <b>E</b> end turn.
        Foe intents are printed on their badges — read them, then flood them.</p>
    </section>
    <aside class="title-right">
      <div class="panel"><h2>✦ Draft preview — win a battle, pick 1 of 3</h2>
        <div class="draft-row">${preview.map((card) => cardHtml(card, { mini: true })).join('')}</div></div>
      <div class="panel"><h2>▦ The vault: 6 houses × 12 ranks × 3 tides = ${ALL_CARDS.length} cards</h2>
        <div class="vault-strip">${swatches}</div>
        <p style="margin-top:10px;color:#bfe3da;font-size:15.5px">Ember ▲ burns · Frost ✦ walls · Thorn ✿ mends ·
        Tide ≈ floods · Storm ϟ surges · Gloom ☾ splashes every lane. All ${ALL_CARDS.length} are in the draft pool.</p></div>
    </aside>
  </div>
  <div class="title-footer">
    <div class="step"><b>1 · Read the badges</b>Every foe telegraphs its next move with a number: ⚔ attack, ⛨ block, ✦ charge, ♺ mend.</div>
    <div class="step"><b>2 · Spend or hold</b>3 Energy, 5 cards, 3 lanes. Unplayed cards raise tides from your targeted lane rightward.</div>
    <div class="step"><b>3 · Flood the lane</b>At tide 5 the lane floods: foe takes 12, you take 4 backlash. Ebb cards buy the water back down.</div>
  </div>`;
}

function renderVault() {
  const cards = cardsOfHouse(vaultFilter);
  const filters = [{ id: 'all', name: `All ${ALL_CARDS.length}`, icon: '▦', color: '#ffd94d', deep: '#7a5c00' }, ...HOUSES]
    .map((house) => `<button class="filter-btn ${vaultFilter === house.id ? 'active' : ''}" data-action="vault-filter" data-house="${house.id}"
      style="--house:${house.color};--deep:${house.deep}">${house.icon} ${house.name}</button>`).join('');
  screenEl.innerHTML = `${bannerHtml('the complete ledger of cards')}
    <div class="vault-head"><h2>Card Vault — showing ${cards.length} of ${ALL_CARDS.length} cards</h2>${filters}
      <span style="flex:1"></span><button class="btn ghost" data-action="back-title">← Title</button></div>
    <div class="vault-grid">${cards.map((card) => cardHtml(card, { mini: true })).join('')}</div>`;
}

function renderHelp() {
  screenEl.innerHTML = `${bannerHtml('how the tide decides')}
  <div class="center-screen">
    <h2>How to Play</h2>
    <p class="sub">Sail 5 floors, 12 rooms each — 60 rooms of battles, elites, harbour events, rests,
      shops and a boss per floor. In battle you hold 5 cards and 3 Energy against foes in 3 lanes,
      each wearing its next intent as a badge.</p>
    <div class="choice-row">
      <div class="choice-card"><span class="big-icon">≈</span><b>The tide rule</b>
        When you end your turn, <b>every unplayed card</b> raises a lane's tide, starting at your
        targeted lane and cycling right. At tide 5 the lane <b>floods</b>: its foe takes 12 damage,
        you take 4 backlash, and the tide falls back to 2. The forecast bar under the table
        shows exactly where your held cards will push the water.</div>
      <div class="choice-card"><span class="big-icon">⚔</span><b>Read the badges</b>
        ⚔ attack · ⛨ block · ✦ charge (next hit grows) · ♺ mend allies. Click a lane or use ← →
        to target it; damage, raise-tide and flood cards strike the targeted lane.</div>
      <div class="choice-card"><span class="big-icon">▦</span><b>Grow the ledger</b>
        Win battles to draft 1 of 3 cards from all 216 (6 houses × 12 ranks × 3 tides), collect
        36 relics, and spend gold in shops. Beat the Leviathan on floor 5 to close the ledger.</div>
    </div>
    <button class="btn gold" data-action="back-title">← Back to Title</button>
  </div>`;
}

/* ---------------- campaign flow ---------------- */

function startRun(seed) {
  rng = mulberry32(seed);
  run = {
    hp: 72, maxHp: 72, gold: 60, deck: [...STARTER_DECK], relics: [],
    campaign: buildCampaign(rng), floor: 1, room: 0,
    stats: { battlesWon: 0, cardsPlayed: 0, floods: 0, goldEarned: 0, turns: 0 },
  };
  battle = null;
  view = 'map';
  render();
}

function currentRoom() { return run.campaign[run.floor - 1][run.room]; }

function renderMap() {
  const boards = run.campaign.map((floor, fi) => `
    <div class="map-floor"><span class="floor-tag">Floor ${fi + 1} · ${FLOOR_NAMES[fi]}</span>
    ${floor.map((room, ri) => {
      const isNext = fi + 1 === run.floor && ri === run.room;
      const cls = room.done ? 'done' : isNext ? 'next' : 'locked';
      const tag = isNext ? 'button' : 'div';
      return `<${tag} class="map-room ${cls}" ${isNext ? 'data-action="enter-room"' : ''} title="${ROOM_LABEL[room.kind]}">${ROOM_ICON[room.kind]}</${tag}>`;
    }).join('')}</div>`).join('');
  const next = currentRoom();
  screenEl.innerHTML = `${bannerHtml('chart your course through the flooded floors')}
    <div class="center-screen" style="justify-content:flex-start;padding-top:18px">
      <h2 style="font-size:36px">The Voyage Chart — 5 floors · 60 rooms</h2>
      <p class="sub">Next: <b>${ROOM_ICON[next.kind]} ${ROOM_LABEL[next.kind]}</b> on floor ${run.floor}
        (${FLOOR_NAMES[run.floor - 1]}), room ${run.room + 1} of 12. Click the golden room to sail in.
        ⚔ battle · ♛ elite · ? event · ⌂ rest · ◉ shop · ☠ boss</p>
      <div class="map-board">${boards}</div>
    </div>`;
}

function enterRoom() {
  const kind = currentRoom().kind;
  if (kind === 'battle' || kind === 'elite' || kind === 'boss') startBattle(kind);
  else if (kind === 'event') { pending = EVENTS[Math.floor(rng() * EVENTS.length)]; view = 'event'; render(); }
  else if (kind === 'shop') openShop();
  else if (kind === 'rest') { view = 'rest'; render(); }
}

function finishRoom() {
  currentRoom().done = true;
  run.room += 1;
  if (run.room >= 12) { run.room = 0; run.floor += 1; }
  battle = null; pending = null;
  if (run.floor > 5) { view = 'victory'; sfx.win(); }
  else view = 'map';
  render();
}

function grantRelic(relic) {
  if (!relic) return;
  run.relics.push(relic.id);
  if (relic.hooks.maxHp) { run.maxHp += relic.hooks.maxHp; run.hp += relic.hooks.maxHp; }
  if (relic.hooks.healNow) run.hp = Math.min(run.maxHp, run.hp + relic.hooks.healNow);
  toast(`Relic gained: ${relic.icon} ${relic.name} — ${relic.text}`);
}

function grantRandomCard() {
  const card = draftChoices(rng, run.floor)[0];
  run.deck.push(card.id);
  toast(`Card added to your deck: ${card.name}`);
}

/* ---------------- battle ---------------- */

function startBattle(kind) {
  const foes = kind === 'boss' ? [null, bossForFloor(run.floor), null]
    : foesForFloor(run.floor, rng, kind === 'elite');
  while (foes.length < 3) foes.push(null);
  foes.forEach((foe, lane) => { if (foe) foe.lane = lane; });
  const deck = run.deck.map((id) => ({ uid: uid++, id }));
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const t = totals();
  battle = {
    kind, foes, tides: [t.startTide || 0, t.startTide || 0, t.startTide || 0],
    hand: [], drawPile: deck, discard: [], energy: 0, maxEnergy: 3 + (t.energyPerTurn || 0),
    block: t.startBlock || 0, turn: 0, target: foes.findIndex(Boolean),
    log: kind === 'boss' ? 'The floor boss bars the stair. Flood its lane!' : 'Read the intent badges, then spend or hold.',
    freeFirstUsed: false, over: false,
  };
  if (t.healStart) run.hp = Math.min(run.maxHp, run.hp + t.healStart);
  view = 'battle';
  startPlayerTurn();
}

function drawCards(count) {
  for (let i = 0; i < count; i++) {
    if (!battle.drawPile.length) {
      battle.drawPile = battle.discard;
      battle.discard = [];
      for (let j = battle.drawPile.length - 1; j > 0; j--) {
        const k = Math.floor(rng() * (j + 1));
        [battle.drawPile[j], battle.drawPile[k]] = [battle.drawPile[k], battle.drawPile[j]];
      }
    }
    const card = battle.drawPile.pop();
    if (card) battle.hand.push(card);
  }
  sfx.draw();
}

function startPlayerTurn() {
  battle.turn += 1;
  run.stats.turns += 1;
  const t = totals();
  if (battle.turn > 1) battle.block = 0;
  battle.energy = battle.maxEnergy + (battle.turn === 1 ? (t.firstEnergy || 0) : 0);
  drawCards(5 + (t.drawPerTurn || 0) + (battle.turn === 1 ? (t.firstDraw || 0) : 0));
  render();
}

function aliveFoes() { return battle.foes.filter(Boolean); }

function damageFoe(lane, amount, source) {
  const foe = battle.foes[lane];
  if (!foe) return;
  const blocked = Math.min(foe.block, amount);
  foe.block -= blocked;
  const dealt = amount - blocked;
  foe.hp -= dealt;
  floats.push({ lane, text: dealt ? `−${dealt}` : 'Blocked', color: dealt ? '#ffd94d' : '#bfe3da' });
  shakeLanes.add(lane);
  if (foe.hp <= 0) {
    battle.log = `${foe.name} sinks beneath the ${source}!`;
    battle.foes[lane] = null;
    battle.tides[lane] = Math.max(0, battle.tides[lane] - 2);
    if (battle.target === lane) battle.target = battle.foes.findIndex(Boolean);
  }
}

function raiseTide(lane, amount) {
  if (lane < 0) return;
  battle.tides[lane] += amount;
  if (battle.tides[lane] >= 5) floodLane(lane);
}

function floodLane(lane) {
  const t = totals();
  run.stats.floods += 1;
  sfx.flood();
  const foe = battle.foes[lane];
  if (foe) {
    battle.log = `🌊 Lane ${lane + 1} floods! ${foe.name} is swamped; the backlash soaks you.`;
    damageFoe(lane, 12 + (t.floodDamage || 0), 'flood');
    const backlash = Math.max(0, 4 - (t.backlashCut || 0));
    if (backlash) { run.hp -= backlash; floats.push({ lane, text: `Backlash −${backlash}`, color: '#ff8a70' }); }
    battle.tides[lane] = 2;
  } else {
    battle.log = `🌊 Lane ${lane + 1} floods empty water — no foe, no backlash.`;
    battle.tides[lane] = 0;
  }
}

function applyEffect(effect) {
  const t = totals();
  const target = battle.foes[battle.target] ? battle.target : battle.foes.findIndex(Boolean);
  switch (effect.kind) {
    case 'damage': damageFoe(target, effect.amount + (t.damageBonus || 0), 'blow'); sfx.hit(); break;
    case 'splash': battle.foes.forEach((foe, lane) => { if (foe) damageFoe(lane, effect.amount + (t.splashBonus || 0), 'splash'); }); sfx.hit(); break;
    case 'block': battle.block += effect.amount + (t.blockBonus || 0); sfx.block(); break;
    case 'heal': run.hp = Math.min(run.maxHp, run.hp + effect.amount + (t.healBonus || 0)); sfx.heal(); break;
    case 'draw': drawCards(effect.amount); break;
    case 'energy': battle.energy += effect.amount; sfx.coin(); break;
    case 'raise': raiseTide(target, effect.amount + (t.raiseBonus || 0)); break;
    case 'ebb': battle.tides = battle.tides.map((tide) => Math.max(0, tide - effect.amount - (t.ebbBonus || 0))); sfx.block(); break;
    default: break;
  }
}

function playCard(index) {
  if (busy || !battle || battle.over) return;
  const instance = battle.hand[index];
  if (!instance) return;
  const card = CARD_BY_ID.get(instance.id);
  const free = totals().freeFirst && !battle.freeFirstUsed;
  if (!free && card.cost > battle.energy) { toast(`Not enough Energy for ${card.name} (costs ${card.cost}).`); return; }
  busy = true;
  sfx.play();
  const el = screenEl.querySelector(`[data-index="${index}"]`);
  const finish = () => {
    if (free) battle.freeFirstUsed = true; else battle.energy -= card.cost;
    battle.hand.splice(index, 1);
    battle.discard.push(instance);
    run.stats.cardsPlayed += 1;
    card.effects.forEach(applyEffect);
    battle.log = `You play ${card.name}.`;
    busy = false;
    if (!checkBattleEnd()) render();
  };
  if (el && el.animate) {
    el.animate([{ transform: 'translateY(0) scale(1)', opacity: 1 },
      { transform: 'translateY(-150px) scale(.82) rotate(-4deg)', opacity: 0 }],
      { duration: 230, easing: 'ease-in' }).onfinish = finish;
  } else finish();
}

function checkBattleEnd() {
  if (run.hp <= 0) {
    run.hp = 0; battle.over = true; view = 'defeat'; sfx.lose(); render(); return true;
  }
  if (battle && aliveFoes().length === 0) {
    battle.over = true;
    winBattle();
    return true;
  }
  return false;
}

function winBattle() {
  const t = totals();
  run.stats.battlesWon += 1;
  let gold = 16 + run.floor * 6 + (battle.kind === 'elite' ? 22 : battle.kind === 'boss' ? 45 : 0);
  if (battle.kind === 'elite') gold += t.eliteGold || 0;
  gold = Math.round(gold * (1 + (t.goldBonus || 0)));
  run.gold += gold;
  run.stats.goldEarned += gold;
  if (t.healAfter) run.hp = Math.min(run.maxHp, run.hp + t.healAfter);
  sfx.coin();
  const relic = (battle.kind !== 'battle') ? randomRelic(rng, run.relics) : null;
  if (battle.kind === 'boss' && run.floor === 5) { finishRoom(); return; }
  pending = { gold, relic, choices: draftChoices(rng, run.floor) };
  if (t.draftExtra) pending.choices.push(draftChoices(rng, run.floor)[0]);
  view = 'draft';
  render();
}

function endTurn() {
  if (busy || !battle || battle.over) return;
  const held = battle.hand.length;
  if (held) sfx.tideRise();
  battle.hand.forEach((instance, i) => {
    const lane = ((battle.target < 0 ? 0 : battle.target) + i) % 3;
    battle.discard.push(instance);
    raiseTide(lane, 1);
  });
  battle.hand = [];
  if (held) battle.log = `${held} unplayed card${held > 1 ? 's' : ''} raise${held > 1 ? '' : 's'} the tide…`;
  if (checkBattleEnd()) return;
  // Foes act on the intents they telegraphed.
  const t = totals();
  aliveFoes().forEach((foe) => { foe.block = 0; });
  for (const foe of aliveFoes()) {
    const [kind, amount] = foe.intent;
    if (kind === 'attack') {
      const raw = Math.max(0, amount + foe.charge - (t.foeDamageCut || 0));
      foe.charge = 0;
      const blocked = Math.min(battle.block, raw);
      battle.block -= blocked;
      run.hp -= raw - blocked;
      battle.log = `${foe.name} attacks for ${raw}${blocked ? ` (${blocked} blocked)` : ''}.`;
      sfx.hurt();
    } else if (kind === 'block') { foe.block += amount; battle.log = `${foe.name} braces behind ${amount} Block.`; }
    else if (kind === 'charge') { foe.charge += amount; battle.log = `${foe.name} charges +${amount} — its next hit grows.`; }
    else if (kind === 'summon') {
      aliveFoes().forEach((ally) => { ally.hp = Math.min(ally.maxHp, ally.hp + amount); });
      battle.log = `${foe.name} mends every foe for ${amount}.`;
    }
    foe.step += 1;
    foe.intent = foe.pattern[foe.step % foe.pattern.length];
    if (run.hp <= 0) break;
  }
  if (checkBattleEnd()) return;
  startPlayerTurn();
}

// Where the held cards will push the water if the turn ended right now.
function floodForecast() {
  const held = battle.hand.length;
  if (!held) return 'Flood forecast: empty hand — no tide will rise this turn.';
  const start = battle.target < 0 ? 0 : battle.target;
  const rises = [0, 0, 0];
  for (let i = 0; i < held; i++) rises[(start + i) % 3] += 1;
  const parts = rises.map((rise, lane) => {
    if (!rise) return null;
    const after = battle.tides[lane] + rise;
    const foe = battle.foes[lane];
    if (after >= 5 && foe) return `<b>${LANE_NAMES[lane]} FLOODS</b> on ${esc(foe.name)} (backlash −${Math.max(0, 4 - (totals().backlashCut || 0))} HP)`;
    if (after >= 5) return `${LANE_NAMES[lane]} floods empty water`;
    return `${LANE_NAMES[lane]} tide ${battle.tides[lane]}→${after}`;
  }).filter(Boolean);
  return `Flood forecast — end turn holding ${held} card${held > 1 ? 's' : ''}: ${parts.join(' · ')}`;
}

/* ---------------- battle rendering ---------------- */

function laneHtml(foe, lane) {
  const tide = battle.tides[lane];
  const tidePct = Math.min(100, tide / 5 * 100);
  const head = `<div class="lane-name"><span>${LANE_NAMES[lane]}</span><span>${battle.target === lane ? '◎ TARGETED' : 'click to target'}</span></div>`;
  const tideHtml = `<div class="tide-meter"><div class="tide-label"><span>≈ Tide ${tide}/5${tide >= 4 ? ' — one more floods!' : ''}</span><span>${'≈'.repeat(tide)}${'·'.repeat(Math.max(0, 5 - tide))}</span></div>
    <div class="tide-track"><div class="tide-fill ${tide >= 4 ? 'danger' : ''}" style="width:${tidePct}%"></div></div></div>`;
  if (!foe) {
    return `<section class="lane ${battle.target === lane ? 'targeted' : ''}" data-action="target-lane" data-lane="${lane}">
      ${head}<div class="empty-lane">— open water —</div>${tideHtml}</section>`;
  }
  const [kind, amount] = foe.intent;
  const intentText = INTENT_LABEL[kind](amount + (kind === 'attack' ? foe.charge : 0));
  const foeHand = `<div class="foe-hand"><span>Foe hand:</span>${'<span class="foe-card-back"></span>'.repeat(3)}
    <span>${foe.boss ? '☠ FLOOR BOSS' : 'intent shown →'}</span></div>`;
  return `<section class="lane ${battle.target === lane ? 'targeted' : ''} ${shakeLanes.has(lane) ? 'shaking' : ''}"
      data-action="target-lane" data-lane="${lane}">
    ${head}
    <div class="foe-body">${foeArt(foe, 100)}
      <div style="flex:1"><div class="foe-name">${esc(foe.name)}</div>
        <span class="intent ${kind === 'attack' ? '' : 'calm'}">${intentText}</span>
        ${foe.block ? `<span class="intent calm">⛨ Block ${foe.block}</span>` : ''}
        <div class="hp-bar"><div class="hp-fill" style="width:${Math.max(0, foe.hp / foe.maxHp * 100)}%"></div>
          <span class="hp-text">♥ ${Math.max(0, foe.hp)} / ${foe.maxHp}</span></div>
      </div></div>
    ${foeHand}${tideHtml}</section>`;
}

function renderBattle() {
  const orbs = Array.from({ length: Math.max(battle.maxEnergy, battle.energy) }, (_, i) =>
    `<span class="orb ${i < battle.energy ? '' : 'spent'}">ϟ</span>`).join('');
  const hand = battle.hand.map((instance, i) =>
    cardHtml(CARD_BY_ID.get(instance.id), { playable: true, index: i, dealt: true })).join('');
  screenEl.innerHTML = `${bannerHtml('every unplayed card raises a tide — flood the lanes, mind the backlash')}
    ${mapStripHtml()}
    <div class="foe-row">${battle.foes.map((foe, lane) => laneHtml(foe, lane)).join('')}</div>
    <div class="player-bar">
      <span class="player-id">⚓ You, the Ledger-Keeper</span>
      <div class="player-hp"><div class="hp-bar">
        <div class="hp-fill" style="width:${run.hp / run.maxHp * 100}%"></div>
        <span class="hp-text">♥ ${run.hp} / ${run.maxHp}${battle.block ? ` · ⛨ Block ${battle.block}` : ''}</span></div></div>
      <span class="energy-orbs">Energy ${orbs} <b>${battle.energy}</b></span>
      <span class="stat-chip">Turn <b>${battle.turn}</b></span>
      <div class="pile"><div class="pile-card">${battle.drawPile.length}</div>Draw pile</div>
      <div class="pile discard"><div class="pile-card">${battle.discard.length}</div>Discard</div>
      <p class="battle-log">${esc(battle.log)}</p>
    </div>
    <div class="forecast"><span class="wave">≈≈≈</span> ${floodForecast()} <span class="wave">≈≈≈</span></div>
    <div class="hand-row">${hand || '<p class="battle-log">Your hand is empty — end the turn.</p>'}
      <div class="end-turn">
        <button class="btn gold" data-action="end-turn">End Turn ⏎</button>
        <p class="hint">${battle.hand.length} unplayed card${battle.hand.length === 1 ? '' : 's'} will raise
          tide${battle.hand.length === 1 ? '' : 's'} from the targeted lane rightward. Key: E</p>
      </div>
    </div>`;
  floats.forEach((float, i) => {
    const laneEl = screenEl.querySelectorAll('.lane')[float.lane];
    if (!laneEl) return;
    const el = document.createElement('span');
    el.className = 'float-num';
    el.textContent = float.text;
    el.style.color = float.color;
    el.style.left = `${90 + i * 46}px`;
    el.style.top = '56px';
    laneEl.appendChild(el);
  });
  floats = [];
  shakeLanes = new Set();
}

/* ---------------- draft / event / shop / rest ---------------- */

function renderDraft() {
  const relicNote = pending.relic
    ? `<p class="sub">Relic claimed: <b>${pending.relic.icon} ${esc(pending.relic.name)}</b> — ${esc(pending.relic.text)}</p>` : '';
  screenEl.innerHTML = `${bannerHtml('the spoils are entered in the ledger')}
  <div class="center-screen">
    <h2>Victory! +${pending.gold} gold</h2>
    ${relicNote}
    <p class="sub">Draft 1 card into your deck (${run.deck.length} cards) — or skip and keep it lean.</p>
    <div class="choice-row">${pending.choices.map((card, i) =>
      `<div>${cardHtml(card)}<button class="btn" style="margin-top:10px" data-action="draft-pick" data-index="${i}">Draft ${esc(card.name.split(' of ')[0])}</button></div>`).join('')}
    </div>
    <button class="btn ghost" data-action="draft-skip">Skip the draft →</button>
  </div>`;
}

function renderEvent() {
  screenEl.innerHTML = `${bannerHtml('a harbour event')}
  <div class="center-screen">
    <h2>? ${esc(pending.title)}</h2>
    <p class="sub">${esc(pending.scene)}</p>
    <div class="choice-row">${pending.choices.map((choice, i) =>
      `<button class="choice-card" data-action="event-choice" data-index="${i}"><b>Choice ${i + 1}</b>${esc(choice.label)}</button>`).join('')}
    </div>
  </div>`;
}

function applyEventEffect(effect) {
  if (effect.gold) run.gold = Math.max(0, run.gold + effect.gold);
  if (effect.hp) run.hp = Math.min(run.maxHp, run.hp + effect.hp);
  if (effect.gamble) {
    if (rng() < 0.5) { run.gold += effect.gamble * 2; toast(`The shells favour you: +${effect.gamble * 2} gold!`); }
    else { run.gold = Math.max(0, run.gold - effect.gamble); toast('The crab keeps your stake.'); }
  }
  if (effect.relic) grantRelic(randomRelic(rng, run.relics));
  if (effect.card) grantRandomCard();
  sfx.coin();
}

function openShop() {
  const cut = 1 - (totals().shopCut || 0);
  pending = {
    cards: draftChoices(rng, run.floor).map((card) => ({ card, price: Math.round((34 + card.rank * 6) * cut) })),
    relic: randomRelic(rng, run.relics),
    relicPrice: Math.round(85 * cut),
    healPrice: Math.round(30 * cut),
  };
  view = 'shop';
  render();
}

function renderShop() {
  screenEl.innerHTML = `${bannerHtml('the harbour shop — gold talks, tides listen')}
  <div class="center-screen" style="justify-content:flex-start;padding-top:16px">
    <h2 style="font-size:38px">◉ Harbour Shop · you hold ${run.gold} gold</h2>
    <div class="choice-row">${pending.cards.map((offer, i) =>
      `<div>${cardHtml(offer.card, { mini: true })}<br>
       <button class="btn" style="margin-top:8px" data-action="shop-card" data-index="${i}" ${run.gold < offer.price ? 'disabled' : ''}>Buy · ${offer.price} gold</button></div>`).join('')}
      <div class="choice-card" style="width:240px"><span class="big-icon">${pending.relic ? pending.relic.icon : '—'}</span>
        <b>${pending.relic ? esc(pending.relic.name) : 'Sold out'}</b>
        ${pending.relic ? esc(pending.relic.text) : 'No relics left on the shelf.'}<br>
        <button class="btn" style="margin-top:10px" data-action="shop-relic" ${!pending.relic || run.gold < pending.relicPrice ? 'disabled' : ''}>Buy relic · ${pending.relicPrice} gold</button></div>
      <div class="choice-card" style="width:240px"><span class="big-icon">✿</span><b>Harbour Remedy</b>
        Heal 18 HP (now ${run.hp}/${run.maxHp}).<br>
        <button class="btn" style="margin-top:10px" data-action="shop-heal" ${run.gold < pending.healPrice ? 'disabled' : ''}>Drink · ${pending.healPrice} gold</button></div>
    </div>
    <button class="btn gold" data-action="leave-room">Leave the shop →</button>
  </div>`;
}

function renderRest() {
  const heal = Math.round(run.maxHp * 0.3) + (totals().restBonus || 0);
  screenEl.innerHTML = `${bannerHtml('a quiet harbour, gulls asleep')}
  <div class="center-screen">
    <h2>⌂ Rest Harbour</h2>
    <p class="sub">You are at ${run.hp}/${run.maxHp} HP with ${run.deck.length} cards in the ledger.</p>
    <div class="choice-row">
      <button class="choice-card" data-action="rest-heal"><span class="big-icon">✿</span><b>Sleep it off</b>Heal ${heal} HP.</button>
      <button class="choice-card" data-action="rest-card"><span class="big-icon">▦</span><b>Study the ledger</b>Add a random card to your deck.</button>
    </div>
  </div>`;
}

/* ---------------- victory / defeat ---------------- */

function endStatsHtml() {
  return `<div class="end-stats">
    <div class="density"><b>${run.stats.battlesWon}</b><span>battles won</span></div>
    <div class="density"><b>${run.stats.floods}</b><span>lane floods</span></div>
    <div class="density"><b>${run.stats.cardsPlayed}</b><span>cards played</span></div>
    <div class="density"><b>${run.deck.length}</b><span>deck cards</span></div>
    <div class="density"><b>${run.relics.length}</b><span>relics</span></div>
    <div class="density"><b>${score()}</b><span>final score</span></div></div>`;
}

function endShowcaseHtml() {
  const relicChips = run.relics.map((id) => {
    const relic = RELICS.find((r) => r.id === id);
    return `<span class="relic-chip">${relic.icon} ${esc(relic.name)}</span>`;
  }).join('') || '<span class="relic-chip">no relics gathered</span>';
  const deckStrip = run.deck.map((id) => {
    const card = CARD_BY_ID.get(id);
    return `<span class="swatch" style="background:linear-gradient(160deg,${card.color},${card.deep})" title="${esc(card.name)}">${card.icon}</span>`;
  }).join('');
  return `<div class="end-showcase">
    <div><div class="showcase-label">Relics gathered (${run.relics.length} of ${RELICS.length})</div>
      <div class="relic-chips">${relicChips}</div></div>
    <div><div class="showcase-label">The final deck (${run.deck.length} cards)</div>
      <div class="deck-strip">${deckStrip}</div></div>
  </div>`;
}

function renderEnd(won) {
  screenEl.innerHTML = `${bannerHtml(won ? 'the ledger is closed in gold ink' : 'the sea keeps its accounts')}
  <div class="end-screen ${won ? '' : 'defeat'}">
    <div class="crest">${won ? '♛' : '☠'}</div>
    <h2>${won ? 'VICTORY' : 'DEFEAT'}</h2>
    <p class="epitaph">${won
      ? 'The Leviathan of the Last Ledger sinks, every lane falls calm, and your name is entered at the head of the harbour roll. Five floors, sixty rooms — the tide answers to you now.'
      : `The water closes over the ledger on floor ${run.floor}, ${FLOOR_NAMES[run.floor - 1]}. The harbour gulls will tell it kindly: you flooded bravely, and the backlash was honest.`}</p>
    ${endStatsHtml()}
    ${endShowcaseHtml()}
    <div class="title-menu">
      <button class="btn gold" data-action="start-run">⚓ Sail Again</button>
      <button class="btn" data-action="open-vault">▦ Card Vault (${ALL_CARDS.length})</button>
      <button class="btn ghost" data-action="back-title">Title</button>
    </div>
  </div>`;
}

/* ---------------- render dispatch + input ---------------- */

function render() {
  if (view === 'title') renderTitle();
  else if (view === 'vault') renderVault();
  else if (view === 'help') renderHelp();
  else if (view === 'map') renderMap();
  else if (view === 'battle') renderBattle();
  else if (view === 'draft') renderDraft();
  else if (view === 'event') renderEvent();
  else if (view === 'shop') renderShop();
  else if (view === 'rest') renderRest();
  else if (view === 'victory') renderEnd(true);
  else if (view === 'defeat') renderEnd(false);
}

screenEl.addEventListener('click', (event) => {
  unlockAudio();
  startHarbourDrone();
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = el.dataset.action;
  const index = Number(el.dataset.index || 0);
  if (action === 'start-run') { sfx.click(); startRun((Date.now() % 100000) + 7); }
  else if (action === 'open-vault') { view = 'vault'; render(); }
  else if (action === 'open-help') { view = 'help'; render(); }
  else if (action === 'back-title') { view = 'title'; render(); }
  else if (action === 'vault-filter') { vaultFilter = el.dataset.house; render(); }
  else if (action === 'enter-room') { sfx.click(); enterRoom(); }
  else if (action === 'play-card') playCard(index);
  else if (action === 'end-turn') endTurn();
  else if (action === 'target-lane') {
    if (battle && !busy) { battle.target = Number(el.dataset.lane); sfx.click(); render(); }
  } else if (action === 'draft-pick') {
    const card = pending.choices[index];
    run.deck.push(card.id);
    if (pending.relic) grantRelic(pending.relic);
    toast(`Drafted ${card.name}. Deck: ${run.deck.length} cards.`);
    sfx.draft();
    finishRoom();
  } else if (action === 'draft-skip') {
    if (pending.relic) grantRelic(pending.relic);
    finishRoom();
  } else if (action === 'event-choice') {
    applyEventEffect(pending.choices[index].effect);
    if (run.hp <= 0) { run.hp = 0; view = 'defeat'; sfx.lose(); render(); } else finishRoom();
  } else if (action === 'shop-card') {
    const offer = pending.cards[index];
    if (run.gold >= offer.price) {
      run.gold -= offer.price; run.deck.push(offer.card.id);
      pending.cards.splice(index, 1); sfx.coin(); toast(`Bought ${offer.card.name}.`); render();
    }
  } else if (action === 'shop-relic') {
    if (pending.relic && run.gold >= pending.relicPrice) {
      run.gold -= pending.relicPrice; grantRelic(pending.relic); pending.relic = null; sfx.coin(); render();
    }
  } else if (action === 'shop-heal') {
    if (run.gold >= pending.healPrice) {
      run.gold -= pending.healPrice; run.hp = Math.min(run.maxHp, run.hp + 18); sfx.heal(); render();
    }
  } else if (action === 'leave-room') finishRoom();
  else if (action === 'rest-heal') {
    run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.3) + (totals().restBonus || 0));
    sfx.heal(); finishRoom();
  } else if (action === 'rest-card') { grantRandomCard(); finishRoom(); }
});

addEventListener('keydown', (event) => {
  unlockAudio();
  if (view === 'battle' && battle && !busy) {
    if (event.key >= '1' && event.key <= '9') playCard(Number(event.key) - 1);
    else if (event.key === 'ArrowLeft') { battle.target = (battle.target + 2) % 3; render(); }
    else if (event.key === 'ArrowRight') { battle.target = (battle.target + 1) % 3; render(); }
    else if (event.key === 'e' || event.key === 'E' || event.key === 'Enter') endTurn();
  } else if (view === 'title' && event.key === 'Enter') startRun((Date.now() % 100000) + 7);
  else if (view === 'map' && event.key === 'Enter') enterRoom();
});

/* ---------------- deterministic screenshot states ---------------- */

function shotBattle() {
  startRun(1);
  run.floor = 2; run.room = 6; run.hp = 54; run.maxHp = 82; run.gold = 137;
  run.relics = ['tide-bell', 'iron-anchor', 'glass-eel'];
  run.deck = [...STARTER_DECK, 'ember-7-2', 'tide-5-1', 'gloom-4-1', 'frost-6-2'];
  run.campaign[1].forEach((room, i) => { room.done = i < 6; });
  const mk = (id, hp, step) => {
    const base = FOES.find((foe) => foe.id === id);
    return { ...base, maxHp: base.hp + 14, hp, block: 0, charge: 0, step, lane: 0, intent: base.pattern[step % base.pattern.length] };
  };
  battle = {
    kind: 'elite',
    foes: [mk('kelp-witch', 31, 2), mk('rust-crab', 44, 1), mk('lantern-eel', 19, 0)],
    tides: [2, 4, 1],
    hand: ['ember-7-2', 'frost-4-1', 'tide-5-1', 'storm-3-0', 'gloom-6-1'].map((id) => ({ uid: uid++, id })),
    drawPile: Array.from({ length: 7 }, () => ({ uid: uid++, id: 'ember-1-0' })),
    discard: Array.from({ length: 4 }, () => ({ uid: uid++, id: 'frost-1-1' })),
    energy: 3, maxEnergy: 3, block: 8, turn: 4, target: 1,
    log: 'Rust Crab braces; its lane sits at tide 4 — hold one card and it floods.',
    freeFirstUsed: false, over: false,
  };
  battle.foes.forEach((foe, lane) => { foe.lane = lane; });
  run.stats = { battlesWon: 9, cardsPlayed: 41, floods: 6, goldEarned: 210, turns: 30 };
  view = 'battle';
  render();
}

function shotEnd(won) {
  startRun(1);
  run.floor = won ? 5 : 3; run.room = won ? 11 : 7;
  run.hp = won ? 38 : 0; run.maxHp = 96; run.gold = won ? 264 : 71;
  run.deck = [...STARTER_DECK, 'ember-7-2', 'tide-5-1', 'gloom-9-2', 'frost-6-2', 'storm-8-1', 'thorn-5-2', 'ember-10-1', 'tide-9-2'];
  run.relics = ['tide-bell', 'iron-anchor', 'glass-eel', 'salt-crown', 'last-page'];
  run.stats = { battlesWon: won ? 31 : 17, cardsPlayed: won ? 214 : 121, floods: won ? 23 : 11, goldEarned: won ? 940 : 430, turns: won ? 168 : 96 };
  view = won ? 'victory' : 'defeat';
  render();
}

fitStage();
const shot = params.get('shot');
if (shot === 'battle') shotBattle();
else if (shot === 'victory') shotEnd(true);
else if (shot === 'defeat') shotEnd(false);
else render();
