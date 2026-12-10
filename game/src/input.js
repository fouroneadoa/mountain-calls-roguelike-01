// Keyboard input: the raw keys, in order. main.js interprets them — arrows /
// WASD / HJKL move and bump, '.' waits, 1-4 answer an encounter, Q arms gear
// (the next letter is the gear key), R eats a ration (+6 HP), N starts a new seed.
// Gear keys (K/R/L/B) double as movement keys, so they only count as gear
// while Q has armed them — that is why this file returns raw keys, not actions.
export function createInput(target) {
  const queue = [];
  function onKey(event) {
    const key = event.key;
    if (key === ' ' || key.startsWith('Arrow')) event.preventDefault();
    queue.push(key);
  }
  target.addEventListener('keydown', onKey);
  return {
    takeKeys() {
      return queue.splice(0, queue.length);
    },
  };
}

export const MOVE_KEYS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  K: [0, -1], J: [0, 1], H: [-1, 0], L: [1, 0],
};
