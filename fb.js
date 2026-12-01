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
  const ref = p => D.ref(db, p);
  // Everything about a family (names, leaderboard, invites, alerts, stats) lives under f/{fid}.
  // Only members can read or write it. Games stay at games/{code} so you can still play anyone with a code.
  let fid = null;
  const F = p => { if (!fid) throw new Error('nofam'); return `f/${fid}/${p}`; };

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
    try { await D.set(ref(F(`skins/${uid}`)), o); } catch (e) {}
  }
  async function skinTally() {
    const s = await D.get(ref(F('skins')));
    return Object.values(s.val() || {});
  }

  // Feedback from the family, written once per note. Jono reads them in the app or the Firebase console.
  async function sendFeedback(id, o) { await D.set(D.ref(db, `feedback/${id}`), o); }
  async function isAdmin() { try { return (await D.get(ref(`admins/${uid}`))).val() === true; } catch (e) { return false; } }
  async function listFeedback() {
    const s = await D.get(D.query(D.ref(db, 'feedback'), D.orderByChild('at'), D.limitToLast(100)));
    return Object.values(s.val() || {});
  }

  // Family leaderboard: one record per finished game, written once.
  async function postResult(r) {
    const rr = ref(F(`results/${r.gid}`));
    try { await D.set(rr, { at: r.at, game: r.game, d: JSON.stringify(r) }); }
    catch (e) { const s = await D.get(rr); if (!s.exists()) throw e; } // already saved by another phone is fine
  }
  async function listResults() {
    const s = await D.get(D.query(ref(F('results')), D.orderByChild('at'), D.limitToLast(400)));
    return Object.values(s.val() || {}).map(v => { try { return JSON.parse(v.d); } catch (e) { return null; } });
  }

  // Current name for each player id, so renames show everywhere.
  async function saveName(pid, name, was, face) {
    const o = { name, at: Date.now(), was: was || [] };
    if (face) o.face = face;
    try { await D.set(ref(F(`names/${pid}`)), o); } catch (e) {}
  }
  async function listNames() {
    const s = await D.get(ref(F('names')));
    return s.val() || {};
  }

  // Usage, for a dashboard later: app sessions (open to close) and every game started (finished or not).
  async function logSession(sid, o) {
    try { await D.set(ref(F(`sessions/${sid}`)), o); } catch (e) {}
  }
  async function logStart(gid, o) {
    try { await D.set(ref(F(`starts/${gid}`)), o); } catch (e) {}
  }

  // Family stats for Jono: recent starts and sessions.
  // App-wide usage (every phone, family or not). Only admins can read it.
  async function logAll(kind, id, o) {
    try { await D.set(D.ref(db, `all/${kind}/${id}`), { ...o, uid }); } catch (e) {}
  }
  async function listAll(kind, by) {
    const s = await D.get(D.query(D.ref(db, `all/${kind}`), D.orderByChild(by), D.limitToLast(3000)));
    return Object.entries(s.val() || {}).map(([k, v]) => ({ id: k, ...v }));
  }
  async function listRecent(path, by) {
    const s = await D.get(D.query(ref(F(path)), D.orderByChild(by), D.limitToLast(800)));
    return Object.entries(s.val() || {}).map(([k, v]) => ({ id: k, ...v }));
  }

  // Turn alerts: each phone's push subscription, so other players can poke it when it's their turn.
  async function savePush(sub, pid) { await D.set(ref(F(`push/${uid}`)), { sub: JSON.stringify(sub), at: Date.now(), ...(pid ? { pid } : {}) }); }
  // Link this phone's alerts to its player, even if alerts were switched on before invites existed.
  async function tagPush(pid) { try { const r = ref(F(`push/${uid}`)); const s = await D.get(r); if (s.exists() && s.val().pid !== pid) await D.update(r, { pid }); } catch (e) {} }
  // Every phone a person has alerts on (one person can have more than one phone).
  async function pushFor(pid) { const s = await D.get(D.query(ref(F('push')), D.orderByChild('pid'), D.equalTo(pid))); return Object.values(s.val() || {}); }

  // Invites: invites/{pid}/{code} = {from, fpid, game, at}. The invited person sees them on their home screen.
  async function sendInvite(pid, code, o) { await D.set(ref(F(`invites/${pid}/${code}`)), o); }
  async function myInvites(pid) { const s = await D.get(ref(F(`invites/${pid}`))); return s.val() || {}; }
  function watchInvites(pid, cb) { return D.onValue(ref(F(`invites/${pid}`)), () => cb(), () => {}); }
  async function deleteGame(code) { await D.remove(D.ref(db, `games/${code}`)); try { await D.remove(D.ref(db, `users/${uid}/games/${code}`)); } catch (e) {} }
  async function dropInvite(pid, code) { try { await D.remove(ref(F(`invites/${pid}/${code}`))); } catch (e) {} }
  async function removePush() { try { await D.remove(ref(F(`push/${uid}`))); } catch (e) {} }
  async function getPush(u) { const s = await D.get(ref(F(`push/${u}`))); return s.val(); }

  // Families. fams/{fid} = {name, code, owner, at, m: {uid: {pid, at, code}}}; codes/{CODE} = fid.
  const FCH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const famCode = () => Array.from({ length: 6 }, () => FCH[Math.floor(Math.random() * FCH.length)]).join('');
  const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  function setFam(id) { fid = id || null; }
  async function famCreate(name, pid) {
    for (let i = 0; i < 5; i++) {
      const id = 'g' + rid(), code = famCode(), at = Date.now();
      const m = { at, code }; if (pid) m.pid = pid;
      try {
        await D.update(D.ref(db), { [`fams/${id}`]: { name, code, owner: uid, at, m: { [uid]: m } }, [`codes/${code}`]: id });
        return { id, name, code, owner: uid, n: 1 };
      } catch (e) { if (i === 4) throw e; } // code already taken: try another
    }
  }
  async function famJoin(code, pid) {
    const s = await D.get(ref(`codes/${code}`));
    if (!s.exists()) return null;
    const id = s.val(), m = { at: Date.now(), code }; if (pid) m.pid = pid;
    await D.set(ref(`fams/${id}/m/${uid}`), m);
    return famInfo(id);
  }
  async function famInfo(id) {
    const v = (await D.get(ref(`fams/${id}`))).val();
    if (!v || !v.m || !v.m[uid]) return null;
    return { id, name: v.name, code: v.code, owner: v.owner, n: Object.keys(v.m).length };
  }
  async function famTag(pid) { if (fid && pid) try { await D.update(ref(`fams/${fid}/m/${uid}`), { pid }); } catch (e) {} }
  // Optional Google sign in: links to this phone's player ID, so the ID (and admin, family, record) survives a wipe or a new phone.
  const account = () => ({ anon: auth.currentUser.isAnonymous, email: auth.currentUser.email || (auth.currentUser.providerData[0] || {}).email || '' });
  async function signIn() {
    const pr = new A.GoogleAuthProvider();
    try { await A.linkWithPopup(auth.currentUser, pr); return 'linked'; }
    catch (e) {
      if (e.code === 'auth/credential-already-in-use' || e.code === 'auth/email-already-in-use') {
        const c = A.GoogleAuthProvider.credentialFromError(e); if (!c) throw e;
        await A.signInWithCredential(auth, c); return 'switched';
      }
      throw e;
    }
  }
  const signOutAcct = () => A.signOut(auth);
  async function loadProfile() { try { const s = await D.get(ref(`users/${uid}/profile`)); return s.exists() ? JSON.parse(s.val()) : null; } catch (e) { return null; } }
  async function saveFamList(list) { try { const o = {}; list.forEach(x => { o[x.id] = x; }); await D.set(ref(`users/${uid}/fams`), o); } catch (e) {} }
  async function loadFamList() { try { const s = await D.get(ref(`users/${uid}/fams`)); return s.exists() ? Object.values(s.val()) : []; } catch (e) { return []; } }
  async function famLeave() { if (fid) await D.remove(ref(`fams/${fid}/m/${uid}`)); fid = null; }
  // One time: the old shared leaderboard (from before families) copied into this family.
  async function oldData() {
    const get = async p => { try { return (await D.get(ref(p))).val() || {}; } catch (e) { return {}; } };
    const [results, names, starts] = await Promise.all([get('results'), get('names'), get('starts')]);
    return { results, names, starts };
  }
  async function bringOld(o) {
    const up = {};
    for (const [k, v] of Object.entries(o.results || {})) up[F(`results/${k}`)] = v;
    for (const [k, v] of Object.entries(o.names || {})) up[F(`names/${k}`)] = v;
    for (const [k, v] of Object.entries(o.starts || {})) up[F(`starts/${k}`)] = v;
    if (Object.keys(up).length) await D.update(D.ref(db), up);
  }

  return { uid, account, signIn, signOutAcct, loadProfile, saveFamList, loadFamList, setFam, famCreate, famJoin, famInfo, famTag, famLeave, oldData, bringOld, isAdmin, doc, logAll, listAll, listRecent, savePush, removePush, getPush, pushFor, tagPush, sendInvite, myInvites, dropInvite, watchInvites, deleteGame, track, myGames, channel, saveProfile, saveSkin, skinTally, postResult, listResults, saveName, listNames, logSession, logStart, sendFeedback, listFeedback };
}

boot().then(api => window._fbResolve(api), e => { console.warn('Online play unavailable', e); window._fbResolve(null); });
