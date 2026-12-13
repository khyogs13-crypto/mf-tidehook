# TIDEHOOK — every fish that escapes teaches the lake to hunt you back

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/khyogs13-crypto/mf-tidehook/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/khyogs13-crypto/mf-tidehook/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**The twist:** in TIDEHOOK, losing is progress. Every fish that escapes adds a stack of
**Lake Memory** (up to x12, always on screen as purple pips, with the translucent
"remembered ones" — ghost fish with glowing eyes — circling your bobber). Memory makes
the lake fight back: more fake nibbles before the real bite, a shorter hook window, and
a narrower reel sweet spot. But it also draws rarer species out of the deep and
multiplies the value of your next catch by `1 + 0.3 x Memory` (x3.7 at Memory x9,
x4.6 at the cap). Catching banks the multiplier and halves Memory. So the whole game is
one decision, repeated: *feed the lake a few more escapes to make the next catch
legendary — or cash in now before it outsmarts you?* At Memory x6+, each lake's named
legendary starts surfacing.

## Counted content (all generated in code, verifiable via `countContent()`)

| Content | Count | How it is built |
|---|---|---|
| Species | **432** | 24 genera x 18 epithets, each with rarity, pattern, morph, size range, value, fight strength |
| Variants | **41,472** | 432 species x 8 patterns x 12 colour morphs |
| Lakes (habitats) | **12** | Embermere Shallows … The Remembering Lake, each with its own palette, depth, 36 resident species and a named legendary |
| Lures | **80** | 10 bodies x 8 finishes, rising bite speed and rare-fish pull |
| Rods | **24** | 6 materials x 4 actions, rising reel power and sweet-spot width |
| Quests | **144** | 12 quest kinds x 12 lakes, 3 active at a time |
| Legendaries | **12** | one per lake, drawn out at Lake Memory x6+ |
| Achievements | **36** | 12 metrics x Bronze/Silver/Gold |
| Conditions | **32** | 8 weathers x 4 dayparts (Dawn/Midday/Dusk/Moonrise), changing light, rain, mist and rarity pull |

Rarity distribution across the 432 species (measured): 226 Common, 119 Uncommon,
64 Rare, 17 Epic, 6 Mythic — before Memory and lure bias pull the odds upward.

## How it plays

1. **Cast** — hold SPACE / press-and-hold to charge power (aim with mouse or A/D), release to throw.
2. **Bite** — fish shadows converge on the bobber; fake nibbles multiply as Memory grows. Press fast on the `!` for a perfect hook.
3. **Reel** — hold to pull the marker right, release to let it drift left; keep it inside the moving green sweet spot to land the fish before its patience runs out, through surge events.
4. **Bank or feed** — the catch card shows exactly how much Memory multiplied the payout. Spend coins on rods, lures and new lakes; journal every species; chase quests.

Keyboard, mouse and touch all work. First cast is possible within seconds of loading —
no menus in the way. Progress (coins, tackle, lakes, journal, Memory) saves locally.

## Measured test results

- Play-tested in headless Chromium (real browser, CDP-driven keyboard input):
  cast -> bite -> hook -> reel -> escape raised Lake Memory to x1 with the banner and
  ghost fish; a tracking controller landed **4/4 catches**; journal/tackle/quests/lakes/
  help panels, pause and mute all exercised; **0 console errors**.
- `countContent()` returns exactly the table above (432/12/80/24/144/12/36/32).
- `main.ts` run twice produces a byte-identical `dossier.json` (deterministic).
- Fixed 1/60 timestep, DPR capped at 2, pooled particles, trauma screen shake,
  hit-stop, floating score, procedural WebAudio with ±10% pitch randomization,
  `prefers-reduced-motion` gates shake/particles. Fully offline: no network requests,
  no external assets, all art and sound generated in code.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the judge dossier
```

## Limits

- One lake scene at a time (12 palettes/depths); no multiplayer or online features.
- Quest progress is tracked for the 3 active quests; achievements are counted in the
  catalog and stats but have no dedicated screen yet.
- Screenshot staging (`?shot=cover|reel|journal|shop&seed=1`) freezes real game states
  for the entry screenshots; it never writes to the save.

---

<sub>Entered on [make.fun](https://make.fun/?ref=kn9de2q1&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
