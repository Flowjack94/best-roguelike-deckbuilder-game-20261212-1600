// DOM rendering for Ashfall Pact. No game logic lives here —
// main.js owns state, this file only turns state into HTML.

import { CARD_DEFS, cardText } from './cards.js';
import { RELIC_DEFS } from './relics.js';
import { NODE_TYPES, availableNodes, findNode } from './map.js';
import { intentLabel } from './enemies.js';

const $ = (sel) => document.querySelector(sel);

export function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2200);
}

export function updateHud(G) {
  const hud = $('#hud');
  if (!G.run || G.screen === 'title') { hud.classList.add('hidden'); return; }
  hud.classList.remove('hidden');
  $('#hud-hp-num').textContent = `${Math.max(0, G.run.hp)}/${G.run.maxHp}`;
  $('#hud-gold-num').textContent = G.run.gold;
  $('#hud-floor-num').textContent = G.run.act;
  $('#hud-room-num').textContent = G.run.room;
  $('#hud-deck-count').textContent = G.run.deck.length;
  $('#btn-mute').textContent = G.muted ? 'Sound: Off' : 'Sound: On';
}

// ---------- enemy art (drawn shapes, no external assets) ----------
export function drawEnemyArt(canvas, art, color) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(0,0,0,.45)';
  ctx.lineWidth = 3;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(W / 2, H - 14, 52, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = color;
  const body = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  };
  const eye = (x, y, r, glow) => {
    ctx.fillStyle = glow || '#ffe9a8';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a0f08';
    ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color;
  };
  const horn = (x, y, dir) => {
    ctx.fillStyle = '#e8dcc4';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dir * 22, y - 26); ctx.lineTo(x + dir * 8, y - 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = color;
  };
  const cx = W / 2;
  switch (art) {
    case 'rat':
      body(cx, 96, 46, 40, 0);
      ctx.beginPath(); ctx.arc(cx, 52, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx - 20, 30, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 20, 30, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      eye(cx - 10, 50, 5); eye(cx + 10, 50, 5);
      ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 26, 62); ctx.lineTo(cx - 44, 66); ctx.moveTo(cx + 26, 62); ctx.lineTo(cx + 44, 66); ctx.stroke();
      break;
    case 'imp':
      horn(cx - 14, 44, -1); horn(cx + 14, 44, 1);
      body(cx, 92, 40, 44, 0);
      ctx.beginPath(); ctx.arc(cx, 48, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      eye(cx - 10, 46, 6, '#ff5d3a'); eye(cx + 10, 46, 6, '#ff5d3a');
      ctx.fillStyle = '#1a0f08';
      ctx.beginPath(); ctx.moveTo(cx - 10, 62); ctx.lineTo(cx + 10, 62); ctx.lineTo(cx, 70); ctx.closePath(); ctx.fill();
      break;
    case 'wolf':
      ctx.beginPath(); ctx.moveTo(cx - 26, 44); ctx.lineTo(cx - 34, 14); ctx.lineTo(cx - 8, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 26, 44); ctx.lineTo(cx + 34, 14); ctx.lineTo(cx + 8, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
      body(cx, 96, 44, 38, 0);
      ctx.beginPath(); ctx.arc(cx, 50, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d8d2c4';
      ctx.beginPath(); ctx.ellipse(cx, 66, 16, 10, 0, 0, Math.PI * 2); ctx.fill();
      eye(cx - 11, 46, 5, '#ffd23a'); eye(cx + 11, 46, 5, '#ffd23a');
      break;
    case 'cultist':
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.moveTo(cx - 34, 132); ctx.lineTo(cx, 34); ctx.lineTo(cx + 34, 132); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#241a12';
      ctx.beginPath(); ctx.arc(cx, 66, 13, 0, Math.PI * 2); ctx.fill();
      eye(cx - 5, 64, 3.5, '#ff5d3a'); eye(cx + 5, 64, 3.5, '#ff5d3a');
      break;
    case 'golem':
      ctx.fillRect(cx - 34, 66, 68, 66);
      ctx.strokeRect(cx - 34, 66, 68, 66);
      ctx.fillRect(cx - 14, 66, 28, 20); ctx.strokeRect(cx - 14, 66, 28, 20);
      ctx.beginPath(); ctx.arc(cx, 48, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      eye(cx - 8, 46, 4, '#7ec8ff'); eye(cx + 8, 46, 4, '#7ec8ff');
      ctx.fillStyle = '#3a3f45';
      ctx.beginPath(); ctx.moveTo(cx - 10, 56); ctx.lineTo(cx + 10, 56); ctx.lineTo(cx, 62); ctx.closePath(); ctx.fill();
      break;
    case 'wraith':
      ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.moveTo(cx - 30, 132); ctx.quadraticCurveTo(cx - 40, 60, cx, 34);
      ctx.quadraticCurveTo(cx + 40, 60, cx + 30, 132); ctx.quadraticCurveTo(cx + 12, 112, cx, 132);
      ctx.quadraticCurveTo(cx - 12, 112, cx - 30, 132); ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 1;
      eye(cx - 10, 62, 6, '#bfe8ff'); eye(cx + 10, 62, 6, '#bfe8ff');
      break;
    case 'knight':
      body(cx, 98, 42, 40, 0);
      ctx.beginPath(); ctx.arc(cx, 50, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8dcc4';
      ctx.fillRect(cx - 24, 34, 48, 8); ctx.strokeRect(cx - 24, 34, 48, 8);
      ctx.fillStyle = '#e05d4d';
      ctx.beginPath(); ctx.moveTo(cx, 34); ctx.lineTo(cx - 8, 14); ctx.lineTo(cx + 8, 14); ctx.closePath(); ctx.fill();
      eye(cx - 9, 52, 4, '#ff5d3a'); eye(cx + 9, 52, 4, '#ff5d3a');
      ctx.strokeStyle = '#e8dcc4'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx + 40, 80); ctx.lineTo(cx + 62, 44); ctx.stroke();
      break;
    case 'matriarch':
      horn(cx - 16, 46, -1); horn(cx + 16, 46, 1);
      body(cx, 94, 46, 42, 0);
      ctx.beginPath(); ctx.arc(cx, 50, 27, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      eye(cx - 10, 48, 6, '#ffd23a'); eye(cx + 10, 48, 6, '#ffd23a');
      ctx.fillStyle = '#7a1f10';
      ctx.beginPath(); ctx.moveTo(cx - 12, 62); ctx.lineTo(cx + 12, 62); ctx.lineTo(cx, 72); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff7a2f';
      ctx.beginPath(); ctx.arc(cx, 108, 8, 0, Math.PI * 2); ctx.fill();
      break;
    case 'king':
      body(cx, 96, 44, 40, 0);
      ctx.beginPath(); ctx.arc(cx, 50, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8b64c';
      ctx.beginPath(); ctx.moveTo(cx - 22, 34); ctx.lineTo(cx - 22, 18); ctx.lineTo(cx - 11, 28); ctx.lineTo(cx, 14);
      ctx.lineTo(cx + 11, 28); ctx.lineTo(cx + 22, 18); ctx.lineTo(cx + 22, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
      eye(cx - 10, 50, 5, '#bfe8ff'); eye(cx + 10, 50, 5, '#bfe8ff');
      break;
    case 'sovereign':
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.moveTo(cx - 36, 132); ctx.lineTo(cx, 28); ctx.lineTo(cx + 36, 132); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8b64c';
      ctx.beginPath(); ctx.moveTo(cx - 24, 40); ctx.lineTo(cx - 24, 20); ctx.lineTo(cx - 12, 32); ctx.lineTo(cx, 12);
      ctx.lineTo(cx + 12, 32); ctx.lineTo(cx + 24, 20); ctx.lineTo(cx + 24, 40); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#241a12';
      ctx.beginPath(); ctx.arc(cx, 66, 14, 0, Math.PI * 2); ctx.fill();
      eye(cx - 6, 64, 4, '#ff5d3a'); eye(cx + 6, 64, 4, '#ff5d3a');
      ctx.fillStyle = '#ff7a2f';
      ctx.beginPath(); ctx.arc(cx - 16, 104, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 16, 104, 6, 0, Math.PI * 2); ctx.fill();
      break;
    default:
      body(cx, 90, 40, 40, 0);
      eye(cx - 9, 48, 5); eye(cx + 9, 48, 5);
  }
}

// ---------- cards ----------
export function cardElement(card, opts = {}) {
  const def = CARD_DEFS[card.id];
  const el = document.createElement('div');
  el.className = `card card-${def.type}${card.upgraded ? ' upgraded' : ''}${opts.mini ? ' card-mini' : ''}`;
  el.innerHTML = `
    <div class="cost">${def.cost}</div>
    <div class="cname">${def.name}${card.upgraded ? '+' : ''}</div>
    <div class="ctype">${def.type}</div>
    <div class="cart">${def.art}</div>
    <div class="cdesc">${cardText(card)}</div>
    ${opts.key ? `<div class="ckey">${opts.key}</div>` : ''}`;
  return el;
}

function statusChips(status) {
  let html = '';
  if (status.burn > 0) html += `<span class="status-chip st-burn">Burn ${status.burn}</span>`;
  if (status.weak > 0) html += `<span class="status-chip st-weak">Weak ${status.weak}</span>`;
  if (status.vulnerable > 0) html += `<span class="status-chip st-vuln">Vulnerable ${status.vulnerable}</span>`;
  if (status.strength > 0) html += `<span class="status-chip st-strength">Strength ${status.strength}</span>`;
  return html;
}

function hpBar(hp, maxHp) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hp-bar"><div class="hp-fill" style="width:${pct}%"></div></div>
    <div class="hp-text">${Math.max(0, hp)} / ${maxHp}</div>`;
}

// ---------- screens ----------
export function renderTitle(G, A) {
  const s = $('#screen');
  s.innerHTML = `
  <div class="screen">
    <div class="title-art">✦ &nbsp; A ROGUELIKE DECKBUILDER &nbsp; ✦</div>
    <h1 class="title-embers">ASHFALL PACT</h1>
    <p class="sub">The ember road is burning. Build a deck from the ashes, forge pacts
    with strange relics, and cut your way through three acts to face the Ashen Sovereign.</p>
    <div class="menu-col">
      <button class="big-btn" id="btn-new-run">Begin the Run</button>
      <button class="small-btn" id="btn-how">How to Play</button>
    </div>
    <div class="stats-row">
      <div><b>3</b>Acts to conquer</div>
      <div><b>18</b>Unique cards</div>
      <div><b>10</b>Enemies &amp; bosses</div>
      <div><b>9</b>Relics to find</div>
    </div>
    <p class="kbd-hint">Mouse: click cards and rooms &nbsp;·&nbsp; <kbd>1</kbd>–<kbd>5</kbd> play cards &nbsp;·&nbsp;
    <kbd>E</kbd> end turn &nbsp;·&nbsp; <kbd>D</kbd> deck &nbsp;·&nbsp; <kbd>M</kbd> mute &nbsp;·&nbsp; <kbd>Esc</kbd> pause</p>
  </div>`;
  $('#btn-new-run').onclick = () => A.newRun();
  $('#btn-how').onclick = () => {
    A.showOverlay(`
      <h2>How to Play</h2>
      <p style="text-align:left;max-width:640px;margin:0 auto;line-height:1.7">
      <b>Goal:</b> clear all three acts and defeat the boss of Act 3.<br>
      <b>Combat:</b> you get 3 Energy each turn. Click a card (or press 1–5) to play it on the
      selected enemy. Block absorbs damage until your next turn. Burn hurts enemies at the
      start of their turn. Press <b>E</b> to end your turn and watch enemy intents resolve.<br>
      <b>Map:</b> click a glowing room to enter it. Fights give gold and a new card; elites
      and bosses drop relics. Rest sites heal you or upgrade a card; shops sell cards and relics.<br>
      <b>Deck:</b> press <b>D</b> anytime to inspect your deck.</p>
      <p><button class="big-btn" id="btn-how-close">Got it</button></p>`);
    $('#btn-how-close').onclick = () => A.hideOverlay();
  };
}

export function renderMap(G, A) {
  const run = G.run;
  const avail = availableNodes(run).map((n) => n.id);
  const W = 980, H = 430;
  const colX = (c) => 60 + (c * (W - 120)) / 5;
  const rowY = (r) => 70 + r * 145;
  let edges = '';
  for (const col of run.map.cols) for (const n of col) {
    for (const nid of n.next) {
      const t = findNode(run.map, nid);
      const done = n.done;
      edges += `<line x1="${colX(n.col)}" y1="${rowY(n.row)}" x2="${colX(t.col)}" y2="${rowY(t.row)}"
        stroke="${done ? '#7fc96b' : '#4a3a28'}" stroke-width="${done ? 3 : 2}"/>`;
    }
  }
  let nodes = '';
  for (const col of run.map.cols) for (const n of col) {
    const info = NODE_TYPES[n.type];
    const cls = ['map-node'];
    if (n.type === 'boss') cls.push('boss-node');
    if (avail.includes(n.id)) cls.push('available');
    if (run.map.current === n.id) cls.push('current');
    if (n.done) cls.push('done');
    nodes += `<button class="${cls.join(' ')}" data-node="${n.id}" ${avail.includes(n.id) ? '' : 'disabled'}
      style="left:${colX(n.col) - (n.type === 'boss' ? 39 : 32)}px;top:${rowY(n.row) - (n.type === 'boss' ? 39 : 32)}px"
      title="${info.label}">${info.icon}<span class="node-label">${info.label}</span></button>`;
  }
  const s = $('#screen');
  s.innerHTML = `
  <div class="screen">
    <h2>Act ${run.act} — The Ember Road</h2>
    <p class="sub">Choose your next room. Glowing rooms are within reach.</p>
    <div class="map-wrap" style="height:${H}px">
      <svg class="map-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${edges}</svg>
      ${nodes}
    </div>
    <div class="map-legend">
      <span>⚔ Fight</span><span>☠ Elite — drops a relic</span><span>▲ Rest — heal or upgrade</span>
      <span>◉ Shop</span><span>◆ Cache — free relic</span><span>♛ Boss</span>
    </div>
    ${run.relics.length ? `<p class="sub">Relics: ${run.relics.map((r) => `${RELIC_DEFS[r.id].art} ${RELIC_DEFS[r.id].name}`).join(' · ')}</p>` : ''}
  </div>`;
  s.querySelectorAll('.map-node.available').forEach((btn) => {
    btn.onclick = () => A.enterRoom(btn.dataset.node);
  });
}

export function renderCombat(G, A) {
  const c = G.combat;
  const run = G.run;
  const alive = c.enemiesAlive();
  const s = $('#screen');
  let enemiesHtml = '';
  c.enemies.forEach((e, i) => {
    const isAlive = e.hp > 0;
    const selIdx = alive.indexOf(e);
    const intent = isAlive && e.intent
      ? `<div class="intent">${intentLabel(e.intent)} <span class="intent-num">${e.intent.kind === 'attack' || e.intent.kind === 'block' ? e.intent.value : ''}</span></div>`
      : '<div class="intent" style="visibility:hidden">—</div>';
    enemiesHtml += `
    <div class="enemy ${e.hp <= 0 ? 'dead' : ''} ${isAlive && selIdx === c.selected ? 'selected' : ''}" data-enemy="${i}">
      ${intent}
      <canvas width="150" height="150" style="width:132px;height:132px" data-art="${e.art}" data-color="${e.color}"></canvas>
      <div class="enemy-name">${e.name}${e.elite ? ' ★' : ''}${e.boss ? ' ♛' : ''}</div>
      ${e.block > 0 ? `<span class="block-chip">Block ${e.block}</span>` : ''}
      ${hpBar(e.hp, e.maxHp)}
      <div class="enemy-status">${statusChips(e.status)}</div>
    </div>`;
  });
  const powers = Object.keys(c.player.powers).map((p) => {
    const names = { ember_heart: 'Ember Heart', stone_skin: 'Stone Skin', blood_pact: 'Blood Pact' };
    return `<span class="status-chip st-strength">${names[p] || p} ${c.player.powers[p]}</span>`;
  }).join('');
  s.innerHTML = `
  <div class="screen" style="padding-top:6px">
    <div class="combat-top">
      <div class="player-plate">
        <div class="pname">Ashen Wanderer ${run.act >= 3 ? '· Act ' + run.act : ''}</div>
        ${hpBar(c.player.hp, c.player.maxHp)}
        ${c.player.block > 0 ? `<span class="block-chip">Block ${c.player.block}</span>` : ''}
        ${statusChips(c.player.status)}${powers}
        <div style="margin-top:6px;font-size:13px;color:var(--ink-dim)">Turn ${c.turn} · ${c.enemies.some((e) => e.boss) ? 'BOSS FIGHT' : c.enemies.some((e) => e.elite) ? 'ELITE FIGHT' : 'Combat'}</div>
      </div>
      <div>
        <div class="energy-orb" title="Energy">${c.energy}</div>
        <div class="energy-label">ENERGY</div>
      </div>
      <div style="text-align:right;min-width:250px">
        <div style="font-size:13px;color:var(--ink-dim)">Relics</div>
        <div style="margin-top:4px">${run.relics.length ? run.relics.map((r) => `<span title="${RELIC_DEFS[r.id].name}: ${RELIC_DEFS[r.id].text}" style="font-size:20px;margin-left:6px;cursor:help">${RELIC_DEFS[r.id].art}</span>`).join('') : '<span style="color:var(--ink-dim);font-size:13px">none yet</span>'}</div>
      </div>
    </div>
    <div class="enemies">${enemiesHtml}</div>
    <div class="combat-mid">
      <div class="piles">
        <div class="pile" id="pile-draw">Draw pile<b>${c.piles.draw.length}</b></div>
        <div class="pile" id="pile-discard">Discard<b>${c.piles.discard.length}</b></div>
      </div>
      <button class="end-turn-btn" id="btn-end-turn">End Turn (E)</button>
    </div>
    <div class="hand" id="hand"></div>
    <div class="log-line" id="combat-log">${c.log || 'Play a card, or end your turn.'}</div>
    <div class="hand-hint">Click a card to play it on the selected enemy · Click an enemy to target it · Keys 1–5 play cards</div>
  </div>`;
  s.querySelectorAll('.enemy canvas').forEach((cv) => drawEnemyArt(cv, cv.dataset.art, cv.dataset.color));
  s.querySelectorAll('.enemy').forEach((el) => {
    el.onclick = () => { A.selectEnemy(parseInt(el.dataset.enemy, 10)); };
  });
  const handEl = $('#hand');
  c.piles.hand.forEach((card, i) => {
    const def = CARD_DEFS[card.id];
    const el = cardElement(card, { key: String(i + 1) });
    if (c.energy < def.cost) el.classList.add('unplayable');
    else el.classList.add('playable');
    el.onclick = () => A.playCard(i);
    handEl.appendChild(el);
  });
  $('#btn-end-turn').onclick = () => A.endTurn();
  $('#pile-draw').onclick = () => A.showPiles('draw');
  $('#pile-discard').onclick = () => A.showPiles('discard');
}

export function renderReward(G, A) {
  const r = G.reward;
  const s = $('#screen');
  let inner = `<h2>${r.boss ? 'Boss Vanquished!' : r.elite ? 'Elite Defeated!' : 'Victory!'}</h2>
    <p class="sub">You earned <b style="color:var(--gold)">${r.gold} gold</b>${r.healed ? ' and recovered from your wounds' : ''}.
    Choose a card to add to your deck, or skip.</p>`;
  if (r.phase === 'card') {
    inner += '<div class="card-row" id="reward-cards"></div>';
    inner += `<button class="small-btn" id="btn-skip-card">Skip card</button>`;
  } else if (r.phase === 'relic') {
    inner += '<p class="sub">A relic hums in the ashes. Choose one.</p><div class="relic-row" id="reward-relics"></div>';
  } else {
    inner += `<button class="big-btn" id="btn-reward-continue">Continue to the Map</button>`;
  }
  s.innerHTML = `<div class="screen">${inner}</div>`;
  if (r.phase === 'card') {
    const row = $('#reward-cards');
    r.cards.forEach((card, i) => {
      const el = cardElement(card);
      el.onclick = () => A.pickRewardCard(i);
      row.appendChild(el);
    });
    $('#btn-skip-card').onclick = () => A.pickRewardCard(-1);
  } else if (r.phase === 'relic') {
    const row = $('#reward-relics');
    r.relicChoices.forEach((rel, i) => {
      const d = document.createElement('div');
      d.className = 'relic';
      d.innerHTML = `<div class="rname">${rel.art} ${rel.name}</div><div class="rdesc">${rel.text}</div>`;
      d.style.cursor = 'pointer';
      d.onclick = () => A.pickRewardRelic(i);
      row.appendChild(d);
    });
  } else {
    $('#btn-reward-continue').onclick = () => A.rewardContinue();
  }
}

export function renderRest(G, A) {
  const run = G.run;
  const healAmt = Math.floor(run.maxHp * 0.3);
  const s = $('#screen');
  s.innerHTML = `
  <div class="screen">
    <h2>Rest Site — Ashen Campfire</h2>
    <p class="sub">The fire crackles low. You have time for one thing before the road calls again.</p>
    <div>
      <button class="big-btn" id="btn-rest-heal">Rest — Heal ${healAmt} HP</button>
      <button class="big-btn" id="btn-rest-upgrade">Upgrade a Card</button>
    </div>
    <p class="kbd-hint">HP ${run.hp}/${run.maxHp} · Deck ${run.deck.length} cards</p>
  </div>`;
  $('#btn-rest-heal').onclick = () => A.restHeal();
  $('#btn-rest-upgrade').onclick = () => A.restUpgrade();
}

export function renderShop(G, A) {
  const shop = G.shop;
  const run = G.run;
  const s = $('#screen');
  let cardsHtml = '';
  shop.cards.forEach((item, i) => {
    cardsHtml += `<div class="shop-item ${item.sold ? 'sold' : ''}" data-shop-card="${i}"></div>`;
  });
  s.innerHTML = `
  <div class="screen">
    <h2>Shop — The Cinder Merchant</h2>
    <p class="sub">"Cards, relics, sharp things. Gold talks." — You have <b style="color:var(--gold)">${run.gold} gold</b>.</p>
    <div class="choice-grid" id="shop-cards">${cardsHtml}</div>
    <div class="relic-row">
      <div class="shop-item ${shop.relic.sold ? 'sold' : ''}" id="shop-relic">
        <div class="rname" style="color:var(--gold);font-size:16px">${shop.relic.art} ${shop.relic.name}</div>
        <div class="rdesc" style="font-size:13px;color:var(--ink-dim)">${shop.relic.text}</div>
        <div class="price">${shop.relic.sold ? 'SOLD' : shop.relic.price + ' gold'}</div>
      </div>
      <div class="shop-item" id="shop-remove">
        <div class="rname" style="color:var(--gold);font-size:16px">✕ Remove a Card</div>
        <div class="rdesc" style="font-size:13px;color:var(--ink-dim)">Remove one card from your deck forever.</div>
        <div class="price">${shop.removeUsed ? 'USED' : shop.removePrice + ' gold'}</div>
      </div>
    </div>
    <button class="big-btn" id="btn-leave-shop">Leave Shop</button>
  </div>`;
  shop.cards.forEach((item, i) => {
    const slot = s.querySelector(`[data-shop-card="${i}"]`);
    const el = cardElement(item.card, { mini: true });
    el.style.margin = '0 auto';
    slot.appendChild(el);
    const price = document.createElement('div');
    price.className = 'price';
    price.textContent = item.sold ? 'SOLD' : `${item.price} gold`;
    slot.appendChild(price);
    if (!item.sold) slot.onclick = () => A.buyCard(i);
  });
  const relicEl = $('#shop-relic');
  if (!shop.relic.sold) relicEl.onclick = () => A.buyRelic();
  const remEl = $('#shop-remove');
  if (!shop.removeUsed) remEl.onclick = () => A.removeCard();
}

export function renderVictory(G, A) {
  const run = G.run;
  const mins = Math.max(1, Math.round((Date.now() - run.startedAt) / 60000));
  const s = $('#screen');
  s.innerHTML = `
  <div class="screen">
    <h1 style="font-size:56px">VICTORY</h1>
    <p class="sub">The Ashen Sovereign crumbles. Dawn breaks over the ember road —
    and the pact is yours to keep.</p>
    <div class="victory-stats">
      <div><b>${run.act}</b>Acts cleared</div>
      <div><b>${run.kills}</b>Enemies slain</div>
      <div><b>${run.combatsWon}</b>Combats won</div>
      <div><b>${run.deck.length}</b>Cards in deck</div>
      <div><b>${mins} min</b>Run length</div>
    </div>
    ${run.relics.length ? `<p class="sub">Relics carried: ${run.relics.map((r) => RELIC_DEFS[r.id].name).join(', ')}</p>` : ''}
    <button class="big-btn" id="btn-again">Play Again</button>
    <button class="small-btn" id="btn-title">Title Screen</button>
  </div>`;
  $('#btn-again').onclick = () => A.newRun();
  $('#btn-title').onclick = () => A.toTitle();
}

export function renderDefeat(G, A) {
  const run = G.run;
  const s = $('#screen');
  s.innerHTML = `
  <div class="screen">
    <h1 style="font-size:56px;color:var(--red)">THE ROAD CLAIMS YOU</h1>
    <p class="sub">Your deck scatters into the ash. The pact waits for another wanderer.</p>
    <div class="defeat-stats">
      <div><b>${run.act}</b>Act reached</div>
      <div><b>${run.kills}</b>Enemies slain</div>
      <div><b>${run.combatsWon}</b>Combats won</div>
      <div><b>${run.deck.length}</b>Cards in deck</div>
    </div>
    <button class="big-btn" id="btn-again">Try Again</button>
    <button class="small-btn" id="btn-title">Title Screen</button>
  </div>`;
  $('#btn-again').onclick = () => A.newRun();
  $('#btn-title').onclick = () => A.toTitle();
}

// ---------- overlays ----------
export function showDeckOverlay(G, A, mode) {
  // mode: 'view' | 'upgrade' | 'remove' | 'piles-draw' | 'piles-discard'
  const ov = $('#overlay');
  let title = 'Your Deck';
  let cards = G.run.deck;
  if (mode === 'piles-draw') { title = 'Draw Pile'; cards = G.combat ? G.combat.piles.draw : []; }
  if (mode === 'piles-discard') { title = 'Discard Pile'; cards = G.combat ? G.combat.piles.discard : []; }
  if (mode === 'upgrade') title = 'Choose a card to upgrade';
  if (mode === 'remove') title = 'Choose a card to remove';
  ov.innerHTML = `<div class="overlay-box"><h2>${title}</h2><div class="deck-grid" id="deck-grid"></div>
    <p><button class="big-btn" id="btn-close-overlay">Close</button></p></div>`;
  const grid = $('#deck-grid');
  cards.forEach((card, i) => {
    const el = cardElement(card, { mini: true });
    if (mode === 'upgrade' || mode === 'remove') {
      el.style.cursor = 'pointer';
      el.onclick = () => {
        if (mode === 'upgrade') A.upgradeCard(i);
        else A.confirmRemoveCard(i);
      };
    }
    grid.appendChild(el);
  });
  if (cards.length === 0) grid.innerHTML = '<p style="color:var(--ink-dim)">Empty.</p>';
  ov.classList.remove('hidden');
  $('#btn-close-overlay').onclick = () => A.hideOverlay();
}

export function showPauseOverlay(G, A) {
  const ov = $('#overlay');
  ov.innerHTML = `<div class="overlay-box"><h2>Paused</h2>
    <p class="sub">The embers wait.</p>
    <p><button class="big-btn" id="btn-resume">Resume</button></p>
    <p><button class="small-btn" id="btn-restart-run">Restart Run</button>
    <button class="small-btn" id="btn-quit-title">Quit to Title</button></p></div>`;
  ov.classList.remove('hidden');
  $('#btn-resume').onclick = () => A.hideOverlay();
  $('#btn-restart-run').onclick = () => { A.hideOverlay(); A.newRun(); };
  $('#btn-quit-title').onclick = () => { A.hideOverlay(); A.toTitle(); };
}
