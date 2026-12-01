// How safe should the computer (and the tip) bid? One team bids the highest number it makes at
// least MAKE of the time, the other uses 0.75; plays full games and reports points per hand.
// Run: node tools/tune_make.cjs <make> <games> <seedOffset> [deck]
const fs = require('fs'), path = require('path'), vm = require('vm');
const [MAKE, GAMES, OFF, DECK] = [+process.argv[2], +process.argv[3] || 50, +process.argv[4] || 0, process.argv[5] || 'J4'];
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let src = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes('module.exports'));
const hook = 'g.d.ai.make + MAKE_JITTER';
if (!src.includes(hook)) throw new Error('hook not found');
src = src.replace(hook, '(MAKE_FOR(seat, g.d.ai.make)) + MAKE_JITTER');
let testTeam = 0;
const mod = { exports: {} };
vm.runInNewContext(src, { module: mod, Math, Date, JSON, Object, Array, Set, Error, String, Number, MAKE_FOR: (seat, dflt) => (seat % 2 === testTeam ? MAKE : 0.75) });
const HP = mod.exports;
let diff = 0, hands = 0, bids = 0, made = 0, wins = 0;
for (let i = 0; i < GAMES; i++) {
  testTeam = i % 2;
  const g = HP.newGame({ deck: DECK }, 9000 + OFF + i); HP.startHand(g);
  let guard = 0;
  while (g.phase !== 'gameOver' && guard++ < 400000) {
    if (g.phase === 'handOver') {
      const r = g.result; hands++;
      diff += r.pts[testTeam] - r.pts[1 - testTeam];
      if (HP.team(r.bidder) === testTeam) { bids++; if (r.made) made++; }
      HP.nextHand(g); continue;
    }
    HP.pendingAuto(g, () => false, () => 'normal', 0).run();
  }
  if (g.phase === 'gameOver' && g.winner === testTeam) wins++;
}
console.log(JSON.stringify({ make: MAKE, games: GAMES, hands, diff, bids, made, wins }));
