// foes.js — 18 readable opponents (5 of them floor bosses). Each foe telegraphs its
// next intent with a number, cycles a personal pattern, and wears its own SVG shape
// and palette so lanes can be told apart at a glance, never by text alone.

export const FOES = [
  { id: 'mireling', name: 'Mireling', hp: 22, shape: 'blob', hue: '#6fbf73', pattern: [['attack', 5], ['attack', 6], ['block', 6]] },
  { id: 'kelp-witch', name: 'Kelp Witch', hp: 26, shape: 'horned', hue: '#3fae8a', pattern: [['attack', 6], ['charge', 4], ['attack', 11]] },
  { id: 'rust-crab', name: 'Rust Crab', hp: 34, shape: 'crab', hue: '#e08a4c', pattern: [['block', 9], ['attack', 7], ['attack', 7]] },
  { id: 'lantern-eel', name: 'Lantern Eel', hp: 24, shape: 'eel', hue: '#ffd94d', pattern: [['attack', 4], ['attack', 4], ['summon', 8]] },
  { id: 'silt-golem', name: 'Silt Golem', hp: 44, shape: 'golem', hue: '#b09a7a', pattern: [['attack', 8], ['block', 10], ['charge', 5], ['attack', 14]] },
  { id: 'gull-raider', name: 'Gull Raider', hp: 28, shape: 'winged', hue: '#dfe9f2', pattern: [['attack', 7], ['attack', 5], ['attack', 9]] },
  { id: 'brine-knight', name: 'Brine Knight', hp: 48, shape: 'knight', hue: '#7fb2e5', pattern: [['attack', 9], ['block', 8], ['attack', 12]] },
  { id: 'coral-hydra', name: 'Coral Hydra', hp: 52, shape: 'hydra', hue: '#ff8fab', pattern: [['attack', 6], ['summon', 10], ['attack', 10], ['block', 8]] },
  { id: 'fog-choir', name: 'Fog Choir', hp: 40, shape: 'ghost', hue: '#cfd8e3', pattern: [['charge', 6], ['attack', 13], ['block', 7]] },
  { id: 'anchor-wraith', name: 'Anchor Wraith', hp: 46, shape: 'ghost', hue: '#8fa3bf', pattern: [['attack', 10], ['attack', 6], ['charge', 5]] },
  { id: 'pearl-tyrant', name: 'Pearl Tyrant', hp: 58, shape: 'crab', hue: '#f2d7e0', pattern: [['block', 12], ['attack', 11], ['attack', 11]] },
  { id: 'storm-petrel', name: 'Storm Petrel', hp: 42, shape: 'winged', hue: '#9fd8ff', pattern: [['attack', 8], ['attack', 8], ['charge', 6], ['attack', 15]] },
  { id: 'deep-cartographer', name: 'Deep Cartographer', hp: 55, shape: 'horned', hue: '#c39bff', pattern: [['summon', 12], ['attack', 10], ['block', 10], ['attack', 13]] },
  // Floor bosses — one guards the end of each of the 5 floors.
  { id: 'boss-harbor', name: 'Harbourmaster Brine', hp: 78, shape: 'knight', hue: '#4fd8c8', boss: 1, pattern: [['attack', 10], ['summon', 10], ['charge', 6], ['attack', 17]] },
  { id: 'boss-mother', name: 'Mother of Low Water', hp: 96, shape: 'hydra', hue: '#8fe388', boss: 2, pattern: [['attack', 11], ['block', 12], ['attack', 14], ['summon', 12]] },
  { id: 'boss-ledger', name: 'The Drowned Auditor', hp: 112, shape: 'ghost', hue: '#ffd94d', boss: 3, pattern: [['charge', 7], ['attack', 18], ['attack', 10], ['block', 14]] },
  { id: 'boss-tempest', name: 'Tempest Regent', hp: 128, shape: 'winged', hue: '#7fd4ff', boss: 4, pattern: [['attack', 13], ['attack', 13], ['charge', 8], ['attack', 21]] },
  { id: 'boss-leviathan', name: 'Leviathan of the Last Ledger', hp: 155, shape: 'eel', hue: '#ff7a45', boss: 5, pattern: [['attack', 14], ['summon', 14], ['charge', 9], ['attack', 24], ['block', 16]] },
];

export const INTENT_LABEL = {
  attack: (n) => `⚔ Attacks for ${n}`,
  block: (n) => `⛨ Blocks ${n}`,
  charge: (n) => `✦ Charges +${n}`,
  summon: (n) => `♺ Mends allies ${n}`,
};

