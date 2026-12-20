// ODStudios /api/* backend (Cloudflare Pages Functions).
//
// Reconstructed 2026-12-19 from the live site's client contract after the
// original source was lost (built with Astra, direct upload, no repo).
// Behaviour matches the live deployment it replaces:
//   GET  /api/auth/google    -> Google sign-in (forwarded to missile-io)
//   GET  /api/auth/callback  -> OAuth callback (forwarded to missile-io)
//   GET  /api/auth/me        -> { user } or 401 { user: null }
//   POST /api/auth/logout    -> sign out (same-origin only)
//   GET  /api/saves/orbitfall -> saved run JSON, null, or 401 { user: null }
//   PUT  /api/saves/orbitfall -> store saved run (same-origin only)
//   POST /api/visits          -> { count } unique-visitor counter
//
// Bindings (see wrangler.toml / Pages project settings):
//   LOGIN  service binding to the missile-io Worker, which owns Google
//          OAuth and the sessions table. Forwarding the request unchanged
//          keeps the odstudios origin, so the OAuth redirect URI and the
//          session cookie land on this domain.
//   SAVES  D1 database orbitfall-scores, table game_saves(owner, game,
//          data, updated). Owner is the missile-io user id (g:<sub>).

const NO_STORE = { 'Cache-Control': 'private, no-store' };

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...NO_STORE, ...headers },
  });
}

function sameOrigin(request) {
  const origin = request.headers.get('Origin');
  return !!origin && origin === new URL(request.url).origin;
}

async function currentUser(env, request) {
  if (!env.LOGIN) return null;
  const meUrl = new URL('/api/auth/me', request.url);
  const res = await env.LOGIN.fetch(meUrl, {
    headers: { Cookie: request.headers.get('Cookie') || '' },
  }).catch(() => null);
  if (!res || !res.ok) return null;
  const data = await res.json().catch(() => null);
  return data && data.user ? data.user : null;
}

async function handleSaves(env, request) {
  const user = await currentUser(env, request);
  if (!user) return json({ user: null }, 401);
  if (!env.SAVES) return json({ error: 'saves unavailable' }, 503);

  if (request.method === 'GET') {
    const row = await env.SAVES.prepare(
      'SELECT data FROM game_saves WHERE owner = ? AND game = ?'
    ).bind(user.id, 'orbitfall').first();
    if (!row) return json(null);
    try {
      return json(JSON.parse(row.data));
    } catch {
      return json(null);
    }
  }

  if (request.method === 'PUT') {
    if (!sameOrigin(request)) return json({}, 403);
    const text = await request.text();
    if (text.length > 100000) return json({ error: 'save too large' }, 413);
    try {
      JSON.parse(text);
    } catch {
      return json({ error: 'invalid save' }, 400);
    }
    await env.SAVES.prepare(
      'INSERT INTO game_saves (owner, game, data, updated) VALUES (?, ?, ?, ?) ' +
      'ON CONFLICT(owner, game) DO UPDATE SET data = excluded.data, updated = excluded.updated'
    ).bind(user.id, 'orbitfall', text, Date.now()).run();
    return json({ ok: true });
  }

  return json({}, 405);
}

async function handleVisits(env, request) {
  if (request.method !== 'POST') return json({}, 405);
  if (!sameOrigin(request)) return json({}, 403);
  if (!env.SAVES) return json({ error: 'counter unavailable' }, 503);
  await env.SAVES.prepare(
    'CREATE TABLE IF NOT EXISTS site_stats (key TEXT PRIMARY KEY, value INTEGER NOT NULL)'
  ).run();
  const cookie = request.headers.get('Cookie') || '';
  const seen = /(?:^|;\s*)ods_vid=/.test(cookie);
  const ua = request.headers.get('User-Agent') || '';
  const isBot = /bot|crawl|spider|slurp|preview/i.test(ua);
  if (!seen && !isBot) {
    await env.SAVES.prepare(
      "INSERT INTO site_stats (key, value) VALUES ('visitors', 1) " +
      'ON CONFLICT(key) DO UPDATE SET value = value + 1'
    ).run();
  }
  const row = await env.SAVES.prepare(
    "SELECT value FROM site_stats WHERE key = 'visitors'"
  ).first();
  const headers = {};
  if (!seen) {
    headers['Set-Cookie'] =
      'ods_vid=' + crypto.randomUUID() +
      '; Path=/; Max-Age=31536000; SameSite=Lax; Secure; HttpOnly';
  }
  return json({ count: row ? row.value : 0 }, 200, headers);
}

