// Combat engine for Ashfall Pact.
// Pure-ish state machine: main.js creates a combat, calls its methods,
// and re-renders after each call. Sounds and screen updates happen via
// the onEvent callback so this file never touches the DOM.

import { CARD_DEFS } from './cards.js';
import { rollIntent } from './enemies.js';
import { drawCards as drawIntoHand } from './deck.js';
import { hasRelic } from './relics.js';
import { sfx } from './audio.js';

export function createCombat(run, enemyList, rng, onEvent) {
  const emit = (type, data) => { if (onEvent) onEvent(type, data); };
  const combat = {
    run, rng, enemies: enemyList,
    player: {
      hp: run.hp, maxHp: run.maxHp, block: 0,
      status: { weak: 0, vulnerable: 0, strength: 0 },
      powers: {},
    },
    piles: null,
    energy: 0, maxEnergy: 3, turn: 0,
    selected: 0, over: false, won: false, log: '',
    goldEarned: 0, kills: 0,
  };

  // ---- piles ----
  const deckCopy = run.deck.map((c) => ({ ...c }));
  combat.piles = { draw: deckCopy, discard: [], hand: [], exhaust: [] };
  // shuffle draw pile with the run rng
  for (let i = combat.piles.draw.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [combat.piles.draw[i], combat.piles.draw[j]] = [combat.piles.draw[j], combat.piles.draw[i]];
  }

  combat.enemiesAlive = () => combat.enemies.filter((e) => e.hp > 0);

  combat.applyStatus = (target, status, n) => {
    if (status === 'burn' && target === combat.player) return; // player never burns
    if (status === 'burn' && hasRelic(run, 'cinder_core')) n += 2;
    target.status[status] = (target.status[status] || 0) + n;
  };

  combat.gainBlock = (target, n) => { target.block += n; };

  combat.heal = (target, n) => {
    target.hp = Math.min(target.maxHp, target.hp + n);
    if (target === combat.player) run.hp = target.hp;
  };

  combat.dealDamage = (target, raw, ignoreBlock = false) => {
    let dmg = raw;
    if (target === combat.player) {
      if (combat.player.status.weak > 0) dmg = Math.max(0, Math.floor(dmg * 0.75));
    } else {
      // attacker is the player
      if (combat.player.status.strength > 0) dmg += combat.player.status.strength;
      if (hasRelic(run, 'whetstone')) dmg += 1;
      if (target.status.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
    }
    if (!ignoreBlock && target.block > 0) {
      const blocked = Math.min(target.block, dmg);
      target.block -= blocked;
      dmg -= blocked;
    }
    target.hp -= dmg;
    if (target === combat.player) run.hp = target.hp;
    return dmg;
  };

  combat.gainEnergy = (n) => { combat.energy = Math.min(combat.maxEnergy + 2, combat.energy + n); };

  combat.drawCards = (n) => {
    drawIntoHand(combat.piles, n);
    sfx.draw();
  };

  combat.addPower = (id, value) => {
    combat.player.powers[id] = (combat.player.powers[id] || 0) + value;
  };

  combat.setLog = (text) => { combat.log = text; emit('log', text); };

  // ---- turn flow ----
  combat.beginTurn = () => {
    combat.turn += 1;
    combat.player.block = 0;
    combat.maxEnergy = 3 + (combat.player.powers.blood_pact ? 1 : 0);
    combat.energy = combat.maxEnergy + (combat.turn === 1 && hasRelic(run, 'ember_charm') ? 1 : 0);
    const drawN = 5 + (combat.turn === 1 && hasRelic(run, 'swift_boots') ? 1 : 0);
    // powers at turn start
    if (combat.player.powers.ember_heart) {
      for (const e of combat.enemiesAlive()) combat.applyStatus(e, 'burn', combat.player.powers.ember_heart);
    }
    if (combat.player.powers.stone_skin) combat.gainBlock(combat.player, combat.player.powers.stone_skin);
    if (combat.player.powers.blood_pact) {
      combat.player.hp -= combat.player.powers.blood_pact;
      run.hp = combat.player.hp;
      combat.setLog(`Blood Pact drains ${combat.player.powers.blood_pact} HP.`);
    }
    combat.drawCards(drawN);
    if (combat.selected >= combat.enemiesAlive().length) combat.selected = 0;
    if (combat.player.hp <= 0) combat.endCombat(false);
  };

  combat.playCard = (handIndex) => {
    if (combat.over) return false;
    const card = combat.piles.hand[handIndex];
    if (!card) return false;
    const def = CARD_DEFS[card.id];
    if (combat.energy < def.cost) { combat.setLog('Not enough energy.'); return false; }
    const alive = combat.enemiesAlive();
    if (alive.length === 0) return false;
    if (combat.selected >= alive.length) combat.selected = 0;
    const target = alive[combat.selected];
    combat.energy -= def.cost;
    combat.piles.hand.splice(handIndex, 1);
    const ctx = {
      dealDamage: combat.dealDamage, gainBlock: combat.gainBlock,
      applyStatus: combat.applyStatus, heal: combat.heal,
      gainEnergy: combat.gainEnergy, drawCards: combat.drawCards,
      addPower: combat.addPower, enemiesAlive: combat.enemiesAlive,
      player: combat.player, target, upgraded: card.upgraded,
    };
    if (def.type === 'attack') sfx.attack();
    else if (def.type === 'power') sfx.relic();
    else sfx.playCard();
    def.play(ctx, combat);
    if (def.type === 'power') {
      combat.piles.exhaust.push(card);
      combat.setLog(`${def.name} takes hold.`);
    } else {
      combat.piles.discard.push(card);
      combat.setLog(`${def.name} played.`);
    }
    // deaths
    for (const e of combat.enemies) {
      if (e.hp <= 0 && !e.dead) {
        e.dead = true; e.hp = 0;
        combat.kills += 1;
        if (hasRelic(run, 'bloodstone')) combat.heal(combat.player, 2);
        sfx.enemyDie();
        combat.setLog(`${e.name} is destroyed!`);
      }
    }
    if (combat.enemiesAlive().length === 0) { combat.endCombat(true); return true; }
    if (combat.selected >= combat.enemiesAlive().length) combat.selected = 0;
    return true;
  };

  combat.endTurn = () => {
    if (combat.over) return;
    // discard hand
    combat.piles.discard.push(...combat.piles.hand);
    combat.piles.hand = [];
    combat.enemyPhase();
    if (!combat.over) combat.beginTurn();
  };

  combat.enemyPhase = () => {
    for (const e of combat.enemiesAlive()) {
      // burn ticks at the start of the enemy's action
      if (e.status.burn > 0) {
        const burnDmg = e.status.burn;
        e.hp -= burnDmg;
        sfx.burn();
        combat.setLog(`${e.name} burns for ${burnDmg}.`);
        e.status.burn = Math.max(0, e.status.burn - 1);
        if (e.hp <= 0) {
          e.hp = 0; e.dead = true; combat.kills += 1;
          if (hasRelic(run, 'bloodstone')) combat.heal(combat.player, 2);
          sfx.enemyDie();
          combat.setLog(`${e.name} burns to ash!`);
          continue;
        }
      }
      const intent = e.intent;
      if (!intent) continue;
      e.block = 0; // enemy block from last turn fades as it acts
      if (intent.kind === 'attack') {
        const dmg = intent.value + (e.status.strength || 0);
        const dealt = combat.dealDamage(combat.player, dmg); // dealDamage applies Weak
        sfx.hurt();
        combat.setLog(`${e.name} strikes for ${dealt}.`);
        if (hasRelic(run, 'thorn_mail') && dealt > 0) {
          e.hp -= 3;
          if (e.hp <= 0) { e.hp = 0; e.dead = true; combat.kills += 1; combat.setLog(`${e.name} dies on your thorns!`); }
        }
      } else if (intent.kind === 'block') {
        e.block += intent.value;
        combat.setLog(`${e.name} raises ${intent.value} Block.`);
      } else if (intent.kind === 'buff') {
        e.status.strength = (e.status.strength || 0) + intent.value;
        combat.setLog(`${e.name} gains ${intent.value} Strength.`);
      } else if (intent.kind === 'debuff') {
        combat.applyStatus(combat.player, intent.debuff, intent.value);
        combat.setLog(`${e.name} inflicts ${intent.value} ${intent.debuff}.`);
      }
      // status decay on the enemy
      if (e.status.weak > 0) e.status.weak -= 1;
      if (e.status.vulnerable > 0) e.status.vulnerable -= 1;
      if (combat.player.hp <= 0) { combat.endCombat(false); return; }
    }
    if (combat.enemiesAlive().length === 0) { combat.endCombat(true); return; }
    // roll next intents
    for (const e of combat.enemiesAlive()) rollIntent(e, rng);
    // player status decay
    if (combat.player.status.weak > 0) combat.player.status.weak -= 1;
    if (combat.player.status.vulnerable > 0) combat.player.status.vulnerable -= 1;
  };

  combat.endCombat = (won) => {
    combat.over = true;
    combat.won = won;
    combat.piles.discard.push(...combat.piles.hand);
    combat.piles.hand = [];
    if (won) {
      const base = combat.enemies.some((e) => e.elite) ? 55 : combat.enemies.some((e) => e.boss) ? 90 : 30;
      combat.goldEarned = base + Math.floor(rng() * 15);
      run.gold += combat.goldEarned;
      if (hasRelic(run, 'phoenix_feather')) combat.heal(combat.player, 8);
      sfx.victory();
    } else {
      sfx.defeat();
    }
    emit('combatEnd', { won });
  };

  // roll opening intents and start turn 1
  for (const e of combat.enemies) rollIntent(e, rng);
  combat.beginTurn();
  return combat;
}
