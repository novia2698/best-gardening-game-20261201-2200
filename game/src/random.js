// A tiny seeded random generator (mulberry32) so a screenshot seed always
// stages the same garden, and the live game can roll its own seed.
export function createRandom(seed) {
  let a = seed >>> 0;
  return {
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
  };
}

// The garden's seed can also come from the clock: one line so the boot code
// never reaches for Math.random directly.
export function randomSeed() {
  return (Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0;
}
