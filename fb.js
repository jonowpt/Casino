// Firebase glue: no-account sign-in, game storage, presence and profiles.
// Exposes a small API through window.fbReady (resolves to the API, or null when offline / not configured).
// Game documents are stored as a JSON string so arrays and empty lists survive Realtime Database.
const V = '10.12.2';
const base = `https://www.gstatic.com/firebasejs/${V}/`;

async function boot() {
  const cfg = window.FIREBASE_CONFIG;
  if (!cfg || !cfg.apiKey) return null;
  const [{ initializeApp }, A, D] = await Promise.all([
    import(base + 'firebase-app.js'),
    import(base + 'firebase-auth.js'),
    import(base + 'firebase-database.js'),
  ]);
  const app = initializeApp(cfg);
  const auth = A.getAuth(app);
  const db = D.getDatabase(app);
  // Wait for a saved sign-in to load first, so the same phone keeps the same player ID across visits.
  await auth.authStateReady();
  if (!auth.currentUser) await A.signInAnonymously(auth);
  const uid = auth.currentUser.uid;

  const enc = o => ({ d: JSON.stringify(o), rev: o.rev || 0, updatedAt: Date.now() });
  const dec = v => (v && typeof v.d === 'string' ? JSON.parse(v.d) : null);
  const snapOf = s => ({ exists: s.exists(), data: () => dec(s.val()), metadata: { fromCache: false } });

  function doc(path) {
    const r = D.ref(db, path);
    return {
      id: path.split('/').pop(),
      get: async () => snapOf(await D.get(r)),
      set: async o => { await D.set(r, enc(o)); },
      onSnapshot: (cb, err) => D.onValue(r, s => cb(snapOf(s)), err),
      // fn(current) returns the new object, or undefined to give up. Retries automatically on conflict.
      transact: async fn => {
        const res = await D.runTransaction(r, cur => {
          if (cur === null) return null; // not loaded yet (or missing): the SDK re-runs with the server value
          const o = fn(dec(cur));
          return o === undefined ? undefined : enc(o);
        }, { applyLocally: false });
        return { committed: res.committed, exists: res.snapshot.exists(), data: dec(res.snapshot.val()) };
      },
    };
  }

  async function track(code) {
    try { await D.set(D.ref(db, `users/${uid}/games/${code}`), Date.now()); } catch (e) {}
  }
  async function myGames() {
    const s = await D.get(D.ref(db, `users/${uid}/games`));
    const codes = Object.entries(s.val() || {}).sort((a, b) => b[1] - a[1]).slice(0, 8).map(e => e[0]);
    const docs = await Promise.all(codes.map(c => D.get(D.ref(db, 'games/' + c)).then(dec).catch(() => null)));
    return docs.filter(Boolean);
  }

  // Presence: which seats have the game open right now. Cleared by the server when a phone drops off.
  function channel(code, onSeats, onReact) {
    const mine = D.ref(db, `presence/${code}/${uid}`);
    let seat = -1, alive = true;
    const write = () => { if (alive && seat >= 0) { D.onDisconnect(mine).remove(); D.set(mine, seat).catch(() => {}); } };
    const offConn = D.onValue(D.ref(db, '.info/connected'), s => { if (s.val() === true) write(); });
    const offHere = D.onValue(D.ref(db, `presence/${code}`), s => {
      onSeats(Object.entries(s.val() || {}).filter(([u]) => u !== uid).map(([, v]) => v));
    });
    // Emoji reactions: one slot per phone, overwritten on each throw. The first snapshot is history, so it's skipped.
    const last = {}; let first = true;
    const offReact = onReact ? D.onValue(D.ref(db, `react/${code}`), s => {
      for (const [u, v] of Object.entries(s.val() || {})) {
        if (u === uid || !v) continue;
        const fresh = !first && last[u] !== v.at; last[u] = v.at;
        if (fresh) onReact(v);
      }
      first = false;
    }, () => {}) : () => {};
    return {
      react: async o => { try { await D.set(D.ref(db, `react/${code}/${uid}`), o); } catch (e) {} },
      presence: async p => { if (p.seat === seat) return; seat = p.seat; write(); },
      emit: async () => {},
      connected: () => true,
      leave: async () => { alive = false; offConn(); offHere(); offReact(); await D.remove(mine).catch(() => {}); },
    };
  }

  async function saveProfile(p) {
    try { await D.set(D.ref(db, `users/${uid}/profile`), JSON.stringify(p)); } catch (e) {}
  }

  // Which look each phone uses, readable by the whole family so the picker can show favourites.
  async function saveSkin(o) {
    try { await D.set(D.ref(db, `skins/${uid}`), o); } catch (e) {}
  }
  async function skinTally() {
    const s = await D.get(D.ref(db, 'skins'));
    return Object.values(s.val() || {});
  }

  // Feedback from the family, written once per note. Jono reads them in the app or the Firebase console.
  async function sendFeedback(id, o) { await D.set(D.ref(db, `feedback/${id}`), o); }
  async function listFeedback() {
    const s = await D.get(D.query(D.ref(db, 'feedback'), D.orderByChild('at'), D.limitToLast(100)));
    return Object.values(s.val() || {});
  }

  // Family leaderboard: one record per finished game, written once.
  async function postResult(r) {
    const ref = D.ref(db, `results/${r.gid}`);
    try { await D.set(ref, { at: r.at, game: r.game, d: JSON.stringify(r) }); }
    catch (e) { const s = await D.get(ref); if (!s.exists()) throw e; } // already saved by another phone is fine
  }
  async function listResults() {
    const s = await D.get(D.query(D.ref(db, 'results'), D.orderByChild('at'), D.limitToLast(400)));
    return Object.values(s.val() || {}).map(v => { try { return JSON.parse(v.d); } catch (e) { return null; } });
  }

  // Current name for each player id, so renames show everywhere.
  async function saveName(pid, name, was, face) {
    const o = { name, at: Date.now(), was: was || [] };
    if (face) o.face = face;
    try { await D.set(D.ref(db, `names/${pid}`), o); } catch (e) {}
  }
  async function listNames() {
    const s = await D.get(D.ref(db, 'names'));
    return s.val() || {};
  }

  // Usage, for a dashboard later: app sessions (open to close) and every game started (finished or not).
  async function logSession(sid, o) {
    try { await D.set(D.ref(db, `sessions/${sid}`), o); } catch (e) {}
  }
  async function logStart(gid, o) {
    try { await D.set(D.ref(db, `starts/${gid}`), o); } catch (e) {}
  }

  // Family stats for Jono: recent starts and sessions.
  async function listRecent(path, by) {
    const s = await D.get(D.query(D.ref(db, path), D.orderByChild(by), D.limitToLast(800)));
    return Object.entries(s.val() || {}).map(([k, v]) => ({ id: k, ...v }));
  }

  // Turn alerts: each phone's push subscription, so other players can poke it when it's their turn.
  async function savePush(sub, pid) { await D.set(D.ref(db, `push/${uid}`), { sub: JSON.stringify(sub), at: Date.now(), ...(pid ? { pid } : {}) }); }
  // Link this phone's alerts to its player, even if alerts were switched on before invites existed.
  async function tagPush(pid) { try { const r = D.ref(db, `push/${uid}`); const s = await D.get(r); if (s.exists() && s.val().pid !== pid) await D.update(r, { pid }); } catch (e) {} }
  // Every phone a person has alerts on (one person can have more than one phone).
  async function pushFor(pid) { const s = await D.get(D.query(D.ref(db, 'push'), D.orderByChild('pid'), D.equalTo(pid))); return Object.values(s.val() || {}); }

  // Invites: invites/{pid}/{code} = {from, fpid, game, at}. The invited person sees them on their home screen.
  async function sendInvite(pid, code, o) { await D.set(D.ref(db, `invites/${pid}/${code}`), o); }
  async function myInvites(pid) { const s = await D.get(D.ref(db, `invites/${pid}`)); return s.val() || {}; }
  function watchInvites(pid, cb) { return D.onValue(D.ref(db, `invites/${pid}`), () => cb(), () => {}); }
  async function deleteGame(code) { await D.remove(D.ref(db, `games/${code}`)); try { await D.remove(D.ref(db, `users/${uid}/games/${code}`)); } catch (e) {} }
  async function dropInvite(pid, code) { try { await D.remove(D.ref(db, `invites/${pid}/${code}`)); } catch (e) {} }
  async function removePush() { try { await D.remove(D.ref(db, `push/${uid}`)); } catch (e) {} }
  async function getPush(u) { const s = await D.get(D.ref(db, `push/${u}`)); return s.val(); }

  return { uid, doc, listRecent, savePush, removePush, getPush, pushFor, tagPush, sendInvite, myInvites, dropInvite, watchInvites, deleteGame, track, myGames, channel, saveProfile, saveSkin, skinTally, postResult, listResults, saveName, listNames, logSession, logStart, sendFeedback, listFeedback };
}

boot().then(api => window._fbResolve(api), e => { console.warn('Online play unavailable', e); window._fbResolve(null); });
