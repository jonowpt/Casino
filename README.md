# Casino

Portuguese capture-and-build Casino as an installable web app. Play 2 or 4 players on one phone (bots or pass-and-play), or online on separate phones. No accounts: each phone gets an anonymous Firebase ID.

## Files
- `index.html` app shell, service worker registration and update prompt
- `app.css` all styles and themes
- `logic.js` the rules, scoring and bot
- `ui.js` screens, profile and stats, online play
- `fb.js` Firebase: anonymous sign-in, games, presence, profiles
- `config.js` Firebase web config
- `sw.js` offline cache. **Bump `VERSION` (and the `?v=` numbers) on every release**
- `database.rules.json` Realtime Database security rules

## House scoring
Most cards 3, most spades 1, Menina (10♦) 2, 2♠ 1, each ace 1 (11 a deal), clarizas 1 each. Play to 31.
