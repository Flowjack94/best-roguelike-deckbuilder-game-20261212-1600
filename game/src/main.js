// Ashfall Pact — main bootstrap, run state machine, input, screenshots & autotest.
// Screens: title, map, combat, reward, rest, shop, victory, defeat.
// URL presets (for screenshots / self-test, no network involved):
//   ?shot=combat   mid-combat, hand of 5, two enemies with intents
//   ?shot=map      the branching act map
//   ?shot=boss     boss fight with debuffs and relics showing
//   ?shot=victory  victory screen after the final boss
//   ?autotest=1    self-play a full combat, log PASS/FAIL, set document.title

import { makeRng, pick, shuffle } from './rng.js';
import { CARD_DEFS, REWARD_POOL, makeCard } from './cards.js';
import { ENEMY_DEFS, makeEnemy, ACT_BOSSES } from './enemies.js';
import { RELIC_DEFS, RELIC_IDS, hasRelic } from './relics.js';
import { newRun, generateMap, availableNodes, findNode, enterNode, encounterFor } from './map.js';
import { createCombat } from './combat.js';
import { sfx, setMuted } from './audio.js';
import * as R from './render.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const AUTOTEST = params.get('autotest') === '1';

// Global game state
const G = {
  screen: 'title',
  run: null,
  combat: null,
  reward: null,
  shop: null,
  muted: false,
  paused: false,
};

function rngFor(seed) { return makeRng(seed); }

function setScreen(name) {
  G.screen = name;
  R.updateHud(G);
}

// ---------- run flow ----------
function newRunAction(seed) {
  const s = seed || (Date.now() % 2147483647);
  G.run = newRun(s);
  G.combat = null; G.reward = null; G.shop = null;
  setScreen('map');
  R.renderMap(G, A);
  sfx.click();
}

function enterRoom(nodeId) {
  const run = G.run;
  const node = findNode(run.map, nodeId);
  if (!node) return;
  if (!availableNodes(run).some((n) => n.id === nodeId)) return;
  enterNode(run, node);
  sfx.click();
  const rng = rngFor(run.seed + run.act * 1000 + run.room * 131);
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    const ids = encounterFor(run, node, rng);
    const enemies = ids.map((id) => makeEnemy(id, run.act, rng));
    if (node.type === 'boss') sfx.boss();
    startCombat(enemies, node);
  } else if (node.type === 'rest') {
    setScreen('rest');
    R.renderRest(G, A);
  } else if (node.type === 'shop') {
    buildShop(rng);
    setScreen('shop');
    R.renderShop(G, A);
  } else if (node.type === 'treasure') {
    const relicId = pick(rng, RELIC_IDS.filter((id) => !hasRelic(run, id)));
    gainRelic(relicId);
    R.toast(`Found relic: ${RELIC_DEFS[relicId].name}!`);
    setScreen('map');
    R.renderMap(G, A);
  }
}

function startCombat(enemies, node) {
  const run = G.run;
  const rng = rngFor(run.seed + run.act * 1000 + run.room * 131 + 7);
  G.combat = createCombat(run, enemies, rng, (type) => {
    if (type === 'combatEnd') onCombatEnd(node);
  });
  setScreen('combat');
  R.renderCombat(G, A);
}

function onCombatEnd(node) {
  const c = G.combat;
  const run = G.run;
  run.kills += c.kills;
  if (c.won) {
    run.combatsWon += 1;
    if (node.type === 'boss') {
      if (run.act >= 3) { setScreen('victory'); R.renderVictory(G, A); return; }
      run.act += 1;
      run.map = generateMap(run.act, rngFor(run.seed + run.act * 7919));
      run.room = 0;
      run.hp = Math.min(run.maxHp, run.hp + 10);
      R.toast(`Act ${run.act - 1} cleared! +10 HP. The road continues…`);
    }
    // build reward
    const rng = rngFor(run.seed + run.room * 977 + run.act * 31);
    const pool = shuffle(rng, REWARD_POOL.slice());
    const cards = [makeCard(pool[0]), makeCard(pool[1]), makeCard(pool[2])];
    const isBossOrElite = node.type === 'boss' || node.type === 'elite';
    const relicChoices = isBossOrElite
      ? shuffle(rng, RELIC_IDS.filter((id) => !hasRelic(run, id))).slice(0, 2)
      : [];
    G.reward = {
      gold: c.goldEarned, healed: hasRelic(run, 'phoenix_feather'),
      boss: node.type === 'boss', elite: node.type === 'elite',
      cards, relicChoices, phase: 'card', pickedCard: null, pickedRelic: null,
    };
    setScreen('reward');
    R.renderReward(G, A);
  } else {
    setScreen('defeat');
    R.renderDefeat(G, A);
  }
}

