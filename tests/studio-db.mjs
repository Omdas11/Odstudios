// Run with Node 24: node tests/studio-db.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/[[path]].js';

const db = new DatabaseSync(':memory:');
const schema = readFileSync(new URL('../migrations/0001_studio.sql', import.meta.url), 'utf8');
db.exec(schema);
db.exec(schema);
let user = { id: 'g:test', name: 'Test' };
const env = {
  LOGIN: { fetch: async () => Response.json({ user }) },
  SAVES: { prepare(sql) {
    const stmt = db.prepare(sql);
    function bind(...args) {
      if (sql.includes('?1')) args = [{ '?1': args[0] }];
      return { bind, run: () => stmt.run(...args), first: () => stmt.get(...args),
        all: () => ({ results: stmt.all(...args) }) };
    }
    return bind();
  } },
};
const origin = 'https://odstudios.pages.dev';
async function call(path, body, status = 200, method = body ? 'PUT' : 'GET') {
  const request = new Request(origin + '/api/' + path, {
    method, headers: { Origin: origin }, body: JSON.stringify(body),
  });
  const res = await onRequest({ request, env });
  assert.equal(res.status, status);
  return res.json();
}

const record = { device: crypto.randomUUID(), owner: user.id, ms: 500, best: 10 };
const games = ['orbitfall', 'missile-io', 'pocket'];
for (const game of games) {
  await call('player', { ...record, game });
  await call('player', { ...record, game, ms: 1, best: 12 });
  await call('player', { ...record, game, ms: 900, best: 0 });
}
const { records } = await call('player');
assert.deepEqual(records.map(r => r.game).sort(), games.map(g => 'player:' + g + ':' + record.device).sort());
for (const r of records) assert.deepEqual(JSON.parse(r.data), { ms: 900, best: 12 });
await call('player', { ...record, game: 'pocket', device: crypto.randomUUID() });
assert.equal((await call('player')).records.length, 4);
await call('player', { ...record, game: 'unknown' }, 400);
await call('player', { ...record, game: 'orbitfall', owner: 'another' }, 400);
await call('saves/orbitfall', { level: 1 });
await call('saves/orbitfall', { level: 2 });
assert.deepEqual(await call('saves/orbitfall'), { level: 2 });
for (const score of [45, 12]) await call('leaderboard/orbitfall', { score }, 200, 'POST');
assert.deepEqual(await call('leaderboard/orbitfall'), [{ name: 'Test', score: 45 }]);
assert.deepEqual(await call('visits', {}, 200, 'POST'), { count: 1 });
user = { id: 'g:other' };
assert.deepEqual((await call('player')).records, []);
assert.equal(await call('saves/orbitfall'), null);
user = null;
await call('player', undefined, 401);
await call('saves/orbitfall', undefined, 401);
db.close();
console.log('Studio database checks passed.');
