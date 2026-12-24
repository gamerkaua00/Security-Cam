import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(root, rel), 'utf8');

for (const rel of [
  'electron/main.cjs',
  'scripts/prepare-web.mjs',
  'scripts/prepare-android.mjs',
  'scripts/generate-icon.mjs',
  'tailwind.config.cjs',
]) {
  execFileSync(process.execPath, ['--check', path.join(root, rel)]);
}

const pkg = JSON.parse(read('package.json'));
for (const [name, version] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
  assert.match(version, /^\d+\.\d+\.\d+$/, `${name} deve ter versão fixada`);
}

const html = read('index.html');
for (const ref of [
  'assets/tailwind.css',
  'assets/vendor/peerjs.min.js',
  'assets/vendor/qrcode.min.js',
  'assets/icon.svg',
]) {
  assert.ok(html.includes(ref), `index.html deve referenciar ${ref}`);
  assert.ok(existsSync(path.join(root, ref)), `${ref} deve existir`);
}
assert.ok(!html.includes('cdn.tailwindcss.com'), 'Tailwind não deve vir de CDN');
assert.ok(!html.includes('unpkg.com/peerjs'), 'PeerJS não deve vir de CDN');
assert.ok(!html.includes('qrcodejs/1.0.0/qrcode.min.js'), 'QRCode não deve vir de CDN');

// Recursos de segurança/comportamento que não podem regredir no empacotamento.
for (const marker of ['crypto.subtle', 'getUserMedia', 'MediaRecorder', 'navigator.vibrate']) {
  assert.ok(html.includes(marker), `index.html deve manter ${marker}`);
}

const workflow = read('.github/workflows/build-apps.yml');
for (const marker of ['assembleDebug', 'windows-latest', 'upload-artifact', 'softprops/action-gh-release']) {
  assert.ok(workflow.includes(marker), `workflow deve conter ${marker}`);
}

console.log('Testes estruturais OK');
