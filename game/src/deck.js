// Deck, draw pile, discard pile and hand helpers.

import { shuffle } from './rng.js';

export function newPiles(deck) {
  return { draw: shufflePile(deck.slice()), discard: [], hand: [], exhaust: [] };
}

export function shufflePile(cards) {
  const arr = cards.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Draw n cards into hand, reshuffling the discard pile when the draw pile runs out.
export function drawCards(piles, n, onReshuffle) {
  for (let i = 0; i < n; i++) {
    if (piles.draw.length === 0) {
      if (piles.discard.length === 0) break;
      piles.draw = shufflePile(piles.discard);
      piles.discard = [];
      if (onReshuffle) onReshuffle();
    }
    piles.hand.push(piles.draw.pop());
  }
}
