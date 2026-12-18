// campaign.js — the voyage chart: 5 floors x 12 rooms = 60 charted rooms, 36 relics
// with real hooks into battle math, and 24 harbour events with priced choices.
// campaignTotals() feeds the title screen so its density numbers are counted, not typed.

export const FLOOR_NAMES = [
  'The Shallows', 'Kelp Reaches', 'The Drowned Counting-House', 'Tempest Stairs', 'The Last Ledger',
];
export const ROOM_ICON = { battle: '⚔', elite: '♛', event: '?', rest: '⌂', shop: '◉', boss: '☠' };
export const ROOM_LABEL = {
  battle: 'Battle', elite: 'Elite', event: 'Harbour event', rest: 'Rest', shop: 'Shop', boss: 'Floor boss',
};

// Deterministic chart: every floor is 12 rooms ending in its boss; the mix of
// battles, elites, events, rests and shops is dealt from the run seed.
export function buildCampaign(rng) {
  const floors = [];
  for (let floor = 1; floor <= 5; floor++) {
    const kinds = ['battle', 'battle', 'event', 'battle', 'rest', 'battle',
      'elite', 'event', 'shop', 'battle', 'rest', 'boss'];
    for (let i = kinds.length - 2; i > 1; i--) {
      const j = 1 + Math.floor(rng() * i);
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    floors.push(kinds.map((kind, room) => ({ floor, room, kind, done: false })));
  }
  return floors;
}

// Relic hooks are read by app.js battle math: opening block/energy/draw, flood
// damage and backlash, healing after battles, gold, max HP and card discounts.
export const RELICS = [
  ['brass-compass', 'Brass Compass', '⌖', 'Draw +1 card on turn 1.', { firstDraw: 1 }],
  ['tide-bell', 'Tide Bell', '♪', 'Floods deal +4 damage.', { floodDamage: 4 }],
  ['cork-lining', 'Cork Lining', '▦', 'Flood backlash is 2 less.', { backlashCut: 2 }],
  ['iron-anchor', 'Iron Anchor', '⚓', 'Start each battle with 8 Block.', { startBlock: 8 }],
  ['storm-jar', 'Storm Jar', 'ϟ', 'Gain +1 Energy on turn 1.', { firstEnergy: 1 }],
  ['pearl-ledger', 'Pearl Ledger', '◉', 'Gain 25% more gold.', { goldBonus: 0.25 }],
  ['kelp-bandage', 'Kelp Bandage', '✿', 'Heal 4 HP after each battle.', { healAfter: 4 }],
  ['deep-lantern', 'Deep Lantern', '✦', '+10 Max HP.', { maxHp: 10 }],
  ['gull-feather', 'Gull Feather', '≋', 'Your first card each battle costs 0.', { freeFirst: 1 }],
  ['salt-crown', 'Salt Crown', '♛', 'Start each battle with 5 Block and draw +1 on turn 1.', { startBlock: 5, firstDraw: 1 }],
  ['ember-coal', 'Ember Coal', '▲', 'Damage cards deal +2.', { damageBonus: 2 }],
  ['frost-seal', 'Frost Seal', '❄', 'Block cards grant +3.', { blockBonus: 3 }],
  ['thorn-seed', 'Thorn Seed', '❧', 'Healing cards heal +3.', { healBonus: 3 }],
  ['moon-chart', 'Moon Chart', '☾', 'Every lane starts at tide 1.', { startTide: 1 }],
  ['silt-boots', 'Silt Boots', '≊', 'Flood backlash is 1 less; heal 2 after battles.', { backlashCut: 1, healAfter: 2 }],
  ['captains-key', "Captain's Key", '⚷', 'Shops charge 20% less.', { shopCut: 0.2 }],
  ['glass-eel', 'Glass Eel', '∿', 'Draw +1 card every turn.', { drawPerTurn: 1 }],
  ['harbour-tax', 'Harbour Tax Stamp', '✎', 'Gain 12 gold after elite battles.', { eliteGold: 12 }],
  ['wave-drum', 'Wave Drum', '◍', 'Raise-tide effects raise +1 more.', { raiseBonus: 1 }],
  ['quiet-oar', 'Quiet Oar', '⌁', 'Ebb effects lower tides by 1 more.', { ebbBonus: 1 }],
  ['ruby-buoy', 'Ruby Buoy', '◆', '+6 Max HP and heal 6 now.', { maxHp: 6, healNow: 6 }],
  ['ink-pot', 'Squid Ink Pot', '✒', 'Splash cards deal +2 to all foes.', { splashBonus: 2 }],
  ['brine-flask', 'Brine Flask', '⚗', 'Heal 3 HP at the start of each battle.', { healStart: 3 }],
  ['twin-sails', 'Twin Sails', '⛵', 'Gain +1 Energy every turn.', { energyPerTurn: 1 }],
  ['old-map', 'Old Map', '✧', 'Drafts offer a 4th card.', { draftExtra: 1 }],
  ['coral-ring', 'Coral Ring', '○', 'Start each battle with 4 Block.', { startBlock: 4 }],
  ['fog-horn', 'Fog Horn', '♩', 'Foes deal 1 less damage per attack.', { foeDamageCut: 1 }],
  ['golden-hook', 'Golden Hook', '⚓', 'Gain 40% more gold.', { goldBonus: 0.4 }],
  ['tide-clock', 'Tide Clock', '◷', 'Floods deal +6; backlash 1 more.', { floodDamage: 6, backlashCut: -1 }],
  ['paper-boat', 'Paper Boat', '△', 'Draw +2 cards on turn 1.', { firstDraw: 2 }],
  ['iron-rations', 'Iron Rations', '▤', 'Resting heals 12 more HP.', { restBonus: 12 }],
  ['storm-compass', 'Storm Compass', '✜', 'Damage cards deal +1; splash +1.', { damageBonus: 1, splashBonus: 1 }],
  ['mermaid-coin', 'Mermaid Coin', '◎', 'Heal 5 after battles; +15% gold.', { healAfter: 5, goldBonus: 0.15 }],
  ['leviathan-tooth', 'Leviathan Tooth', '▼', 'Damage cards deal +3.', { damageBonus: 3 }],
  ['drowned-crown', 'Drowned Crown', '♚', '+14 Max HP; start battles with 6 Block.', { maxHp: 14, startBlock: 6 }],
  ['last-page', 'The Last Page', '❦', 'Floods deal +8 and backlash is 2 less.', { floodDamage: 8, backlashCut: 2 }],
].map(([id, name, icon, text, hooks]) => ({ id, name, icon, text, hooks }));

export function relicTotals(ownedIds) {
  const totals = {};
  for (const relic of RELICS) {
    if (!ownedIds.includes(relic.id)) continue;
    for (const [key, value] of Object.entries(relic.hooks)) totals[key] = (totals[key] || 0) + value;
  }
  return totals;
}

export function randomRelic(rng, ownedIds) {
  const pool = RELICS.filter((relic) => !ownedIds.includes(relic.id));
  return pool.length ? pool[Math.floor(rng() * pool.length)] : null;
}

// 24 harbour events: a scene, then two priced choices the run really pays or gains.
export const EVENTS = [
  ['The Toll Bridge', 'A gull in a waistcoat demands the harbour toll.', [['Pay 20 gold', { gold: -20 }], ['Swim under it (−6 HP)', { hp: -6 }]]],
  ['Bottled Storm', 'A bottle hums with bottled lightning.', [['Open it (+1 relic, −5 HP)', { relic: 1, hp: -5 }], ['Sell it (+35 gold)', { gold: 35 }]]],
  ['The Soup Kitchen', 'Kelp soup, free to sailors with stories.', [['Eat and rest (+14 HP)', { hp: 14 }], ['Tell a tall tale (+25 gold)', { gold: 25 }]]],
  ['Sunken Shrine', 'Coins glint in a drowned shrine.', [['Dive for them (+45 gold, −8 HP)', { gold: 45, hp: -8 }], ['Leave an offering (−10 gold, +8 HP)', { gold: -10, hp: 8 }]]],
  ['Card Sharp', 'A crab shuffles three shells and your fate.', [['Bet 25 gold', { gamble: 25 }], ['Walk away', {}]]],
  ['The Lighthouse Keeper', 'She has not slept in nine years.', [['Take her shift (+10 HP, −15 gold)', { hp: 10, gold: -15 }], ['Buy lamp oil lore (+1 card)', { card: 1 }]]],
  ['Drifting Library', 'Books float in waterproof crates.', [['Study a tide table (+1 card)', { card: 1 }], ['Dry out and rest (+10 HP)', { hp: 10 }]]],
  ['The Ferryman', 'He rows only for the interesting.', [['Pay 30 gold', { gold: -30, card: 1 }], ['Row yourself (−7 HP)', { hp: -7 }]]],
  ['Pearl Divers', 'They surface laughing, hands full.', [['Trade rations (+30 gold)', { gold: 30 }], ['Dive with them (+1 relic, −9 HP)', { relic: 1, hp: -9 }]]],
  ['The Broken Dam', 'Water worries at a cracked dam.', [['Patch it (+6 HP, +20 gold)', { hp: 6, gold: 20 }], ['Let it sing (−5 HP, +1 card)', { hp: -5, card: 1 }]]],
  ['Singing Buoy', 'The buoy sings your name, almost right.', [['Listen (+1 card)', { card: 1 }], ['Answer in harmony (+18 gold)', { gold: 18 }]]],
  ['The Night Market', 'Lanterns, dice, and second-hand luck.', [['Buy a mystery box (−30 gold, +1 relic)', { gold: -30, relic: 1 }], ['Window-shop (+6 HP)', { hp: 6 }]]],
  ['Ghost Fleet', 'Silent ships cross the moon.', [['Board one (+50 gold, −10 HP)', { gold: 50, hp: -10 }], ['Salute and sail on (+8 HP)', { hp: 8 }]]],
  ['The Tide Surgeon', 'She stitches sails and sailors alike.', [['Surgery (−25 gold, +20 HP)', { gold: -25, hp: 20 }], ['Bandages only (+8 HP)', { hp: 8 }]]],
  ['Wreck of the Auditor', 'Ledgers spill from a broken hull.', [['Read the last page (+1 card)', { card: 1 }], ['Loot the strongbox (+40 gold)', { gold: 40 }]]],
  ['The Kelp Maze', 'Green walls, shifting with the tide.', [['Push through (−6 HP, +1 relic)', { hp: -6, relic: 1 }], ['Wait for low water (+10 HP)', { hp: 10 }]]],
  ['Storm Auction', 'Bidding on a captured thunderhead.', [['Bid 35 gold (+1 relic)', { gold: -35, relic: 1 }], ['Sell your umbrella (+22 gold)', { gold: 22 }]]],
  ['The Quiet Chapel', 'Candles burn underwater here.', [['Pray (+12 HP)', { hp: 12 }], ['Confess a debt (−20 gold, +1 card)', { gold: -20, card: 1 }]]],
  ['Crab Parliament', 'The crabs debate your toll, sideways.', [['Address them (+28 gold)', { gold: 28 }], ['Bribe the speaker (−15 gold, +1 card)', { gold: -15, card: 1 }]]],
  ['The Mirror Pool', 'Your reflection plays a card you do not own.', [['Take it (+1 card, −4 HP)', { card: 1, hp: -4 }], ['Break the surface (+14 HP)', { hp: 14 }]]],
  ['Anchor Graveyard', 'A hundred anchors, one still warm.', [['Haul it up (+1 relic, −7 HP)', { relic: 1, hp: -7 }], ['Sell scrap (+26 gold)', { gold: 26 }]]],
  ['The Fog Market', 'Prices change when unobserved.', [['Buy quickly (−20 gold, +1 card)', { gold: -20, card: 1 }], ['Haggle (+16 gold)', { gold: 16 }]]],
  ['Whale Song', 'A whale surfaces beside the boat, curious.', [['Ride a while (+16 HP)', { hp: 16 }], ['Trade songs (+1 card)', { card: 1 }]]],
  ['The Last Lighthouse', 'Its lamp points down, into the deep.', [['Descend (−8 HP, +1 relic)', { hp: -8, relic: 1 }], ['Turn back (+10 HP, +10 gold)', { hp: 10, gold: 10 }]]],
].map(([title, scene, choices]) => ({ title, scene, choices: choices.map(([label, effect]) => ({ label, effect })) }));

// Counted density for the title screen: floors, rooms, relics and events as built.
export function campaignTotals() {
  return { floors: FLOOR_NAMES.length, rooms: FLOOR_NAMES.length * 12, relics: RELICS.length, events: EVENTS.length };
}
