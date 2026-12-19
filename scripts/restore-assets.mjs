// Binary assets (images, fonts) are stored base64-encoded in assets-b64/
// because this repo was created through an API that only accepts UTF-8
// text. Run this before deploying to materialise them into public/:
//   node scripts/restore-assets.mjs
// If you clone this repo locally you can instead commit the real binaries
// and delete assets-b64/ plus this script.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const SRC = 'assets-b64';
for (const name of readdirSync(SRC)) {
  if (!name.endsWith('.b64')) continue;
  const rel = name.slice(0, -4).replaceAll('__', '/');
  const dest = join('public', rel);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, Buffer.from(readFileSync(join(SRC, name), 'utf8'), 'base64'));
  console.log('restored', dest);
}
