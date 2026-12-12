// Card definitions for Ashfall Pact.
// Every card is a plain data object; combat logic lives in combat.js.
// Statuses: burn (damage at start of the afflicted side's turn),
// vulnerable (takes +50% attack damage), weak (deals 25% less attack damage).

export const CARD_DEFS = {
  strike: {
    id: 'strike', name: 'Strike', type: 'attack', cost: 1, art: '⚔',
    text: 'Deal 6 damage.', upText: 'Deal 9 damage.',
    play: (c, s) => { c.dealDamage(c.target, 6 + (c.upgraded ? 3 : 0)); },
  },
  guard: {
    id: 'guard', name: 'Guard', type: 'skill', cost: 1, art: '⛨',
    text: 'Gain 6 Block.', upText: 'Gain 9 Block.',
    play: (c, s) => { c.gainBlock(c.player, 6 + (c.upgraded ? 3 : 0)); },
  },
  ember_slash: {
    id: 'ember_slash', name: 'Ember Slash', type: 'attack', cost: 1, art: '🔥',
    text: 'Deal 5 damage. Apply 3 Burn.', upText: 'Deal 7 damage. Apply 4 Burn.',
    play: (c, s) => {
      c.dealDamage(c.target, 5 + (c.upgraded ? 2 : 0));
      c.applyStatus(c.target, 'burn', 3 + (c.upgraded ? 1 : 0));
    },
  },
  cinder_volley: {
    id: 'cinder_volley', name: 'Cinder Volley', type: 'attack', cost: 2, art: '✦',
    text: 'Deal 4 damage twice.', upText: 'Deal 5 damage twice.',
    play: (c, s) => {
      const d = 4 + (c.upgraded ? 1 : 0);
      c.dealDamage(c.target, d); c.dealDamage(c.target, d);
    },
  },
  heavy_cleave: {
    id: 'heavy_cleave', name: 'Heavy Cleave', type: 'attack', cost: 2, art: '🪓',
    text: 'Deal 11 damage.', upText: 'Deal 15 damage.',
    play: (c, s) => { c.dealDamage(c.target, 11 + (c.upgraded ? 4 : 0)); },
  },
  frostbite: {
    id: 'frostbite', name: 'Frostbite', type: 'attack', cost: 1, art: '❄',
    text: 'Deal 4 damage. Apply 2 Weak.', upText: 'Deal 6 damage. Apply 2 Weak.',
    play: (c, s) => {
      c.dealDamage(c.target, 4 + (c.upgraded ? 2 : 0));
      c.applyStatus(c.target, 'weak', 2);
    },
  },
  blood_tithe: {
    id: 'blood_tithe', name: 'Blood Tithe', type: 'attack', cost: 0, art: '🩸',
    text: 'Deal 3 damage. Heal 2 HP if this kills the enemy.', upText: 'Deal 5 damage. Heal 3 HP if this kills.',
    play: (c, s) => {
      const before = c.target.hp;
      c.dealDamage(c.target, 3 + (c.upgraded ? 2 : 0));
      if (c.target.hp <= 0 && before > 0) c.heal(c.player, 2 + (c.upgraded ? 1 : 0));
    },
  },
  ashen_lance: {
    id: 'ashen_lance', name: 'Ashen Lance', type: 'attack', cost: 2, art: '➶',
    text: 'Deal 9 damage. +4 damage if the target is Burning.',
    upText: 'Deal 11 damage. +6 damage if the target is Burning.',
    play: (c, s) => {
      const bonus = (c.target.status.burn || 0) > 0 ? (c.upgraded ? 6 : 4) : 0;
      c.dealDamage(c.target, (c.upgraded ? 11 : 9) + bonus);
    },
  },
  piercing_shot: {
    id: 'piercing_shot', name: 'Piercing Shot', type: 'attack', cost: 1, art: '➹',
    text: 'Deal 7 damage. Ignores Block.', upText: 'Deal 10 damage. Ignores Block.',
    play: (c, s) => { c.dealDamage(c.target, 7 + (c.upgraded ? 3 : 0), true); },
  },
  ironbark: {
    id: 'ironbark', name: 'Ironbark', type: 'skill', cost: 2, art: '🌳',
    text: 'Gain 10 Block.', upText: 'Gain 14 Block.',
    play: (c, s) => { c.gainBlock(c.player, 10 + (c.upgraded ? 4 : 0)); },
  },
  kindle: {
    id: 'kindle', name: 'Kindle', type: 'skill', cost: 1, art: '🕯',
    text: 'Gain 2 Energy. Draw 1 card.', upText: 'Gain 2 Energy. Draw 2 cards.',
    play: (c, s) => { c.gainEnergy(2); c.drawCards(1 + (c.upgraded ? 1 : 0)); },
  },
  rally: {
    id: 'rally', name: 'Rally', type: 'skill', cost: 1, art: '⚑',
    text: 'Draw 2 cards.', upText: 'Draw 3 cards.',
    play: (c, s) => { c.drawCards(2 + (c.upgraded ? 1 : 0)); },
  },
  smoke_veil: {
    id: 'smoke_veil', name: 'Smoke Veil', type: 'skill', cost: 1, art: '☁',
    text: 'Gain 4 Block. Apply 1 Weak to ALL enemies.', upText: 'Gain 7 Block. Apply 1 Weak to ALL enemies.',
    play: (c, s) => {
      c.gainBlock(c.player, 4 + (c.upgraded ? 3 : 0));
      for (const e of c.enemiesAlive()) c.applyStatus(e, 'weak', 1);
    },
  },
  second_wind: {
    id: 'second_wind', name: 'Second Wind', type: 'skill', cost: 0, art: '🍃',
    text: 'Gain 3 Block. Draw 1 card.', upText: 'Gain 5 Block. Draw 1 card.',
    play: (c, s) => { c.gainBlock(c.player, 3 + (c.upgraded ? 2 : 0)); c.drawCards(1); },
  },
  ember_heart: {
    id: 'ember_heart', name: 'Ember Heart', type: 'power', cost: 2, art: '♥',
    text: 'At the start of your turn, apply 2 Burn to ALL enemies.',
    upText: 'At the start of your turn, apply 3 Burn to ALL enemies.',
    play: (c, s) => { c.addPower('ember_heart', c.upgraded ? 3 : 2); },
  },
  stone_skin: {
    id: 'stone_skin', name: 'Stone Skin', type: 'power', cost: 1, art: '🗿',
    text: 'At the start of your turn, gain 4 Block.', upText: 'At the start of your turn, gain 7 Block.',
    play: (c, s) => { c.addPower('stone_skin', c.upgraded ? 7 : 4); },
  },
  blood_pact: {
    id: 'blood_pact', name: 'Blood Pact', type: 'power', cost: 1, art: '♦',
    text: 'Gain 1 Energy every turn. Lose 3 HP at the start of your turn.',
    upText: 'Gain 1 Energy every turn. Lose 2 HP at the start of your turn.',
    play: (c, s) => { c.addPower('blood_pact', c.upgraded ? 2 : 3); },
  },
};

export const CARD_IDS = Object.keys(CARD_DEFS);

// Weighted reward pool: commons are the starter-ish cards, rares are the big ones.
export const REWARD_POOL = [
  'strike', 'guard', 'ember_slash', 'frostbite', 'second_wind', 'rally',
  'cinder_volley', 'heavy_cleave', 'ironbark', 'smoke_veil', 'kindle',
  'ashen_lance', 'piercing_shot', 'blood_tithe',
  'ember_heart', 'stone_skin', 'blood_pact',
];

export function makeCard(id, upgraded = false) {
  const def = CARD_DEFS[id];
  if (!def) throw new Error('unknown card ' + id);
  return { id, name: def.name, type: def.type, cost: def.cost, upgraded };
}

export function cardText(card) {
  const def = CARD_DEFS[card.id];
  return card.upgraded ? def.upText : def.text;
}

export function starterDeck() {
  return [
    makeCard('strike'), makeCard('strike'), makeCard('strike'), makeCard('strike'),
    makeCard('guard'), makeCard('guard'), makeCard('guard'), makeCard('guard'),
    makeCard('ember_slash'), makeCard('kindle'),
  ];
}
