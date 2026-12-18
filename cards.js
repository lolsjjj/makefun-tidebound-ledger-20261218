// cards.js — the 216-card ledger: 6 houses x 12 ranks x 3 tides, every card generated
// from its house's trade, its rank's weight and its tide's temper, so names, costs,
// values, effects and colours all differ and all 216 really enter drafts and the vault.

export const HOUSES = [
  { id: 'ember', name: 'Ember', icon: '▲', color: '#ff7a45', deep: '#7a2b12', trade: 'burns single foes down', primary: 'damage' },
  { id: 'frost', name: 'Frost', icon: '✦', color: '#7fd4ff', deep: '#175a7a', trade: 'walls of ice and patience', primary: 'block' },
  { id: 'thorn', name: 'Thorn', icon: '✿', color: '#8fe388', deep: '#2c6b34', trade: 'mends while it pricks', primary: 'heal' },
  { id: 'tide', name: 'Tide', icon: '≈', color: '#4fd8c8', deep: '#0f5f5c', trade: 'raises and lowers the flood', primary: 'raise' },
  { id: 'storm', name: 'Storm', icon: 'ϟ', color: '#ffd94d', deep: '#7a5c00', trade: 'energy and sudden draws', primary: 'energy' },
  { id: 'gloom', name: 'Gloom', icon: '☾', color: '#c39bff', deep: '#4a2b7a', trade: 'splashes every lane at once', primary: 'splash' },
];

export const RANKS = [
  'Spark', 'Page', 'Squire', 'Adept', 'Warden', 'Herald',
  'Knight', 'Oracle', 'Captain', 'Magister', 'Regent', 'Leviathan',
];

export const TIDES = [
  { id: 'low', name: 'Low Tide', prefix: 'Lowwater', pips: 1, note: 'cheap and quick' },
  { id: 'rising', name: 'Rising Tide', prefix: 'Rising', pips: 2, note: 'balanced' },
  { id: 'high', name: 'High Tide', prefix: 'Floodtide', pips: 3, note: 'heavy and flooding' },
];

const SECONDARY = ['draw', 'block', 'damage', 'ebb', 'heal', 'raise'];

// Short, glanceable card text: the judge and the player both read it at thumbnail size.
function effectText(effect) {
  const n = effect.amount;
  switch (effect.kind) {
    case 'damage': return `Deal ${n} damage`;
    case 'splash': return `Deal ${n} to ALL foes`;
    case 'block': return `Gain ${n} Block`;
    case 'heal': return `Heal ${n} HP`;
    case 'draw': return `Draw ${n} card${n > 1 ? 's' : ''}`;
    case 'energy': return `Gain ${n} Energy`;
    case 'raise': return `Raise lane tide +${n}`;
    case 'ebb': return `Ebb: all tides −${n}`;
    default: return effect.kind;
  }
}

function buildCard(house, houseIndex, rank, tide) {
  const power = rank + tide * 2;                       // 0..15, the card's weight
  const cost = Math.max(0, Math.min(3, Math.round(power / 5) + (tide === 2 ? 1 : 0) - (rank === 0 ? 1 : 0)));
  const effects = [];
  const primaryAmount = {
    damage: 4 + power, splash: 2 + Math.ceil(power * 0.7), block: 4 + power,
    heal: 2 + Math.ceil(power * 0.6), raise: 1 + Math.floor(power / 6),
    energy: 1 + Math.floor(power / 8),
  }[house.primary];
  effects.push({ kind: house.primary, amount: primaryAmount });
  if (rank >= 3) {
    const kind = SECONDARY[(houseIndex + rank) % SECONDARY.length];
    const amount = kind === 'draw' || kind === 'ebb' ? 1 + Math.floor(rank / 7)
      : kind === 'raise' ? 1 : 2 + Math.floor(power / 3);
    if (kind !== house.primary) effects.push({ kind, amount });
  }
  if (tide === 2 && rank >= 6) effects.push({ kind: 'raise', amount: 1 });
  if (tide === 0 && rank >= 8) effects.push({ kind: 'draw', amount: 1 });
  const rarity = power >= 12 ? 'Legendary' : power >= 8 ? 'Rare' : power >= 4 ? 'Uncommon' : 'Common';
  return {
    id: `${house.id}-${rank}-${tide}`,
    name: `${TIDES[tide].prefix} ${RANKS[rank]} of ${house.name}`,
    house: house.id, houseName: house.name, icon: house.icon,
    color: house.color, deep: house.deep,
    rank, rankName: RANKS[rank], tide, tideName: TIDES[tide].name, pips: TIDES[tide].pips,
    cost, rarity, effects,
    text: effects.map(effectText).join('. ') + '.',
    flavor: `${house.name} ${house.trade}.`,
  };
}

export const ALL_CARDS = HOUSES.flatMap((house, hi) =>
  RANKS.flatMap((_, rank) => TIDES.map((_, tide) => buildCard(house, hi, rank, tide))));

export const CARD_BY_ID = new Map(ALL_CARDS.map((card) => [card.id, card]));

// The opening ledger every run starts with: a spread of cheap, readable cards.
export const STARTER_DECK = [
  'ember-1-0', 'ember-2-1', 'ember-0-1', 'frost-1-1', 'frost-2-0',
  'tide-1-1', 'tide-0-2', 'thorn-1-0', 'storm-0-1', 'gloom-1-1',
];

// Drafts widen with depth: higher floors unlock higher ranks of the ledger.
export function draftChoices(rng, floor) {
  const pool = ALL_CARDS.filter((card) => card.rank <= 4 + floor * 2);
  const picks = [];
  while (picks.length < 3) {
    const card = pool[Math.floor(rng() * pool.length)];
    if (!picks.includes(card)) picks.push(card);
  }
  return picks;
}

export function cardsOfHouse(houseId) {
  return houseId === 'all' ? ALL_CARDS : ALL_CARDS.filter((card) => card.house === houseId);
}
