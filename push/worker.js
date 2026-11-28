// Cartas turn alerts. A Cloudflare Worker that pokes a phone's push service so it shows "Your turn". Deployed from GitHub using wrangler.toml at the repo root.
// Setup: paste this into a new Worker, add a secret called VAPID_PRIVATE (the key Jono was given), deploy.
// The message is built here from a fixed set (your turn, an invite) plus a first name and the game, encrypted for that
// one phone (RFC 8291), so the push service can't read it. Old app versions send no keys and get an empty push.

const PUBLIC_KEY = 'BD4Pkw_JIzhJ9spVreJ7w99e_RC9iUE6INSDhlREDHAwVuSWgFCIk6qTYcCI3M2-ywocVx3jM-W8V5ZoaO23Q90';
const ALLOWED_ORIGINS = ['https://jonowpt.github.io', 'http://localhost:8765'];
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;

const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enc = s => new TextEncoder().encode(s);

const GAMES = ['Casino', 'Bisca', 'Arrisca'];
const clip = (v, n) => String(v || '').replace(/[^\p{L}\p{N} ,.'&-]/gu, '').trim().slice(0, n);
function message(o) {
  const game = GAMES.includes(o.game) ? o.game : 'Cartas';
  const from = clip(o.from, 12), withs = clip(o.with, 40);
  if (o.kind === 'invite' && from) return { t: `${from} invited you to play ${game}`, b: 'Tap to join the game.', tag: 'cartas-invite' };
  if (o.kind === 'turn') return { t: `Your turn in ${game}`, b: withs ? `${withs} ${withs.includes(',') || withs.includes('&') ? 'are' : 'is'} waiting for your move.` : 'Everyone is waiting for your move.', tag: 'cartas-turn' };
  return null;
}

const b64d = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}
// Web Push message encryption, aes128gcm (RFC 8291 / 8188), one record.
async function encryptPayload(text, p256dh, auth) {
  const ua = b64d(p256dh), secret = b64d(auth);
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, eph.privateKey, 256));
  const ikm = await hkdf(secret, shared, cat(enc('WebPush: info\0'), ua, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(enc(text), new Uint8Array([2]))));
  const head = new Uint8Array(21); head.set(salt); new DataView(head.buffer).setUint32(16, 4096); head[20] = asPub.length;
  return cat(head, asPub, ct);
}

let keyPromise = null;
function signingKey(env) {
  if (!keyPromise) keyPromise = crypto.subtle.importKey('jwk', JSON.parse(env.VAPID_PRIVATE), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return keyPromise;
}

async function vapidJWT(env, audience) {
  const head = b64u(enc(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64u(enc(JSON.stringify({ aud: audience, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://jonowpt.github.io/Casino/' })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await signingKey(env), enc(head + '.' + body));
  return head + '.' + body + '.' + b64u(sig);
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method === 'GET') return new Response('Cartas alerts are running.', { headers: cors });
    if (req.method !== 'POST' || !ALLOWED_ORIGINS.includes(origin)) return new Response('No', { status: 403, headers: cors });
    let endpoint, o;
    try { o = await req.json(); endpoint = new URL(o.endpoint); } catch (e) { return new Response('Bad request', { status: 400, headers: cors }); }
    if (endpoint.protocol !== 'https:' || !PUSH_HOSTS.test(endpoint.hostname)) return new Response('Bad endpoint', { status: 400, headers: cors });
    const jwt = await vapidJWT(env, endpoint.origin);
    const headers = { Authorization: `vapid t=${jwt}, k=${PUBLIC_KEY}`, TTL: '86400', Urgency: 'high', Topic: o.kind === 'invite' ? 'invite' : 'turn' };
    let body = null;
    const msg = message(o);
    if (msg && o.keys && o.keys.p256dh && o.keys.auth) {
      try { body = await encryptPayload(JSON.stringify(msg), o.keys.p256dh, o.keys.auth); } catch (e) { body = null; }
    }
    if (body) { headers['Content-Encoding'] = 'aes128gcm'; headers['Content-Type'] = 'application/octet-stream'; }
    else headers['Content-Length'] = '0';
    const r = await fetch(endpoint.href, { method: 'POST', headers, body });
    // 404 or 410 means that phone turned alerts off or reinstalled; the app cleans those up.
    return new Response(JSON.stringify({ status: r.status }), { status: 200, headers: { ...cors, 'Content-Type': 'application/json' } });
  },
};
