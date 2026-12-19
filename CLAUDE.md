# Hasenpfeffer

The Pennsylvania Dutch double-deck euchre game: you and a partner against two computer players,
with bidding, hoss / double hoss, bars, a kitty, a coach and two levels of computer players.
Solo only: you and a computer partner against two computer players.

Started in Claude Duet and moved here on 2026-11-22. The source was the claude.ai artifact
https://claude.ai/artifact/SBwdpEKMBHpjePLvpWzVon (version of 2026-11-21).

## Files

- `index.html`: the whole game in one page. The first `<script>` is the engine (pure game logic
  and computer players); it exports through `module.exports` when loaded in Node, so the tools
  can reuse it. The second script is the browser client.

## Rules

The game plays **only Ken's family's rules**: four decks of J, Q, K, A (64 cards), 15 each, 15
tricks, 4 in the kitty, game to 64. Bars on. The high bidder calls trump, then takes the kitty
and puts 4 down. Bids 9 to 11; hoss (partner passes 2 and sits out, worth 30) and double hoss (no
cards from partner, worth 60); a failed hoss loses its full value. Everyone passes: the dealer is
stuck at 8. The high bidder leads. The other team scores its tricks. All of it is the `RULES`
constant in the engine (`g.d`); there are no settings, and the code has no branches for other
rules. Ken decided this on 2026-12-04 so the code could be simpler: don't add rule options back.

Computer players come in two levels, picked on the **Game** screen (`hp.level`): `normal` plays
the rule-based `aiPlay`, `strong` plays out likely deals before each card (`aiPlayHard`). Bids and
trump calls play the hand out at both levels. Switching level doesn't need a new game.

If you change bidding or play, run `node tools/sim.cjs` and check that games finish.

## Words

The family calls the bowers **bars** (right bar, left bar). Use "bar" in everything the player
sees.

## No giveaways at the table

Ken asked (2026-12-19) to have to think for himself: during play the cards that follow suit aren't
highlighted, the others aren't dimmed, and bars aren't labeled in the hand or on the table. The
status line says who led which card, not the suit to follow. The hand is sorted by printed suit, so
the left bar isn't sitting with the trumps. Tapping a card that doesn't follow suit is refused with
the reason (`wrongPlay`), naming the left bar when that's the catch. Tip, Tutorial, coach notes and
the recap still name the bars. Don't add hints back to the hand or table.

## Learning features

Ken uses the game to get better. Everything about how the game helps him lives in the **Learn**
screen (header button), saved as `hp.learn` (`LEARN`, defaults in `LEARN_DEFAULTS`), separate from
the game rules, so changing it never restarts the game. All of it is in the solo controller.

