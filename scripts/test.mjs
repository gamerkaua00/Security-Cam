import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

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

// O script principal precisa ao menos compilar e todas as referências de DOM
// usadas por ele devem apontar para IDs existentes e únicos.
const inlineScripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
assert.equal(inlineScripts.length, 1, 'index.html deve ter um script principal inline');
new vm.Script(inlineScripts[0], { filename: 'index-inline.js' });
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
assert.equal(new Set(ids).size, ids.length, 'index.html não deve ter IDs duplicados');
const idSet = new Set(ids);
for (const match of inlineScripts[0].matchAll(/getElementById\('([^']+)'\)/g)) {
  assert.ok(idSet.has(match[1]), `getElementById('${match[1]}') deve existir no HTML`);
}
for (const marker of [
  'auth-challenge',
  'auth-response',
  'monitorAuthenticated',
  'pendingCall',
  'authFailed',
  'startQualityMonitor',
  'sc_events_v1',
  'sc_motion_sensitivity',
  'COPIAR ID E SENHA',
  'COPIAR ID COMPLETO',
  'camera-actions',
  'normalizeCameraId',
  'acquireCameraStream',
  'somente vídeo',
  'somente áudio',
  '.hidden { display: none !important; }',
  'Permissão de câmera/microfone negada',
]) {
  assert.ok(html.includes(marker), `index.html deve manter ${marker}`);
}
assert.ok(!html.includes("conn.send({ type: 'auth-response', pin"), 'a senha não deve trafegar na autenticação');

const electron = read('electron/main.cjs');
for (const marker of ['requestSingleInstanceLock', "app.getPath('downloads')", 'contextIsolation: true', 'nodeIntegration: false']) {
  assert.ok(electron.includes(marker), `electron/main.cjs deve manter ${marker}`);
}
assert.ok(!electron.includes("'mediaKeySystem'"), 'Electron não deve pedir permissão DRM desnecessária');
assert.ok(!electron.includes("'notifications'"), 'Electron não deve pedir permissão de notificação desnecessária');

const workflow = read('.github/workflows/build-apps.yml');
for (const marker of ['assembleDebug', 'windows-latest', 'upload-artifact']) {
  assert.ok(workflow.includes(marker), `workflow deve conter ${marker}`);
}

// Ícone/assinatura Android: regressão aqui volta o ícone padrão e obriga
// desinstalar a cada atualização.
const prepareAndroid = read('scripts/prepare-android.mjs');
for (const marker of [
  'assets/icon.svg',
  'ic_launcher_foreground.png',
  'mipmap-anydpi-v26',
  'ic_launcher_background',
  'KMZ_SIGNING',
  'KMZ_KEYSTORE_FILE',
  '10000 + runNumber',
]) {
  assert.ok(prepareAndroid.includes(marker), `prepare-android deve conter ${marker}`);
}
const signedWorkflow = read('docs/build-apps.yml');
for (const marker of [
  'publish_release',
  'assembleRelease',
  'KMZ_KEYSTORE_BASE64',
  'KMZ_KEYSTORE_PASSWORD',
  'KMZ_KEY_ALIAS',
  'KMZ_KEY_PASSWORD',
  'SecurityCam-android.apk',
]) {
  assert.ok(signedWorkflow.includes(marker), `workflow assinado deve conter ${marker}`);
}
assert.ok(pkg.scripts['windows:exe'].includes('prepare:icon'), 'EXE deve gerar ícone de assets/icon.svg');
assert.ok(pkg.build.win.icon === 'assets/icon.png', 'EXE deve usar assets/icon.png');

console.log('Testes estruturais OK');
