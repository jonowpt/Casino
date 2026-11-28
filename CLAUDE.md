# Cartas

Jono's family card-game app: Portuguese Casino (capture and build) and Bisca. Installable PWA, no accounts.
Live at https://jonowpt.github.io/Casino/ (GitHub Pages from `main`, root). Repo name stays `Casino` for now.

## How Jono works
- Direct, no fluff. South African slang is fine.
- Never use double dashes or em dashes in anything written for him (replies, UI text, commit messages).
- Stress-test his ideas before agreeing. No glazing.
- He tests on his phone. Keep replies short: what changed, what to check.

## Files (static, no build step)
- `index.html` loads, in order: `config.js`, `logic.js` (Casino engine), `bisca.js` (Bisca engine), `bisca-ui.js`, `fx.js` (card animations), `ui.js` (all UI, state, events, online), then `fb.js` as a module (Firebase).
- `app.css` holds all styles. Skins via `data-skin` on `<html>`: kitchen (default), xmas, contrast, light, dark, classic, future, oldtime. Colours are CSS tokens per skin.
- Christmas skin: court cards and aces are SVG figures (`XFIG` in ui.js: Santa K, Mrs Claus Q, elf J, bauble A), its own decor via `decorHTML()`, fairy lights, tinsel, snow on `.shade`. No copyrighted characters (Jono asked for the Grinch; declined).
- High contrast skin: four colour deck (suit classes `s-S` etc. on every card), no handwriting font.
- First-time tips: `TIPS` in ui.js, shown on your turn, stored in localStorage `cartas-tips`; reset from the rules sheet.
- `sw.js` is a cache-first service worker.
- `database.rules.json` is a copy of the Firebase rules (Jono pastes changes into the console himself).

## Releasing (every change)
1. Bump `?v=N` on every asset in `index.html` and in the `SHELL` list in `sw.js`.
2. Bump `VERSION = 'cartas-N'` in `sw.js` to the same N.
3. If you add a file, add it to both.
4. Commit and `git -c push.negotiate=true push origin HEAD:main`. Phones show "New version ready, tap to refresh".

## Game rules (house)
- Casino: most cards 3, most spades 1, 10 of diamonds 2, 2 of spades 1, each ace 1 (11 per deal). Clarizas (sweeps) 1 each. Play to 31.
- Bisca: ranks A 7 K J Q 6 5 4 3 2; points A 11, 7 10, K 4, J 3, Q 2. Switches: hand size 3/7/9, swap the 2 of trumps, must follow suit once stock is gone, games to win the match. 61+ wins 1 game, 91+ wins 2, all tricks wins 4, 60 all is a draw. Not yet confirmed against how the family plays.
- Hints: Off / 3 / 5 / Unlimited per player per game (default 3); online, the creator's setting applies. Lives as a lightbulb in the top bar.

## Online
Leaderboard: every finished game with a human is queued in localStorage `cartas-results-q` and written once to `results/{gid}` as `{at, game, d: JSON}`. The Leaderboard tab ranks people by permanent player id `prof.pid` (bots excluded); the current name lives in `names/{pid}` `{name, at, was}`, `was` holds every name that profile used so old or typed-in names still map to it. Local seats other than the owner are matched to a pid by name. New phones offer family names to tap (claims that pid); typing an existing name asks "Is that you?". Usage for a future dashboard: `sessions/{sid}` `{pid, name, start, end, skin, app, screen}` pinged every minute while open (30 min gap starts a new session), and `starts/{gid}` for every game started (quits = starts with no result). Skin use per phone goes to `skins/{uid}` and shows as a tally in the look picker. Both need the rules in `database.rules.json` pasted into the console.
Firebase project `kitchen-table-cards` (europe-west1), anonymous auth plus Realtime Database. Games at `games/{code}` stored as `{d: JSON string, rev, updatedAt}`; moves go through transactions with a rev check. Presence at `presence/{code}/{uid}`. The sandbox cannot reach Firebase or Google Fonts, so online play can only be verified on real phones.
Verified by Jono: 2 player online, offline mode. Not yet tested: 4 player online, online Bisca.

## Testing
Serve with `python3 -m http.server 8765` in the repo and drive it with Playwright (preinstalled, `require('playwright')`). Check: no page errors, full Casino and Bisca games finish, the game screen does not scroll at 390x700, and screenshot anything visual. Set `cfg.hints=-1` in tests that click the hint button.
