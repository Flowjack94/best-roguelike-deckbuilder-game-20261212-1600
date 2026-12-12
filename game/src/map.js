// Act map generation and run state for Ashfall Pact.
// A run has 3 acts. Each act is a branching road of 6 columns of rooms
// plus a boss room at the end. Node types: combat, elite, rest, shop, treasure, boss.

import { makeRng, pick, shuffle } from './rng.js';
import { starterDeck } from './cards.js';

export const NODE_TYPES = {
  combat: { label: 'Fight', icon: '⚔' },
  elite: { label: 'Elite', icon: '☠' },
  rest: { label: 'Rest', icon: '▲' },
  shop: { label: 'Shop', icon: '◉' },
  treasure: { label: 'Cache', icon: '◆' },
  boss: { label: 'Boss', icon: '♛' },
};

const COLS = 6; // room columns per act (boss is column 6)
const ROWS = 3;

export function newRun(seed) {
  const run = {
    seed,
    act: 1, room: 0,
    hp: 70, maxHp: 70, gold: 99,
    deck: starterDeck(),
    relics: [],
    map: null, currentNode: null,
    kills: 0, combatsWon: 0, cardsPlayed: 0,
    startedAt: Date.now(),
  };
  run.map = generateMap(run.act, makeRng(seed + run.act * 7919));
  return run;
}

export function generateMap(act, rng) {
  // nodes[col][row] = { id, col, row, type, done, next: [ids] }
  const cols = [];
  for (let col = 0; col < COLS; col++) {
    const column = [];
    for (let row = 0; row < ROWS; row++) {
      let type;
      if (col === 0) type = 'combat';
      else if (col === COLS - 1) type = 'boss';
      else if (col === 2) type = pick(rng, ['rest', 'shop', 'treasure']);
      else if (col === 4) type = pick(rng, ['elite', 'rest', 'shop']);
      else type = pick(rng, ['combat', 'combat', 'elite', 'treasure']);
      column.push({ id: `c${col}r${row}`, col, row, type, done: false, next: [] });
    }
    cols.push(column);
  }
  // connect: each node links to 1-2 nodes in the next column within one row.
  for (let col = 0; col < COLS - 1; col++) {
    for (const node of cols[col]) {
      const targets = cols[col + 1].filter((n) => Math.abs(n.row - node.row) <= 1);
      const shuffled = shuffle(rng, targets.slice());
      const count = col === COLS - 2 ? 1 : (rng() < 0.5 ? 1 : 2);
      node.next = shuffled.slice(0, count).map((n) => n.id);
    }
    // every node in the next column must have at least one incoming edge
    for (const node of cols[col + 1]) {
      const hasIncoming = cols[col].some((n) => n.next.includes(node.id));
      if (!hasIncoming) {
        const nearest = cols[col].slice().sort((a, b) => Math.abs(a.row - node.row) - Math.abs(b.row - node.row))[0];
        if (!nearest.next.includes(node.id)) nearest.next.push(node.id);
      }
    }
  }
  return { act, cols, current: null };
}

export function availableNodes(run) {
  if (!run.map.current) return run.map.cols[0].slice();
  const cur = findNode(run.map, run.map.current);
  if (!cur) return [];
  return cur.next.map((id) => findNode(run.map, id)).filter(Boolean);
}

export function findNode(map, id) {
  for (const col of map.cols) for (const n of col) if (n.id === id) return n;
  return null;
}

export function enterNode(run, node) {
  node.done = true;
  run.map.current = node.id;
  run.room += 1;
  return node;
}

// Build the enemy group for a combat node in this act.
export function encounterFor(run, node, rng) {
  const act = run.act;
  const pool = ['cinder_rat', 'ash_imp', 'thorn_wolf', 'ember_cultist', 'stone_golem', 'hollow_wraith'];
  if (node.type === 'boss') {
    return [act === 1 ? 'cinder_matriarch' : act === 2 ? 'hollow_king' : 'ashen_sovereign'];
  }
  if (node.type === 'elite') return ['pyre_knight'];
  const count = act >= 3 ? 2 : (rng() < 0.45 ? 2 : 1);
  const ids = [];
  const shuffled = shuffle(rng, pool.slice());
  for (let i = 0; i < count; i++) ids.push(shuffled[i % shuffled.length]);
  // act 1 first fight is always a single rat, so the run opens gently
  if (run.room === 1 && act === 1) return ['cinder_rat'];
  return ids;
}
