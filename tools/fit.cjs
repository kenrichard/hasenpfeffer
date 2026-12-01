// Fits the hand estimator for a deck to real results: deals random hands, plays each one out with
// seat 0 as bidder in a few trump suits (all four seats play like the Normal computer), then fits
// team tricks = base + sum(weight x feature) by least squares.
// Run: node tools/fit.cjs [deals] [deck]
const HP = require('./engine.cjs');
const DEALS = +process.argv[2] || 3000, DECK = process.argv[3] || 'J4';
const FEATURES = ['right', 'left', 'trumpA', 'trumpK', 'trumpQ', 'extraLen', 'sideAce1', 'sideAce2', 'sideKingA', 'sideKing', 'void', 'single'];
function features(hand, trump, s, d) {
  const isT = (c) => HP.isTrump(c, trump, s);
  const tr = hand.filter(isT), n = tr.length, f = Object.fromEntries(FEATURES.map((k) => [k, 0]));
  tr.forEach((c) => { if (s.bowers && c.r === 'J') f[c.s === trump ? 'right' : 'left']++; else if (c.r === 'A') f.trumpA++; else if (c.r === 'K') f.trumpK++; else if (c.r === 'Q') f.trumpQ++; });
  f.extraLen = Math.max(0, n - (d.hand / 4 + 1));
  for (const su of HP.SUITS) {
    if (su === trump) continue;
    const cs = hand.filter((c) => !isT(c) && c.s === su), a = cs.filter((c) => c.r === 'A').length, k = cs.filter((c) => c.r === 'K').length;
    if (a) f.sideAce1++; if (a > 1) f.sideAce2++;
    if (k) f[a ? 'sideKingA' : 'sideKing']++;
    if (!cs.length && n >= 3) f.void++; else if (cs.length === 1 && n >= 4) f.single++;
  }
  return f;
}
function playOut(seed, trump) {
  const g = HP.newGame({ deck: DECK }, seed); HP.startHand(g);
  const hand0 = g.hands[0].slice();
  g.bidder = 0; g.high = { seat: 0, value: g.d.minBid + 1 }; g.contract = g.d.minBid + 1; g.hawsey = false; g.double = false; g.stuck = false; g.phase = 'trump';
  HP.declareTrump(g, trump);
  let guard = 0;
  while (g.phase !== 'handOver' && g.phase !== 'gameOver' && guard++ < 600) {
    if (g.phase === 'discard') { HP.discard(g, HP.aiDiscard(g, 0).ids); continue; }
    HP.pendingAuto(g, () => false, () => 'normal', 0).run();
  }
  return { hand: hand0, s: g.s, d: g.d, tricks: g.tricks[0] };
}
// least squares with a small ridge term, by Gaussian elimination
function fit(X, y) {
  const k = X[0].length, A = Array.from({ length: k }, () => new Array(k + 1).fill(0));
  X.forEach((x, r) => { for (let i = 0; i < k; i++) { for (let j = 0; j < k; j++) A[i][j] += x[i] * x[j]; A[i][k] += x[i] * y[r]; } });
  for (let i = 1; i < k; i++) A[i][i] += 1e-3 * X.length;
  for (let c = 0; c < k; c++) { let p = c; for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; for (let r = 0; r < k; r++) { if (r === c) continue; const m = A[r][c] / A[c][c]; for (let j = c; j <= k; j++) A[r][j] -= m * A[c][j]; } }
  return A.map((row, i) => row[k] / row[i]);
}
const rows = [], t0 = Date.now();
for (let i = 0; i < DEALS; i++) {
  // the best suit by the current estimator, plus one other at random, so the fit sees both
  const g = HP.newGame({ deck: DECK }, 50000 + i); HP.startHand(g);
  const best = HP.SUITS.slice().sort((a, b) => HP.estTricks(g.hands[0], b, g.s, g.d) - HP.estTricks(g.hands[0], a, g.s, g.d))[0];
  const other = HP.SUITS.filter((x) => x !== best)[i % 3];
  for (const su of [best, other]) { const r = playOut(50000 + i, su); rows.push({ f: features(r.hand, su, r.s, r.d), y: r.tricks, old: HP.estTricks(r.hand, su, r.s, r.d) }); }
}
const split = Math.floor(rows.length * 0.8), train = rows.slice(0, split), test = rows.slice(split);
const X = (rs) => rs.map((r) => [1].concat(FEATURES.map((k) => r.f[k])));
const w = fit(X(train), train.map((r) => r.y));
const pred = (r) => w[0] + FEATURES.reduce((a, k, i) => a + w[i + 1] * r.f[k], 0);
const corr = (a, b) => { const n = a.length, ma = a.reduce((x, y) => x + y) / n, mb = b.reduce((x, y) => x + y) / n; let sab = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return sab / Math.sqrt(sa * sb); };
console.log(`${rows.length} play-outs in ${((Date.now() - t0) / 1000).toFixed(0)}s (deck ${DECK})`);
console.log('base (partner + kitty + everything else):', w[0].toFixed(2));
FEATURES.forEach((k, i) => console.log(k.padEnd(10), w[i + 1].toFixed(3)));
console.log('held-out correlation with real tricks: new', corr(test.map(pred), test.map((r) => r.y)).toFixed(3), '| old estimator', corr(test.map((r) => r.old), test.map((r) => r.y)).toFixed(3));
console.log(JSON.stringify({ base: +w[0].toFixed(3), w: Object.fromEntries(FEATURES.map((k, i) => [k, +w[i + 1].toFixed(3)])) }));
