// Relic definitions for Ashfall Pact.
// Hooks are checked by combat.js / run.js: onTurnStart, onCombatEnd, onKill, etc.

export const RELIC_DEFS = {
  ember_charm: {
    id: 'ember_charm', name: 'Ember Charm', art: '◆',
    text: '+1 Energy on the first turn of every combat.',
  },
  phoenix_feather: {
    id: 'phoenix_feather', name: 'Phoenix Feather', art: '❦',
    text: 'Heal 8 HP after every combat.',
  },
  swift_boots: {
    id: 'swift_boots', name: 'Swift Boots', art: '➤',
    text: 'Draw 1 extra card on the first turn of every combat.',
  },
  iron_sigil: {
    id: 'iron_sigil', name: 'Iron Sigil', art: '⬢',
    text: 'Gain 8 Max HP when picked up.',
  },
  lucky_coin: {
    id: 'lucky_coin', name: 'Lucky Coin', art: '◉',
    text: 'Gain 40 Gold when picked up.',
  },
  thorn_mail: {
    id: 'thorn_mail', name: 'Thorn Mail', art: '✜',
    text: 'When an enemy attacks you, deal 3 damage back.',
  },
  cinder_core: {
    id: 'cinder_core', name: 'Cinder Core', art: '●',
    text: 'Your Burn applies +2 stacks.',
  },
  whetstone: {
    id: 'whetstone', name: 'Whetstone', art: '▲',
    text: 'Your attacks deal +1 damage.',
  },
  bloodstone: {
    id: 'bloodstone', name: 'Bloodstone', art: '♦',
    text: 'Heal 2 HP whenever you kill an enemy.',
  },
};

export const RELIC_IDS = Object.keys(RELIC_DEFS);

export function hasRelic(run, id) {
  return run.relics.some((r) => r.id === id);
}
