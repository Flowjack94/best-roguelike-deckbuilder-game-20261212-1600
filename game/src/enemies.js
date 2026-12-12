// Enemy definitions for Ashfall Pact.
// Intents: { kind: 'attack'|'block'|'buff'|'debuff'|'sleep', value }
// Each enemy picks a new intent each turn from its pattern table.
// hp scales with act: hp = base + actBonus * (act - 1).

export const ENEMY_DEFS = {
  cinder_rat: {
    id: 'cinder_rat', name: 'Cinder Rat', art: 'rat', color: '#c98a4b', elite: false,
    hp: 22, actBonus: 8,
    intents: [
      { kind: 'attack', value: 5, weight: 3 },
      { kind: 'attack', value: 7, weight: 2 },
      { kind: 'debuff', value: 1, weight: 1, debuff: 'weak' },
    ],
  },
  ash_imp: {
    id: 'ash_imp', name: 'Ash Imp', art: 'imp', color: '#e07a4d', elite: false,
    hp: 18, actBonus: 7,
    intents: [
      { kind: 'attack', value: 4, weight: 2 },
      { kind: 'attack', value: 6, weight: 2 },
      { kind: 'buff', value: 2, weight: 1, buff: 'strength' },
    ],
  },
  thorn_wolf: {
    id: 'thorn_wolf', name: 'Thorn Wolf', art: 'wolf', color: '#8a9a5b', elite: false,
    hp: 28, actBonus: 10,
    intents: [
      { kind: 'attack', value: 8, weight: 3 },
      { kind: 'attack', value: 11, weight: 1 },
      { kind: 'debuff', value: 1, weight: 1, debuff: 'vulnerable' },
    ],
  },
  ember_cultist: {
    id: 'ember_cultist', name: 'Ember Cultist', art: 'cultist', color: '#b48ce0', elite: false,
    hp: 26, actBonus: 9,
    intents: [
      { kind: 'attack', value: 6, weight: 2 },
      { kind: 'debuff', value: 2, weight: 1, debuff: 'vulnerable' },
      { kind: 'buff', value: 3, weight: 1, buff: 'strength' },
      { kind: 'block', value: 9, weight: 1 },
    ],
  },
  stone_golem: {
    id: 'stone_golem', name: 'Stone Golem', art: 'golem', color: '#9aa5ad', elite: false,
    hp: 38, actBonus: 14,
    intents: [
      { kind: 'attack', value: 9, weight: 2 },
      { kind: 'block', value: 12, weight: 2 },
      { kind: 'attack', value: 13, weight: 1 },
    ],
  },
  hollow_wraith: {
    id: 'hollow_wraith', name: 'Hollow Wraith', art: 'wraith', color: '#7fb3d5', elite: false,
    hp: 30, actBonus: 11,
    intents: [
      { kind: 'attack', value: 7, weight: 2 },
      { kind: 'debuff', value: 1, weight: 1, debuff: 'weak' },
      { kind: 'debuff', value: 1, weight: 1, debuff: 'vulnerable' },
      { kind: 'buff', value: 2, weight: 1, buff: 'strength' },
    ],
  },
  pyre_knight: {
    id: 'pyre_knight', name: 'Pyre Knight', art: 'knight', color: '#e05d4d', elite: true,
    hp: 62, actBonus: 18,
    intents: [
      { kind: 'attack', value: 11, weight: 2 },
      { kind: 'attack', value: 15, weight: 1 },
      { kind: 'block', value: 14, weight: 1 },
      { kind: 'buff', value: 3, weight: 1, buff: 'strength' },
    ],
  },
  cinder_matriarch: {
    id: 'cinder_matriarch', name: 'Cinder Matriarch', art: 'matriarch', color: '#ff7a2f', elite: false, boss: true,
    hp: 78, actBonus: 0,
    intents: [
      { kind: 'attack', value: 10, weight: 2 },
      { kind: 'attack', value: 14, weight: 1 },
      { kind: 'debuff', value: 2, weight: 1, debuff: 'vulnerable' },
      { kind: 'buff', value: 4, weight: 1, buff: 'strength' },
    ],
  },
  hollow_king: {
    id: 'hollow_king', name: 'Hollow King', art: 'king', color: '#7fb3d5', elite: false, boss: true,
    hp: 104, actBonus: 0,
    intents: [
      { kind: 'attack', value: 12, weight: 2 },
      { kind: 'attack', value: 18, weight: 1 },
      { kind: 'debuff', value: 2, weight: 1, debuff: 'weak' },
      { kind: 'block', value: 16, weight: 1 },
    ],
  },
  ashen_sovereign: {
    id: 'ashen_sovereign', name: 'The Ashen Sovereign', art: 'sovereign', color: '#e8b64c', elite: false, boss: true,
    hp: 132, actBonus: 0,
    intents: [
      { kind: 'attack', value: 13, weight: 2 },
      { kind: 'attack', value: 20, weight: 1 },
      { kind: 'debuff', value: 2, weight: 1, debuff: 'vulnerable' },
      { kind: 'buff', value: 5, weight: 1, buff: 'strength' },
      { kind: 'block', value: 18, weight: 1 },
    ],
  },
};

export const ACT_BOSSES = ['cinder_matriarch', 'hollow_king', 'ashen_sovereign'];
export const NORMAL_ENEMIES = ['cinder_rat', 'ash_imp', 'thorn_wolf', 'ember_cultist', 'stone_golem', 'hollow_wraith'];

export function makeEnemy(id, act, rng) {
  const def = ENEMY_DEFS[id];
  const hp = def.hp + (def.actBonus || 0) * (act - 1);
  return {
    id, name: def.name, art: def.art, color: def.color,
    elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, block: 0,
    status: { burn: 0, weak: 0, vulnerable: 0, strength: 0 },
    intent: null, lastIntentIdx: -1,
  };
}

// Pick an intent, avoiding repeating the same table row twice in a row.
export function rollIntent(enemy, rng) {
  const def = ENEMY_DEFS[enemy.id];
  const table = def.intents;
  let total = 0;
  for (const row of table) total += row.weight;
  let idx;
  do {
    let r = rng() * total;
    idx = 0;
    for (let i = 0; i < table.length; i++) {
      r -= table[i].weight;
      if (r <= 0) { idx = i; break; }
    }
  } while (table.length > 1 && idx === enemy.lastIntentIdx);
  enemy.lastIntentIdx = idx;
  const row = table[idx];
  enemy.intent = { kind: row.kind, value: row.value, debuff: row.debuff || null, buff: row.buff || null };
  return enemy.intent;
}

export function intentLabel(intent) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack': return '⚔ Attack';
    case 'block': return '⛨ Block';
    case 'buff': return '▲ Buff';
    case 'debuff': return '☠ Debuff';
    case 'sleep': return '… Resting';
    default: return intent.kind;
  }
}
