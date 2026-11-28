// Cartas turn alerts. A Cloudflare Worker that pokes a phone's push service so it shows "Your turn". Deployed from GitHub using wrangler.toml at the repo root.
// Setup: paste this into a new Worker, add a secret called VAPID_PRIVATE (the key Jono was given), deploy.
// The phone shows a fixed message (see sw.js), so nothing about the game travels through here.

const PUBLIC_KEY = 'BD4Pkw_JIzhJ9spVreJ7w99e_RC9iUE6INSDhlREDHAwVuSWgFCIk6qTYcCI3M2-ywocVx3jM-W8V5ZoaO23Q90';
const ALLOWED_ORIGINS = ['https://jonowpt.github.io', 'http://localhost:8765'];
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;

const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enc = s => new TextEncoder().encode(s);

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
    let endpoint;
    try { endpoint = new URL((await req.json()).endpoint); } catch (e) { return new Response('Bad request', { status: 400, headers: cors }); }
    if (endpoint.protocol !== 'https:' || !PUSH_HOSTS.test(endpoint.hostname)) return new Response('Bad endpoint', { status: 400, headers: cors });
    const jwt = await vapidJWT(env, endpoint.origin);
    const r = await fetch(endpoint.href, {
      method: 'POST',
      headers: { Authorization: `vapid t=${jwt}, k=${PUBLIC_KEY}`, TTL: '86400', Urgency: 'high', Topic: 'turn', 'Content-Length': '0' },
    });
    // 404 or 410 means that phone turned alerts off or reinstalled; the app cleans those up.
    return new Response(JSON.stringify({ status: r.status }), { status: 200, headers: { ...cors, 'Content-Type': 'application/json' } });
  },
};