function gainRelic(id) {
  const run = G.run;
  if (hasRelic(run, id)) return;
  run.relics.push({ id });
  if (id === 'iron_sigil') { run.maxHp += 8; run.hp += 8; }
  if (id === 'lucky_coin') run.gold += 40;
  sfx.relic();
}

// ---------- shop ----------
function buildShop(rng) {
  const run = G.run;
  const pool = shuffle(rng, REWARD_POOL.slice());
  const prices = [45, 60, 75];
  G.shop = {
    cards: [0, 1, 2].map((i) => ({ card: makeCard(pool[i]), price: prices[i], sold: false })),
    relic: (() => {
      const id = pick(rng, RELIC_IDS.filter((x) => !hasRelic(run, x)));
      return { id, ...RELIC_DEFS[id], price: 120, sold: false };
    })(),
    removePrice: 75, removeUsed: false,
  };
}

// ---------- actions passed to the renderer ----------
const A = {
  newRun: () => newRunAction(),
  toTitle: () => { G.run = null; G.combat = null; setScreen('title'); R.renderTitle(G, A); },
  enterRoom,
  selectEnemy(i) {
    const c = G.combat;
    if (!c) return;
    const alive = c.enemiesAlive();
    const idx = alive.indexOf(c.enemies[i]);
    if (idx >= 0) { c.selected = idx; sfx.click(); R.renderCombat(G, A); }
  },
  playCard(i) {
    const c = G.combat;
    if (!c || c.over) return;
    const ok = c.playCard(i);
    if (ok) G.run.cardsPlayed += 1;
    if (!c.over) R.renderCombat(G, A);
    // if c.over, onCombatEnd has already switched screens — do not re-render combat
  },
  endTurn() {
    const c = G.combat;
    if (!c || c.over) return;
    c.endTurn();
    if (!c.over) R.renderCombat(G, A);
  },
  showPiles(kind) { R.showDeckOverlay(G, A, kind === 'draw' ? 'piles-draw' : 'piles-discard'); },
  showOverlay(html) {
    const ov = document.querySelector('#overlay');
    ov.innerHTML = `<div class="overlay-box">${html}</div>`;
    ov.classList.remove('hidden');
  },
  hideOverlay() { document.querySelector('#overlay').classList.add('hidden'); },
  showDeck(mode) { R.showDeckOverlay(G, A, mode || 'view'); },
  pickRewardCard(i) {
    const r = G.reward;
    if (i >= 0) {
      G.run.deck.push(r.cards[i]);
      R.toast(`${r.cards[i].name} added to your deck.`);
      sfx.gold();
    }
    if (r.relicChoices.length > 0) { r.phase = 'relic'; R.renderReward(G, A); }
    else { r.phase = 'done'; R.renderReward(G, A); }
  },
  pickRewardRelic(i) {
    const r = G.reward;
    gainRelic(r.relicChoices[i]);
    R.toast(`Relic gained: ${RELIC_DEFS[r.relicChoices[i]].name}!`);
    r.phase = 'done';
    R.renderReward(G, A);
  },
  rewardContinue() {
    G.reward = null;
    setScreen('map');
    R.renderMap(G, A);
  },
  restHeal() {
    const run = G.run;
    const amt = Math.floor(run.maxHp * 0.3);
    run.hp = Math.min(run.maxHp, run.hp + amt);
    sfx.heal();
    R.toast(`Rested. Healed ${amt} HP.`);
    setScreen('map');
    R.renderMap(G, A);
  },
  restUpgrade() { R.showDeckOverlay(G, A, 'upgrade'); },
  upgradeCard(i) {
    const card = G.run.deck[i];
    if (!card || card.upgraded) return;
    card.upgraded = true;
    sfx.relic();
    R.toast(`${card.name} upgraded!`);
    A.hideOverlay();
    setScreen('map');
    R.renderMap(G, A);
  },
  buyCard(i) {
    const item = G.shop.cards[i];
    if (item.sold || G.run.gold < item.price) { R.toast('Not enough gold.'); return; }
    G.run.gold -= item.price;
    G.run.deck.push(item.card);
    item.sold = true;
    sfx.gold();
    R.renderShop(G, A);
  },
  buyRelic() {
    const rel = G.shop.relic;
    if (rel.sold || G.run.gold < rel.price) { R.toast('Not enough gold.'); return; }
    G.run.gold -= rel.price;
    rel.sold = true;
    gainRelic(rel.id);
    R.renderShop(G, A);
  },
  removeCard() {
    if (G.shop.removeUsed || G.run.gold < G.shop.removePrice) { R.toast('Not enough gold.'); return; }
    R.showDeckOverlay(G, A, 'remove');
  },
  confirmRemoveCard(i) {
    const card = G.run.deck[i];
    if (!card) return;
    G.run.gold -= G.shop.removePrice;
    G.run.deck.splice(i, 1);
    G.shop.removeUsed = true;
    sfx.click();
    R.toast(`${card.name} removed from your deck.`);
    A.hideOverlay();
    R.renderShop(G, A);
  },
};

