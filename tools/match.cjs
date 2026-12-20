// Plays this version of the game against an older one on identical deals, so a change to a rule of
// thumb can be judged: every deal is played twice with the teams swapped.
// Run: node tools/match.cjs [git ref, default main] [deals, default 1000] [first seed]
const { execFileSync } = require('child_process'), vm = require('vm'), path = require('path');
const NEW = require('./engine.cjs');
const [ref, N, S0] = [process.argv[2] || 'main', +process.argv[3] || 1000, +process.argv[4] || 1];
const html = execFileSync('git', ['show', `${ref}:index.html`], { cwd: path.join(__dirname, '..'), encoding: 'utf8', maxBuffer: 1e8 });
const src = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes('module.exports'));
const mod = { exports: {} };
vm.runInNewContext(src, { module: mod, Math, Date, JSON, Object, Array, Set, Error, String, Number });
const OLD = mod.exports, d = Object.assign({}, OLD.RULES, NEW.RULES);
function hand(seed, newTeam) {
  const g = NEW.newGame(seed); g.d = d; g.dealer = seed % 4; NEW.startHand(g);
  let k = 0;
  while (g.phase !== 'handOver' && g.phase !== 'gameOver') {
    if (k++ > 300) throw new Error('hand did not finish, seed ' + seed);
    const seat = g.phase === 'bid' ? g.bidTurn : g.phase === 'play' ? g.turn : g.phase === 'give' ? g.sitOut : g.bidder;
    (seat % 2 === newTeam ? NEW : OLD).pendingAuto(g, () => false, () => 'normal', 0).run();
  }
  return g.result;
}
const x = []; const bids = [[0, 0], [0, 0]];
for (let i = 0; i < N; i++) {
  let s = 0;
  for (const t of [0, 1]) { const r = hand(S0 + i, t); s += r.pts[t] - r.pts[1 - t]; const b = bids[r.bidder % 2 === t ? 0 : 1]; b[0]++; if (r.made) b[1]++; }
  x.push(s / 2);
}
const m = x.reduce((a, b) => a + b, 0) / N, se = Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / N / N);
console.log(`new against ${ref}: ${m >= 0 ? '+' : ''}${m.toFixed(2)} points a hand (± ${se.toFixed(2)}), ${N} deals each way; new won ${bids[0][0]} bids and made ${Math.round(100 * bids[0][1] / bids[0][0])}%, old won ${bids[1][0]} and made ${Math.round(100 * bids[1][1] / bids[1][0])}%`);
