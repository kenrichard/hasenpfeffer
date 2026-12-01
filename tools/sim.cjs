// Plays full computer-only games on every deck and checks they finish.
// Run: node tools/sim.cjs [games per deck, default 12]. Bids play hands out, so it takes a minute or two.
const HP = require('./engine.cjs');
const GAMES = +process.argv[2] || 12;
let bad = 0;
for (const deck of ['J4', '32', '48', '64']) {
  let hands = 0, made = 0, hoss = 0;
  for (let seed = 1; seed <= GAMES; seed++) {
    const g = HP.newGame({ deck }, seed); HP.startHand(g);
    let guard = 0;
    while (g.phase !== 'gameOver' && guard++ < 200000) {
      if (g.phase === 'handOver') { hands++; if (g.result.made) made++; if (g.result.hawsey) hoss++; HP.nextHand(g); continue; }
      const a = HP.pendingAuto(g, () => false, () => 'normal', 0);
      if (!a) throw new Error(`stuck in ${g.phase} (deck ${deck}, seed ${seed})`);
      a.run();
    }
    if (g.phase !== 'gameOver') { bad++; console.log(`game did not finish: deck ${deck}, seed ${seed}, scores ${g.scores}`); }
  }
  console.log(`${deck.padEnd(3)} ${hands} hands, bids made ${Math.round(100 * made / hands)}%, hoss ${hoss}`);
}
process.exit(bad ? 1 : 0);