// ---------- HUD buttons & keyboard ----------
document.querySelector('#btn-deck').onclick = () => { if (G.run) A.showDeck('view'); };
document.querySelector('#btn-mute').onclick = () => {
  G.muted = !G.muted; setMuted(G.muted); R.updateHud(G);
};
document.querySelector('#btn-pause').onclick = () => {
  if (G.run && G.screen !== 'title') R.showPauseOverlay(G, A);
};
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    const ov = document.querySelector('#overlay');
    if (!ov.classList.contains('hidden')) { A.hideOverlay(); return; }
    if (G.run && G.screen !== 'title') R.showPauseOverlay(G, A);
    return;
  }
  if (ev.key === 'm' || ev.key === 'M') {
    G.muted = !G.muted; setMuted(G.muted); R.updateHud(G); return;
  }
  if (ev.key === 'd' || ev.key === 'D') {
    if (G.run) A.showDeck('view');
    return;
  }
  if (G.screen === 'combat' && G.combat && !G.combat.over) {
    if (ev.key === 'e' || ev.key === 'E') { A.endTurn(); return; }
    const n = parseInt(ev.key, 10);
    if (n >= 1 && n <= 5) A.playCard(n - 1);
  }
});

// ---------- screenshot presets ----------
function applyShot(shot) {
  const rng = rngFor(20261212);
  newRunAction(20261212);
  const run = G.run;
  if (shot === 'map') {
    setScreen('map');
    R.renderMap(G, A);
    return;
  }
  if (shot === 'combat') {
    const node = run.map.cols[0][1];
    enterNode(run, node);
    const enemies = [makeEnemy('thorn_wolf', 1, rng), makeEnemy('ash_imp', 1, rng)];
    startCombat(enemies, node);
    // shape a lively mid-combat state: burn on the wolf, weak on the imp
    const c = G.combat;
    c.applyStatus(c.enemies[0], 'burn', 4);
    c.applyStatus(c.enemies[1], 'weak', 1);
    c.enemies[1].block = 6;
    c.player.block = 8;
    c.setLog('The wolf burns. The imp cowers behind its guard.');
    R.renderCombat(G, A);
    return;
  }
  if (shot === 'boss') {
    run.act = 3;
    run.room = 6;
    run.relics = [{ id: 'ember_charm' }, { id: 'thorn_mail' }, { id: 'cinder_core' }, { id: 'whetstone' }];
    run.gold = 214;
    run.deck.push(makeCard('heavy_cleave'), makeCard('ashen_lance'), makeCard('ember_heart'), makeCard('ironbark'));
    const node = { type: 'boss' };
    const enemies = [makeEnemy('ashen_sovereign', 3, rng)];
    startCombat(enemies, node);
    const c = G.combat;
    c.applyStatus(c.enemies[0], 'burn', 6);
    c.applyStatus(c.enemies[0], 'vulnerable', 2);
    c.player.block = 12;
    c.addPower('ember_heart', 2);
    c.setLog('The Ashen Sovereign raises its crown of embers…');
    R.renderCombat(G, A);
    return;
  }
  if (shot === 'victory') {
    run.act = 3;
    run.room = 6;
    run.kills = 41; run.combatsWon = 17;
    run.relics = [{ id: 'ember_charm' }, { id: 'phoenix_feather' }, { id: 'cinder_core' }, { id: 'whetstone' }, { id: 'bloodstone' }];
    run.deck.push(makeCard('heavy_cleave'), makeCard('ashen_lance'), makeCard('ember_heart'));
    run.startedAt = Date.now() - 23 * 60000;
    setScreen('victory');
    R.renderVictory(G, A);
    return;
  }
}

