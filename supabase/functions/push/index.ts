// =====================================================================
//  دالة الإشعارات (Supabase Edge Function اسمها: push)
//  ترسل إشعار للجوالات حتى لو التطبيق مقفل — بدون أي مكتبة خارجية
//  التشفير حسب المعيار RFC 8291 والتوقيع VAPID (RFC 8292)
// =====================================================================
const enc = new TextEncoder();
const b64u = (u8) => btoa(String.fromCharCode(...new Uint8Array(u8))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const cat = (...a) => { const n = a.reduce((s, x) => s + x.length, 0), o = new Uint8Array(n); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
const hmac = async (key, data) => new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), data));
const rawToJwk = (raw, d) => ({ kty: 'EC', crv: 'P-256', x: b64u(raw.slice(1, 33)), y: b64u(raw.slice(33, 65)), ...(d ? { d } : {}), ext: true });

// تشفير الرسالة لجهاز واحد (aes128gcm)
export async function encrypt(plain, uaPubB64, authB64, opt = {}) {
  const uaPub = unb64u(uaPubB64), auth = unb64u(authB64);
  let asKeys, asPub;
  if (opt.asPriv) { asPub = unb64u(opt.asPub); asKeys = { privateKey: await crypto.subtle.importKey('jwk', rawToJwk(asPub, opt.asPriv), { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']) }; }
  else { asKeys = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']); asPub = new Uint8Array(await crypto.subtle.exportKey('raw', asKeys.publicKey)); }
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, asKeys.privateKey, 256));
  const salt = opt.salt ? unb64u(opt.salt) : crypto.getRandomValues(new Uint8Array(16));
  const prkKey = await hmac(auth, ecdh);
  const ikm = await hmac(prkKey, cat(enc.encode('WebPush: info\0'), uaPub, asPub, new Uint8Array([1])));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(enc.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, cat(enc.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(enc.encode(plain), new Uint8Array([2]))));
  const head = new Uint8Array(21); head.set(salt, 0); new DataView(head.buffer).setUint32(16, 4096); head[20] = 65;
  return cat(head, asPub, ct);
}
// توقيع VAPID
export async function vapidAuth(endpoint, pubB64, jwk, sub) {
  const aud = new URL(endpoint).origin, exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const h = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))), c = b64u(enc.encode(JSON.stringify({ aud, exp, sub })));
  const k = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, enc.encode(h + '.' + c)));
  return `vapid t=${h}.${c}.${b64u(sig)}, k=${pubB64}`;
}
export async function newVapid() {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { pub: b64u(await crypto.subtle.exportKey('raw', k.publicKey)), jwk: await crypto.subtle.exportKey('jwk', k.privateKey) };
}

// ---------- الخادم ----------
const env = (k) => (typeof Deno !== 'undefined' ? Deno.env.get(k) : undefined);
const SB = env('SUPABASE_URL');
const KEY = env('SUPABASE_SERVICE_ROLE_KEY') || (() => { try { const j = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}'); return Object.values(j)[0]; } catch (_) { return undefined; } })();
const H = () => ({ apikey: KEY, ...(String(KEY).startsWith('eyJ') ? { Authorization: `Bearer ${KEY}` } : {}), 'Content-Type': 'application/json' });
const rest = async (path, init = {}) => { const r = await fetch(`${SB}/rest/v1/${path}`, { ...init, headers: { ...H(), ...(init.headers || {}) } }); if (!r.ok) throw new Error(path + ': ' + r.status + ' ' + await r.text()); const t = await r.text(); return t ? JSON.parse(t) : null; };
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const out = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function cfg() {
  let c = (await rest('push_cfg?id=eq.1&select=*'))?.[0];
  if (!c) throw new Error('شغّل تحديث قاعدة البيانات 22 أولاً');
  if (!c.vapid_pub || !c.vapid_jwk || !c.fn_url) {
    const v = c.vapid_pub && c.vapid_jwk ? { pub: c.vapid_pub, jwk: c.vapid_jwk } : await newVapid();
    c = (await rest('push_cfg?id=eq.1', { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ vapid_pub: v.pub, vapid_jwk: v.jwk, fn_url: `${SB}/functions/v1/push` }) }))[0];
  }
  return c;
}
async function handler(req) {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const b = await req.json().catch(() => ({}));
    const c = await cfg();
    if (b.action === 'key') return out({ key: c.vapid_pub });
    if (b.action !== 'send' || !b.secret || b.secret !== c.hook_secret) return out({ error: 'غير مسموح' }, 401);
    const subs = await rest('rpc/push_targets', { method: 'POST', body: JSON.stringify({ p_aud: b.aud || [], p_codes: b.codes || [], p_staff: b.staff || null }) }) || [];
    const msg = JSON.stringify({ title: b.title, body: b.body, tag: b.tag || 'tz', url: b.url || './', strong: !!b.strong });
    let ok = 0, gone = [];
    await Promise.all(subs.map(async (s) => {
      try {
        const r = await fetch(s.endpoint, { method: 'POST', headers: { Authorization: await vapidAuth(s.endpoint, c.vapid_pub, c.vapid_jwk, 'https://alnahas-est.github.io/tahdeer/'), TTL: '86400', Urgency: b.strong ? 'high' : 'normal', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream' }, body: await encrypt(msg, s.p256dh, s.auth) });
        if (r.status === 404 || r.status === 410) gone.push(s.id); else if (r.ok) ok++;
      } catch (_) { /* جهاز واحد ما يوقف الباقي */ }
    }));
    if (gone.length) await rest(`push_subs?id=in.(${gone.join(',')})`, { method: 'DELETE' });
    return out({ sent: ok, total: subs.length, removed: gone.length });
  } catch (e) { return out({ error: String(e?.message || e) }, 500); }
}
if (typeof Deno !== 'undefined') Deno.serve(handler);
