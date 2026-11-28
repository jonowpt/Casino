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
- `app.css` holds all styles. Skins via `data-skin` on `<html>`: kitchen (default), light, dark, classic, future, oldtime. Colours are CSS tokens per skin.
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
Firebase project `kitchen-table-cards` (europe-west1), anonymous auth plus Realtime Database. Games at `games/{code}` stored as `{d: JSON string, rev, updatedAt}`; moves go through transactions with a rev check. Presence at `presence/{code}/{uid}`. The sandbox cannot reach Firebase or Google Fonts, so online play can only be verified on real phones.
Verified by Jono: 2 player online, offline mode. Not yet tested: 4 player online, online Bisca.

## Testing
Serve with `python3 -m http.server 8765` in the repo and drive it with Playwright (preinstalled, `require('playwright')`). Check: no page errors, full Casino and Bisca games finish, the game screen does not scroll at 390x700, and screenshot anything visual. Set `cfg.hints=-1` in tests that click the hint button.
