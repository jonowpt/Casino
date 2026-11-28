# Casino

Portuguese capture-and-build Casino as an installable web app. Play 2 or 4 players on one phone (bots or pass-and-play), or online on separate phones. No accounts: each phone gets an anonymous Firebase ID.

## Files
- `index.html` app shell, service worker registration and update prompt
- `app.css` all styles and themes
- `logic.js` the rules, scoring and bot
- `bisca.js` Bisca rules and bot
- `bisca-ui.js` Bisca screens
- `ui.js` screens, profile and stats, online play
- `fb.js` Firebase: anonymous sign-in, games, presence, profiles
- `config.js` Firebase web config
- `sw.js` offline cache. **Bump `VERSION` (and the `?v=` numbers) on every release**
- `database.rules.json` Realtime Database security rules

## House scoring
Most cards 3, most spades 1, Menina (10♦) 2, 2♠ 1, each ace 1 (11 a deal), clarizas 1 each. Play to 31.

## Bisca
40-card pack, A 7 K J Q 6 5 4 3 2. A 11, 7 10, K 4, J 3, Q 2. 61 wins a game, 91 two, every trick four. House-rule switches: 3/7/9 cards (2 players), 2 of trumps swaps the turned-up trump, follow suit once the stock is gone, match to 4 or 10 games.