- **Coach** (`coach`: strict / big / off). Right after each of Ken's choices it says if it wasn't
  the best, and why. Card plays: every distinct legal card is played out over 80 sampled deals of
  the unseen cards (`HP.compareCards`), scored as tricks + 4 x chance of making the bid (or setting
  it on defence); a mistake when the best beats his card by 0.15 (strict shows it; big shows only
  gaps of 0.6 and up). A suspected mistake is played out again on 160 more deals first. The deals
  are seeded from the position (`HP.posSeed`), so the same position always gets the same verdict.
  A card that can't win the trick is compared only as the lowest card of its suit; throwing a
  higher one is a "small thing" note.
  **The why, not percentages** (decided 2026-12-04): each note names a principle (`PRINCIPLES`, about
  15 rules of thumb such as "Pull trump when your side has the bid", "Can't win the trick? Play your
  lowest", "Don't beat your partner's winning card"), chosen by `principleFor()` from the two cards
  and the position, with the facts from this hand that make it apply (who showed out and when, what
  is still out, who was winning). Then the story from `HP.story`: the same deals played both ways,
  and the trick where the two lines usually part ("after J♣, Amos takes this trick with A♦; after
  Q♥, you take it"), plus how often that swing changes the bid's outcome. When no principle fits,
  the story is the explanation. The numbers are folded under "Show the numbers".
  Tip for card plays uses the same cached play-out (`judgeCards`, `playTip`), so Tip and coach never
  disagree, and its reason is the principle. While the check runs nothing shows. Bids, trump calls
  and discards are compared with the tip. "Would anyone notice?" (`coachNotice`) covers simple
  cases only. It's an estimate using the Normal computer's play, not a solved game.
- **Recap after every hand** (Ken asked for it always on): the result screen is slide 1 of a deck;
  then one slide per choice that wasn't the best, oldest first, each showing the board at that
  moment (trick so far with seats, his hand with the played card in red and the better one in gold,
  trick number, trump, contract, tricks so far) and the same why as the coach note; last, "What to
  work on", a tally by principle for the hand and the game (`g.tally`). Every choice is judged even
  with the coach off (`e.verdict` in `g.log`). Back/Next, arrow keys or swipe; "Deal next hand" is
  on every slide.
- **Bid practice** (`bidGuess`). On a bid, Tip asks for Ken's bid first, then shows the tip with
  `HP.bidBreakdown`: each suit's average team tricks, the chance of making each bid, and what the
  cards are worth (fitted values).

## How the computer bids

Numbered bids and trump calls come from playing the hand out (`bidSim`): 60 random deals of the
cards the bidder can't see, each played out with every suit as trump by four Normal computers,
seeded from the game so the same hand always gets the same answer (cached in `g.simCache`;
about 0.1 s). The bid is the highest number the team makes at least `d.ai.make` of the time:
0.7, from `tools/tune_make.cjs` (one team at each level against 0.75, 200 games
each: 0.65 to 0.7 scored best; 0.8 and up lost clearly). Hoss
and double hoss still use the old hand estimator (`estTricks`) and thresholds.

Why: the old estimator valued a left bar almost like a right bar and chose diamonds (3 left bars,
8 trumps) over hearts (3 right bars, 5 trumps) for a hand Ken asked about; played out, hearts
was better. `tools/fit.cjs` fits card values to 40,000 played hands; a right bar is worth
about 0.99 tricks, a left bar 0.59, trump A/K/Q about 0.4 each, a side ace 0.24, and partner plus
kitty about 6.3. Those values (`RULES.worth`) only explain the bid in the breakdown; the
decision is the play-out.
- **Tip** (under the table): the hint for the current choice, cleared when you act.
- **Count** (under the table): what's still out with the count-down that got there; pauses the
  game. Count checks are counted.
- **Tutorial** (toggle under the table, `LEARN.tutorial`): the tip on every choice
  (`tutorialTips`) and call-outs, as a pair for the bars ("Bars: 3-4, say three-four"), when trump
  is called and when something being practiced happens (`callRight/Left/Trumps/Voids`). The
  trick waits for a tap while a call-out shows; a call-out replaces that trick's question. Ken's
  own bars are "already counted".
- **Keep-count questions** (`askOften`, `askRight/Left/Trumps/Voids`) pause the game and ask how
  many are still out, or who has shown out of a suit, after a trick with a bar or trump-in, or
  before Ken's lead. At most one per trick. A miss shows the count-down. After an answer the game
  moves on by itself (1.5 s right, 3 s miss or skip); tapping holds it. "Still out" means not yet
  seen by Ken (`HP.unseen`). The engine records who played each card (`playSeat`, `playTrick`)
  and when each player showed out (`voidAt`).
- **Help** opens with the counting tricks, then the rules. Bars don't get buried in the kitty
  (nobody discards one); they go unplayed only in a hoss sit-out hand or a set-aside kitty.
- The results screen also shows the coach tally, the bid guess and the keep-count score, and the
  last-10-hands rate (`hp.memstats`).

## Wide screens

On a landscape screen at least 900 x 560 (a laptop, an iPad, or a TV through AirPlay) the page
switches to a two-column layout: table on the left, tools, coach and buttons on the right, the
hand across the bottom, all larger. A second step at 1400 x 940 (a 1080p TV) scales up again.
Phones in landscape are too short and keep the phone layout. The right column is the `.side`
wrapper, which is `display: contents` on phones so it changes nothing there.

## Testing

`node tools/sim.cjs [games]` plays full computer games at both levels and checks they finish
(Normal takes seconds; Strong takes minutes). Run it after any engine or bidding change.
`tools/engine.cjs` loads the engine from `index.html` for these scripts. `.vercelignore` keeps `tools/` and this file off the site.

## Deploy

Live at https://hasenpfeffer.vercel.app (Vercel team "Ken Richard's projects", project
`hasenpfeffer`). The project is connected to the GitHub repo, so every push to `main` deploys to
production. No build step: Vercel serves the files as they are.

## State

Open `index.html` in a browser to play. Saved in localStorage: `hp.game`, `hp.level`, `hp.learn`,
`hp.memstats`. A game saved before the rules were fixed carries on only if it used the J–A
four-deck deck. Two-player mode was removed on 2026-12-04 (its server never came over from
Claude Duet).