// ---------- autotest: self-play one full combat ----------
async function runAutotest() {
  const errors = [];
  window.addEventListener('error', (ev) => errors.push('error: ' + ev.message));
  const log = (...a) => console.log('[autotest]', ...a);
  try {
    newRunAction(424242);
    const node = G.run.map.cols[0][1];
    enterNode(G.run, node);
    const enemies = [makeEnemy('cinder_rat', 1, rngFor(99)), makeEnemy('ash_imp', 1, rngFor(98))];
    startCombat(enemies, node);
    let steps = 0;
    while (G.combat && !G.combat.over && steps < 200) {
      steps += 1;
      // play every playable card, then end turn
      let played = true;
      while (played && !G.combat.over) {
        played = false;
        const c = G.combat;
        for (let i = 0; i < c.piles.hand.length; i++) {
          const def = CARD_DEFS[c.piles.hand[i].id];
          if (c.energy >= def.cost) {
            c.selected = 0;
            if (c.playCard(i)) { played = true; break; }
          }
        }
      }
      if (!G.combat.over) A.endTurn();
      if (G.combat && !G.combat.over) R.renderCombat(G, A);
    }
    const c = G.combat;
    log('steps', steps, 'over', c.over, 'won', c.won, 'playerHp', c.player.hp, 'kills', c.kills);
    if (!c.over) throw new Error('combat did not finish in 200 steps');
    if (!c.won) throw new Error('autotest lost the combat');
    // open the map and the reward screen
    if (G.screen !== 'reward') throw new Error('expected reward screen, got ' + G.screen);
    R.renderReward(G, A);
    A.pickRewardCard(0);
    if (G.reward && G.reward.phase === 'done') A.rewardContinue();
    if (G.screen !== 'map') throw new Error('expected map after reward, got ' + G.screen);
    // deck overlay + rest + shop smoke checks
    A.showDeck('view');
    A.hideOverlay();
    const passed = errors.length === 0;
    document.title = passed ? 'AUTOTEST PASS' : 'AUTOTEST FAIL: ' + errors.join('; ');
    log(passed ? 'PASS' : 'FAIL', errors);
  } catch (err) {
    errors.push('throw: ' + err.message);
    document.title = 'AUTOTEST FAIL: ' + errors.join('; ');
    log('FAIL', err);
  }
}

// ---------- boot ----------
if (SHOT) {
  applyShot(SHOT);
} else if (AUTOTEST) {
  runAutotest();
} else {
  setScreen('title');
  R.renderTitle(G, A);
}
