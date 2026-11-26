import { readFile, access } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const required = [
  'index.html', 'styles.css', 'app.js', 'config.js', 'README.md',
  'DEPLOYMENT.md', 'TESTING.md', 'SECURITY_REVIEW.md',
  'supabase/schema.sql',
  ...Array.from({ length: 8 }, (_, i) => `supabase/migrations/20261126000${i + 1}_${[
    'secure_space_foundation','playroom','think_tank','conversation_room',
    'private_time_capsule','our_archive','challenge_board','little_surprises'
  ][i]}.sql`)
];
let failed = false;
for (const file of required) {
  try { await access(resolve(root, file)); console.log(`PASS file ${file}`); }
  catch { console.error(`FAIL missing ${file}`); failed = true; }
}
for (const file of ['app.js', 'config.js']) {
  const result = spawnSync(process.execPath, ['--check', resolve(root, file)], { encoding: 'utf8' });
  if (result.status === 0) console.log(`PASS syntax ${file}`);
  else { console.error(`FAIL syntax ${file}\n${result.stderr}`); failed = true; }
}
const config = await readFile(resolve(root, 'config.js'), 'utf8');
if (config.includes('YOUR-PROJECT-REF') || config.includes('YOUR_SUPABASE')) {
  console.log('INFO Supabase config is still placeholder; configure config.js before deployment.');
} else {
  console.log('INFO config.js has no known placeholder strings. Confirm it contains only the public anon/publishable key.');
}
console.log('NOTE This preflight is static only. It does not connect to Supabase or prove RLS behaviour.');
if (failed) process.exitCode = 1;
