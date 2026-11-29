# Cartas

Jono's family card-game app: Portuguese Casino (capture and build), Bisca, and Arrisca (our own push-your-luck game for the kids, 7+; Flip 7 style but never use that name). Installable PWA, no accounts.
Live at https://jonowpt.github.io/Casino/ (GitHub Pages from `main`, root). Repo name stays `Casino` for now.

## How Jono works
- Direct, no fluff. South African slang is fine.
- Never use double dashes or em dashes in anything written for him (replies, UI text, commit messages).
- Stress-test his ideas before agreeing. No glazing.
- He tests on his phone. Keep replies short: what changed, what to check.

## Files (static, no build step)
- `index.html` loads, in order: `config.js`, `logic.js` (Casino engine), `bisca.js` (Bisca engine), `bisca-ui.js`, `arrisca.js` (Arrisca engine), `arrisca-ui.js`, `fx.js` (card animations), `celebrate.js` (end of game effects), `faces.js` (avatar faces), `ui.js` (all UI, state, events, online), then `fb.js` as a module (Firebase).
- `app.css` holds all styles. Skins via `data-skin` on `<html>`: kitchen (default), xmas, contrast, light, dark, classic, future, oldtime. Colours are CSS tokens per skin.
- Christmas skin: court cards and aces are SVG figures (`XFIG` in ui.js: Santa K, Mrs Claus Q, elf J, bauble A), its own decor via `decorHTML()`, fairy lights, tinsel, snow on `.shade`. No copyrighted characters (Jono asked for the Grinch; declined).
- High contrast skin: four colour deck (suit classes `s-S` etc. on every card), no handwriting font.
- First-time tips: `TIPS` in ui.js, shown on your turn, stored in localStorage `cartas-tips`; reset from the rules sheet.
- Arrisca: 94 card deck (0 to 12 with n copies of n, +2 to +10, x2, 3 each Freeze, Flip Three, Second Chance). Duplicate number busts unless you hold a Second Chance; seven different numbers ends the round with +15. First to 200. Engine resolves until a decision: `S.need` is `go` or `target`. Animations for bust, freeze, flip 3, saved, seven in `fxEvents` (fx.js). While `S.need==='target'` the action card shows face up beside the deck (`aPendHTML`, glowing); when it lands in a row it slams down (`fxSlam`: lift, swing over, drop, row shakes, dust, buzz). Cards just re-sorting in a row don't slam.
- Casino partner builds: in teams you can add to your partner's build at its own value (making a multiple) without holding that card, because they must hold it. No raising to other values on their behalf, and nothing looks at their hand. `buildOptions(p,items,hand,seat)` returns `owner`; the move carries `owner` and the build stays theirs. Bots use it too.
- Casino offline players: each other seat is Bot, Person or Off (`cfg.seats[i].off`, chip cycles on the home lineup, `seat3` action). `cIdx()` lists playing seats, so 2, 3 or 4 play; can't switch off the last opponent. Teams row only shows with all four (`cTeams()`). 3 players sit bottom, left, right (`relPos`). Arrisca offline uses the same seats (no player count option any more); Bisca keeps its own 2 or 4.
- Casino partner build hints: selecting your partner's build says what to add; a build for them reads "Build N for Name".
- Settings rows (`.seatrow` with a `span.pos`): tapping the words presses the row's button.
- Faces: `faces.js` draws SVG avatars from `{k skin,h hair,c hair colour,e eyes,m mouth,b beard,g glasses,t hat,x extras,bg}` (`faceSVG`, `FPARTS`, `FHATS`: Viking, crown, top hat, Santa, antlers, elf...). Your face is `prof.face`, made in the face sheet (Settings > Your face, or tap your face there). Saved with your name to `names/{pid}.face` so family see it (no rules change needed). `faceOf(name,pid)`: yours, family's, `BOT_FACES` for the three bots, else `genFace(name)`. `av()` now draws faces (`avL` is the old letter badge). Faces sit on every seat badge (`seatFace`). Themes: xmas gives hatless faces a Santa hat; oldtime sepia, future glow, contrast punchier. No photos on purpose (kids).
- Casino shows a "Last hand!" banner and stamp once the deck is empty.
- Buzz on your turn (`cfg.buzz`, settings): Android only, iPhones ignore `navigator.vibrate`.
- Emoji reactions: 😀 button bottom right of the table, 8 emojis, 1.2s cooldown, flies from the sender's seat (`fxReact` in fx.js). Online they go through `react/{code}/{uid}` (one slot per phone, overwritten). No free text chat on purpose (kids).
- Feedback: "Send feedback" in the rules sheet writes `feedback/{id}` (queued offline in `cartas-fb-q`). Profiles named Jono* see the inbox there.
- Bot levels: `cfg.bots` 0 easy / 1 normal / 2 hard, stamped on the game as `S.lvl` (online: creator's setting). `casinoBot` (logic.js, hard adds `cExposure`: what the next player could take), `bBot` (bisca.js, hard solves the endgame exactly once the stock is gone), `aBot` (arrisca.js, hard = normal, the game is luck). Hints use the hard brain. Sim: `/tmp/t/lvl.js`; hard beats normal about 2 in 3, easy wins about 1 in 10.
- Home button: house icon (`ICON.home`) in the game menu and on the waiting/connecting header. Waiting screen: Home keeps the game; host (seat 0) gets Cancel game (tap twice), which drops invites for every family pid and deletes the game (`deleteGame`). Invited rows have Cancel (`uninvite`).
- Install: `installBannerHTML` on the home screen until installed or "Not now" (`cartas-noinstall`, back after 14 days). Uses Chrome's prompt when it fires, else shows the ⋮ / Share instructions.
- Settings: themes are one Look row (`lookPanel`) that opens the skins sheet.
- Family stats: owner-only sheet from Settings (`statsSheetHTML`), reads results, starts and sessions.
- Turn alerts: `window.PUSH` in config.js (`url` of the Cloudflare Worker in `push/worker.js`, VAPID public `key`; empty url hides the feature). Phones save their push subscription to `push/{uid}`; after a move, if the next player is a person who is away, the mover's phone POSTs (`pokePhone`) their endpoint, keys and `{kind: turn|invite, game, from, with}` to the worker, which builds the words from a fixed set and encrypts them for that phone (aes128gcm, RFC 8291; checked against the `http_ece` npm package); `sw.js` shows `{t, b, tag}` from the payload, or a general message for an empty push; tapping it opens the app with `?turn` (or posts `turn` to an open window) and `autoResume` jumps into the game if only one is waiting. Home shows a "Your turn" banner (`turnBannerHTML`) for any online game waiting on you, in every tab. The VAPID private key lives only as the Worker secret `VAPID_PRIVATE`, never in the repo.
- Alerts lost: `pushLost()` = you switched alerts on (`cfg.alerts`) but the phone no longer grants notification permission (Android resets it when the app is reinstalled). Home shows a "Turn alerts are off" card with Turn on; Settings explains it. Sessions log `alerts` and `perm` so a flip shows up in `sessions/`.
- Invites: the waiting screen lists family (`familyPeople()`, minus you and anyone seated) with Invite buttons. `invite(pid)` writes `invites/{pid}/{code}` `{from, fpid, game, at}` and pings every phone in `push/` whose `pid` matches (push entries now carry the owner's pid, filled in when the app opens with alerts on). The invited person's home shows `inviteBannerHTML` (Join / No thanks); `loadInvites` drops invites older than 24h or for games that are full or started. Joining by any route clears the invite. Codes and invite links still work.
- End of game: `endFx()` in ui.js runs after render when a game ends while you watch (not on resume). Win: `fxWin` (Solitaire bouncing cards on a canvas, from the winner's pile). Lose: `fxLose('collapse')` (cards hop and tumble off, table sags). `shatter` and `lights` also exist in celebrate.js, unused. `body.fxend` hides the result card until done. Tap skips. Off switch: `cfg.party` in Settings. Reduced motion skips it.
- Icon: gold serif C with a red diamond on green felt. Sources `icons/cartas.svg` and `icons/badge.svg` (white, for the Android notification badge); PNGs rendered from them. Renaming the icon files is what makes installed Android apps pick up a new icon.
- `sw.js` is a cache-first service worker.
- `database.rules.json` is a copy of the Firebase rules (Jono pastes changes into the console himself).

## Releasing (every change)
1. Bump `?v=N` on every asset in `index.html` and in the `SHELL` list in `sw.js`.
2. Bump `VERSION = 'cartas-N'` in `sw.js` to the same N.
3. If you add a file, add it to both.
4. If players would notice the change, add a `[N,[...]]` entry at the top of `NEWS` in ui.js, in plain words a 7 year old gets. It pops up once on the home screen after the update (`cartas-seen` in localStorage), and the full list is under ? then What's new.
5. Commit and `git -c push.negotiate=true push origin HEAD:main`. Phones show "New version ready, tap to refresh".

## Game rules (house)
- Casino: most cards 3 (tied on cards: most spades among the tied takes the 3 too), most spades 1, 10 of diamonds 2, 2 of spades 1, each ace 1 (11 per deal). Clarizas (sweeps) 1 each. Play to 31.
- Bisca: ranks A 7 K J Q 6 5 4 3 2; points A 11, 7 10, K 4, J 3, Q 2. Switches: hand size 3/7/9, swap the 2 of trumps, must follow suit once stock is gone, games to win the match. 61+ wins 1 game, 91+ wins 2, all tricks wins 4, 60 all is a draw. Not yet confirmed against how the family plays.
- Hints: Off / 3 / 5 / Unlimited per player per game (default 3); online, the creator's setting applies. Lives as a lightbulb in the top bar.

## Online
Leaderboard: every finished game with a human is queued in localStorage `cartas-results-q` and written once to `results/{gid}` as `{at, game, d: JSON}`. The Leaderboard tab ranks people by permanent player id `prof.pid` (bots excluded); the current name lives in `names/{pid}` `{name, at, was}`, `was` holds every name that profile used so old or typed-in names still map to it. Local seats other than the owner are matched to a pid by name. New phones offer family names to tap (claims that pid); typing an existing name asks "Is that you?". Usage for a future dashboard: `sessions/{sid}` `{pid, name, start, end, skin, app, screen}` pinged every minute while open (30 min gap starts a new session), and `starts/{gid}` for every game started (quits = starts with no result). Skin use per phone goes to `skins/{uid}` and shows as a tally in the look picker. Both need the rules in `database.rules.json` pasted into the console. Same for `feedback`, `react` and `push`.
Firebase project `kitchen-table-cards` (europe-west1), anonymous auth plus Realtime Database. Games at `games/{code}` stored as `{d: JSON string, rev, updatedAt}`; moves go through transactions with a rev check. Presence at `presence/{code}/{uid}`. The sandbox cannot reach Firebase or Google Fonts, so online play can only be verified on real phones.
Verified by Jono: 2 player online, offline mode, turn alerts on Android (Cloudflare Worker `cartas-push.jonowpt.workers.dev`, deployed from GitHub via root `wrangler.toml`, build path `/`). Not yet tested: 4 player online, online Bisca, online Arrisca, reactions between phones.

## Testing
Test scripts live in `tests/` (copied from the sandbox; they expect to run from `/tmp/t`). Setup: `mkdir -p /tmp/t/audit && cp tests/* /tmp/t/ && cd /tmp/t && npm i` (fonts via @fontsource). Main ones: `full.js` (full games), `pid.js` (profiles), `audit.js` (screenshots per skin and screen, env SKINS/SCREENS), `asim.js` (Arrisca engine sim), `lvl.js` (bot level sims: `node lvl.js c|b|a <players> <levelA> <levelB> <games>`), `afx.js` (Arrisca animations).
Serve with `python3 -m http.server 8765` in the repo and drive it with Playwright (preinstalled, `require('playwright')`). Check: no page errors, full Casino and Bisca games finish, the game screen does not scroll at 390x700, and screenshot anything visual. Set `cfg.hints=-1` in tests that click the hint button.