async function handleOrbitfallLeaderboard(env, request) {
  if (!env.SAVES) return json({ error: 'leaderboard unavailable' }, 503);
  await env.SAVES.prepare(
    'CREATE TABLE IF NOT EXISTS scores (id TEXT PRIMARY KEY, name TEXT NOT NULL, score INTEGER NOT NULL, created INTEGER NOT NULL)'
  ).run();
  if (request.method === 'GET') {
    const { results } = await env.SAVES.prepare(
      'SELECT name, score FROM scores ORDER BY score DESC, created ASC LIMIT 10'
    ).all();
    return json(results || []);
  }
  if (request.method === 'POST') {
    if (!sameOrigin(request)) return json({}, 403);
    const user = await currentUser(env, request);
    if (!user) return json({ user: null }, 401);
    const body = await request.json().catch(() => null);
    const score = body && body.score;
    if (!Number.isInteger(score) || score < 0 || score > 1000000) {
      return json({ error: 'invalid score' }, 400);
    }
    const name = String(user.name || user.displayName || 'Player').slice(0, 60);
    await env.SAVES.prepare(
      'INSERT INTO scores (id, name, score, created) VALUES (?, ?, ?, ?) ' +
      'ON CONFLICT(id) DO UPDATE SET name = excluded.name, ' +
      'score = MAX(scores.score, excluded.score), ' +
      'created = CASE WHEN excluded.score > scores.score THEN excluded.created ELSE scores.created END'
    ).bind(user.id, name, score, Date.now()).run();
    const row = await env.SAVES.prepare(
      'SELECT score FROM scores WHERE id = ?'
    ).bind(user.id).first();
    return json({ ok: true, best: row ? row.score : score });
  }
  return json({}, 405);
}

export async function onRequest(context) {
  const { request, env } = context;
  const { pathname } = new URL(request.url);

  if (pathname === '/api/player') {
    if (!['GET','PUT'].includes(request.method)) return json({},405);
    if (request.method === 'PUT' && !sameOrigin(request)) return json({},403);
    const user = await currentUser(env,request);
    if (!user) return json({user:null},401);
    const games = ['orbitfall','missile-io','pocket'];
    if (request.method === 'PUT') {
      const body = await request.json().catch(()=>null);
      if (!body || body.owner !== user.id || !games.includes(body.game) ||
          !/^[a-f0-9-]{36}$/.test(body.device) ||
          !Number.isSafeInteger(body.ms) || body.ms < 0 || body.ms > 1e12 ||
          !Number.isSafeInteger(body.best) || body.best < 0 || body.best > 1e9) return json({},400);
      // Per-device cumulative counters make retries and out-of-order pagehide sends idempotent.
      await env.SAVES.prepare(`INSERT INTO game_saves (owner,game,data,updated) VALUES(?,?,?,?)
        ON CONFLICT(owner,game) DO UPDATE SET data=json_object(
          'ms',max(json_extract(game_saves.data,'$.ms'),json_extract(excluded.data,'$.ms')),
          'best',max(json_extract(game_saves.data,'$.best'),json_extract(excluded.data,'$.best'))),
          updated=excluded.updated`).bind(user.id,'player:'+body.game+':'+body.device,
          JSON.stringify({ms:body.ms,best:body.best}),Date.now()).run();
      return json({ok:true});
    }
    const {results} = await env.SAVES.prepare("SELECT game,data FROM game_saves WHERE owner=? AND game LIKE 'player:%'").bind(user.id).all();
    return json({user:{id:user.id,name:user.name},records:results});
  }

  if (pathname === '/api/visits') {
    return handleVisits(env, request);
  }

  if (pathname === '/api/leaderboard/orbitfall') {
    return handleOrbitfallLeaderboard(env, request);
  }

  if (pathname === '/api/saves/orbitfall') {
    return handleSaves(env, request);
  }

  if (pathname === '/api/runs' || pathname === '/api/leaderboard') {
    if (request.method !== 'GET' && !sameOrigin(request)) return json({}, 403);
    return env.LOGIN.fetch(request);
  }

  if (pathname.startsWith('/api/auth/')) {
    if (request.method !== 'GET' && !sameOrigin(request)) {
      return json({}, 403);
    }
    if (!env.LOGIN) {
      return pathname === '/api/auth/me'
        ? json({ user: null }, 401)
        : json({ error: 'sign-in unavailable' }, 503);
    }
    const res = await env.LOGIN.fetch(request);
    const headers = new Headers(res.headers);
    // Keep the registered callback URL and return only game logins to the game.
    const origin = new URL(request.url).origin;
    const flag = 'missile_return';
    const attrs = 'Path=/api/auth/callback; Secure; HttpOnly; SameSite=Lax';
    if (pathname === '/api/auth/google') {
      const game = request.headers.get('Referer')?.startsWith(origin + '/missile-io/');
      headers.append('Set-Cookie', flag + '=1; ' + attrs + '; Max-Age=' + (game ? 600 : 0));
    }
    if (pathname === '/api/auth/callback' &&
        request.headers.get('Cookie')?.split(/; */).includes(flag + '=1')) {
      headers.append('Set-Cookie', flag + '=; ' + attrs + '; Max-Age=0');
      if (headers.has('Location')) {
        const target = new URL(headers.get('Location'), origin);
        if (target.origin === origin && target.pathname === '/') {
          target.pathname = '/missile-io/';
          headers.set('Location', target.href);
        }
      }
    }
    for (const [k, v] of Object.entries(NO_STORE)) headers.set(k, v);
    return new Response(res.body, { status: res.status, headers });
  }

  const user = await currentUser(env, request);
  if (!user) return json({ user: null }, 401);
  return json({}, 404);
}