// Inline SVG portrait per shape family; silhouette + colour carry identity, and
// each family gets its telling detail: crab claws and eye-stalks, witch kelp-hair,
// eel lantern, hydra necks, knight shield, gull wings.
export function foeArt(foe, size = 92) {
  const c = foe.hue;
  const ink = '#12212e';
  const bodies = {
    blob: `<path d="M18 80 Q10 36 50 26 Q90 36 82 80 Q66 72 50 80 Q34 72 18 80Z" fill="${c}"/>
      <circle cx="34" cy="40" r="5" fill="${ink}" opacity=".35"/><circle cx="64" cy="34" r="4" fill="${ink}" opacity=".35"/>`,
    horned: `<path d="M30 34 Q16 44 22 78 Q30 62 34 76 Q38 50 36 38 M70 34 Q84 44 78 78 Q70 62 66 76 Q62 50 64 38" fill="${c}" opacity=".75"/>
      <path d="M36 26 Q22 6 34 4 Q44 14 45 24 M64 26 Q78 6 66 4 Q56 14 55 24" fill="${c}"/>
      <circle cx="50" cy="52" r="27" fill="${c}"/>`,
    crab: `<path d="M22 66 L6 78 M26 74 L12 88 M78 66 L94 78 M74 74 L88 88" stroke="${c}" stroke-width="7" stroke-linecap="round"/>
      <path d="M18 44 Q2 30 12 16 Q26 22 28 36 Q20 34 18 44Z M82 44 Q98 30 88 16 Q74 22 72 36 Q80 34 82 44Z" fill="${c}"/>
      <ellipse cx="50" cy="60" rx="33" ry="23" fill="${c}"/>
      <path d="M40 40 V28 M60 40 V28" stroke="${c}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="40" cy="25" r="6" fill="${c}"/><circle cx="60" cy="25" r="6" fill="${c}"/>`,
    eel: `<path d="M14 82 Q24 34 54 40 Q86 46 72 18 Q94 42 68 58 Q40 74 30 86 Q20 90 14 82Z" fill="${c}"/>
      <circle cx="74" cy="14" r="7" fill="#fff3c4"/><path d="M72 20 Q70 26 66 30" stroke="${c}" stroke-width="4" fill="none"/>`,
    golem: `<rect x="24" y="24" width="52" height="56" rx="10" fill="${c}"/>
      <rect x="8" y="42" width="16" height="36" rx="7" fill="${c}"/><rect x="76" y="42" width="16" height="36" rx="7" fill="${c}"/>
      <path d="M32 34 H68 M32 72 H68" stroke="${ink}" stroke-width="4" opacity=".3"/>`,
    winged: `<path d="M50 42 Q14 8 6 38 Q28 42 40 56 M50 42 Q86 8 94 38 Q72 42 60 56" fill="${c}"/>
      <ellipse cx="50" cy="60" rx="18" ry="25" fill="${c}"/>
      <path d="M50 44 L62 52 L50 56 Z" fill="#ffb84d"/>`,
    knight: `<path d="M50 8 L78 22 V56 Q78 80 50 92 Q22 80 22 56 V22 Z" fill="${c}"/>
      <rect x="43" y="26" width="14" height="40" rx="4" fill="${ink}" opacity=".5"/>
      <path d="M28 40 H72" stroke="${ink}" stroke-width="5" opacity=".35"/>`,
    hydra: `<path d="M28 84 Q20 42 32 26 M50 86 Q50 38 50 20 M72 84 Q80 42 68 26" stroke="${c}" stroke-width="15" fill="none" stroke-linecap="round"/>
      <circle cx="32" cy="23" r="11" fill="${c}"/><circle cx="50" cy="17" r="12" fill="${c}"/><circle cx="68" cy="23" r="11" fill="${c}"/>
      <circle cx="28" cy="21" r="2.6" fill="${ink}"/><circle cx="72" cy="21" r="2.6" fill="${ink}"/>`,
    ghost: `<path d="M26 86 V48 Q26 18 50 18 Q74 18 74 48 V86 L62 73 L50 86 L38 73 Z" fill="${c}" opacity=".92"/>
      <circle cx="50" cy="34" r="4" fill="${ink}" opacity=".4"/>`,
  };
  const eyes = foe.shape === 'crab'
    ? `<circle cx="40" cy="25" r="2.8" fill="${ink}"/><circle cx="60" cy="25" r="2.8" fill="${ink}"/>`
    : `<circle cx="40" cy="52" r="5" fill="${ink}"/><circle cx="60" cy="52" r="5" fill="${ink}"/>
       <path d="M40 68 Q50 62 60 68" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">${bodies[foe.shape] || bodies.blob}${eyes}</svg>`;
}

export function foesForFloor(floor, rng, elite = false) {
  const regular = FOES.filter((foe) => !foe.boss);
  const count = elite ? 3 : 2 + (floor > 2 ? 1 : 0);
  const picked = [];
  for (let i = 0; i < count; i++) {
    const foe = regular[Math.floor(rng() * regular.length)];
    picked.push(spawnFoe(foe, floor, elite));
  }
  return picked;
}

export function bossForFloor(floor) {
  return spawnFoe(FOES.find((foe) => foe.boss === floor), floor, true);
}

function spawnFoe(base, floor, elite) {
  const scale = 1 + (floor - 1) * 0.16 + (elite && !base.boss ? 0.35 : 0);
  return {
    ...base, maxHp: Math.round(base.hp * scale), hp: Math.round(base.hp * scale),
    block: 0, charge: 0, step: 0, lane: 0,
    intent: base.pattern[0],
  };
}
