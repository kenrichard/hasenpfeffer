// Plays full computer-only games at both computer levels and checks they finish.
// Run: node tools/sim.cjs [games per level, default 12]. Bids play hands out, and Strong players play
// out every card, so Strong takes several minutes.
const HP = require('./engine.cjs');
const GAMES = +process.argv[2] || 12;
let bad = 0;
for (const level of ['normal', 'strong']) {
  let hands = 0, made = 0, hoss = 0;
  const t0 = Date.now();
  for (let seed = 1; seed <= GAMES; seed++) {
    const g = HP.newGame(seed); HP.startHand(g);
    let guard = 0;
    while (g.phase !== 'gameOver' && guard++ < 200000) {
      if (g.phase === 'handOver') { hands++; if (g.result.made) made++; if (g.result.hawsey) hoss++; HP.nextHand(g); continue; }
      const a = HP.pendingAuto(g, () => false, () => level, 30);
      if (!a) throw new Error(`stuck in ${g.phase} (${level}, seed ${seed})`);
      a.run();
    }
    if (g.phase !== 'gameOver') { bad++; console.log(`game did not finish: ${level}, seed ${seed}, scores ${g.scores}`); }
  }
  console.log(`${level.padEnd(6)} ${hands} hands, bids made ${Math.round(100 * made / hands)}%, hoss ${hoss}, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
process.exit(bad ? 1 : 0);
