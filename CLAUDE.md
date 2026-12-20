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

Computer players come in two levels, picked on the **Game** screen (`hp.level`): `normal` plays the
rules of thumb (`aiPlay`), `strong` plays out likely deals before each card (`aiPlayHard`). Both bid
by the count. Switching level doesn't need a new game.

If you change bidding or play, run `node tools/sim.cjs` and check that games finish.

## Words

The family calls the bowers **bars** (right bar, left bar). Use "bar" in everything the player
sees.

## No giveaways at the table

Ken asked (2026-12-19) to have to think for himself: during play the cards that follow suit aren't
highlighted, the others aren't dimmed, and bars aren't labeled in the hand or on the table. The
status line says who led which card, not the suit to follow. Once trump is called the
hand is sorted the way he holds it: trumps first, with the right bars then the left bars in front
(he asked for this on 2026-12-20). Bars still get no label. Tapping a card that doesn't follow suit is refused with
the reason (`wrongPlay`), naming the left bar when that's the catch. Tip, Tutorial, coach notes and
the recap still name the bars. Don't add hints back to the hand or table.

## Learning features

Ken uses the game to get better. Everything about how the game helps him lives in the **Learn**
screen (header button), saved as `hp.learn` (`LEARN`, defaults in `LEARN_DEFAULTS`), separate from
the game rules, so changing it never restarts the game. All of it is in the solo controller.

- **Rules of thumb** (`THUMB` in the engine, decided 2026-12-19). One short list drives everything:
  the computer's play and bids, Tip, the coach, the recap and the **Cheat sheet** (header button).
  Ken wants rules he can remember and card logic for why, so **never show percentages, averages or
  "does better for your team"**. Each rule has a title, a why and, if needed, when it stops applying.
- **Coach** (`coach`: strict / big / off). After each choice, compares Ken's card with the rule's card
  (`aiPlay`). It speaks only when both are true: 240 seeded play-outs (`HP.compareCards`) say the
  rule's card beats his by 0.15 (0.6 for "big"), and `whyNot()` can name a rule and the facts from this
  hand. No explanation, no call-out. A higher losing card thrown for nothing is a small note. Playing
  the tip's card is never flagged. Trump calls are compared by count; discards are flagged only for a
  trump or ace thrown, or a suit that could have been emptied. While the check runs nothing shows.
  "Would anyone notice?" (`coachNotice`) covers simple cases only.
- **Recap after every hand** (Ken asked for it always on): the result screen is slide 1 of a deck;
  then one slide per choice that wasn't the best, oldest first, each showing the board at that
  moment (trick so far with seats, his hand with the played card in red and the better one in gold,
  trick number, trump, contract, tricks so far) and the same why as the coach note; last, "What to
  work on", a tally by principle for the hand and the game (`g.tally`). Every choice is judged even
  with the coach off (`e.verdict` in `g.log`). Back/Next, arrow keys or swipe; "Deal next hand" is
  on every slide.
- **Bid practice** (`bidGuess`). On a bid, Tip asks for Ken's bid first, then shows the count.

## Where the rules of thumb came from

Measured 2026-12-19 on tens of thousands of deals, each played both ways with the teams swapped
(points a hand; Fable reviewed the list on separate deals):

- **Bid count**: 6, +1 a right bar, +½ any other trump, +½ for aces in two or more side suits, round
  down. It beat the earlier 60-deal simulation by about 0.2, so the simulation was removed. Lefts as a
  whole trick: -0.5. Bidding the whole count over partner instead of holding back: +0.3. Bidding only
  one over when not last: -0.8. Last to bid, one over is enough: you score tricks taken.
  Two suits tie: take the one with more trumps, not more right bars (+0.7 on tied hands).
- **Lead order**: aces in unled suits, bars nothing can beat, other aces, then a low trump (4+ trumps)
  or a low side card. Fresh aces and bars are about equal for first place; putting *all* aces before
  bars costs 0.2. Never leading a low trump costs 0.3 to 0.6; leading trump once they're out, 0.3 to 0.6.
  Defenders lead sure bars too.
- **Discard**: emptying the shortest suits (keeping trumps and aces) gained 0.5 for the bidder.
- **Hoss**: no kind of hand sampled did better at hoss than at 11, so computers never go hoss.

Together they beat the previous version by about 0.9 points a hand. To change a rule, edit `THUMB` and
the player together, then run `node tools/match.cjs [git ref] [deals]`, which plays this version
against an older one on identical deals.

## More learning features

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
