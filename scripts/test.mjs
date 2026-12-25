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
  'assets/vendor/fontawesome-solid.css',
  'assets/icon.svg',
]) {
  assert.ok(html.includes(ref), `index.html deve referenciar ${ref}`);
  assert.ok(existsSync(path.join(root, ref)), `${ref} deve existir`);
}
assert.ok(!html.includes('cdn.tailwindcss.com'), 'Tailwind não deve vir de CDN');
assert.ok(!html.includes('unpkg.com/peerjs'), 'PeerJS não deve vir de CDN');
assert.ok(!html.includes('qrcodejs/1.0.0/qrcode.min.js'), 'QRCode não deve vir de CDN');
assert.ok(!html.includes('cdnjs.cloudflare.com'), 'Font Awesome não deve vir de CDN');
// Todo ícone fa-* usado (HTML ou JS dinâmico) precisa existir no subset local,
// senão ele some offline sem erro visível.
const faCss = read('assets/vendor/fontawesome-solid.css');
assert.ok(faCss.includes('data:font/woff2;base64,'), 'fonte dos ícones deve estar embutida (offline)');
for (const icon of new Set([...html.matchAll(/fa-([a-z0-9-]+)/g)].map((m) => m[1]))) {
  if (icon === 'solid' || icon === 'spin') continue;
  assert.ok(faCss.includes(`.fa-${icon}::before`), `ícone fa-${icon} falta no subset fontawesome-solid.css`);
}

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


// --- Regressões da varredura v1.2.3 ---
// Versão exibida nos créditos acompanha o package.json.
assert.ok(html.includes(`id="app-version"`), 'créditos devem mostrar a versão');
assert.ok(html.includes(`>v${pkg.version}<`), 'versão dos créditos deve ser a do package.json');
const lock = JSON.parse(read('package-lock.json'));
assert.equal(lock.version, pkg.version, 'package-lock deve acompanhar a versão');
assert.equal(lock.packages[''].version, pkg.version, 'package-lock (raiz) deve acompanhar a versão');

// CSS compilado não pode ficar defasado das classes do HTML.
const tailwindCss = read('assets/tailwind.css');
assert.ok(tailwindCss.includes('.text-emerald-300{'), 'tailwind.css deve ter .text-emerald-300 (rode npm run build:css)');

for (const marker of [
  'clearPinFailures',
  'talkKey',
  '_talkToken',
  'app.stopTalk(); // microfone nunca fica aberto na reconexão',
  'microfone nunca fica aberto',
  'Senha\\s*:',
  '{2,72}',
  'id-pin-row',
  'max-height: 480px',
  'O aviso precisa aparecer ANTES da tela preta',
  'app.monitorAuthenticated && typeof data.viewerCount',
  'app.monitorAuthenticated && data.ping',
  'Lotado: fecha sem auth-failed',
  'name="referrer" content="no-referrer"',
]) {
  assert.ok(html.includes(marker), `index.html deve manter regressão: ${marker}`);
}
assert.ok(!html.includes('ondblclick="ui.toggleStealth()"'), 'furtivo não deve ter dblclick (reativaria após o toque duplo)');
assert.ok(!html.includes("if (['NotAllowedError','PermissionDeniedError','SecurityError'].includes(error?.name)) throw error;"),
  'permissão negada de um meio não pode impedir o fallback só-vídeo/só-áudio');

// ID completo/base/link: executa as funções puras extraídas do HTML.
const idFns = inlineScripts[0].match(/const getOrCreateSalt[\s\S]*?const acquireCameraStream/)[0]
  .replace(/const acquireCameraStream$/, '');
const store = new Map();
const sandbox = {
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
  },
  crypto: globalThis.crypto,
};
vm.createContext(sandbox);
vm.runInContext(idFns + ';this.__f = { normalizeCameraId, isFullCameraId, resolveCameraFullId, getOrCreateSalt };', sandbox);
const f = sandbox.__f;
assert.equal(f.normalizeCameraId('  CASA-ABC12345 '), 'casa-abc12345');
assert.equal(f.normalizeCameraId('https://exemplo.app/#id=casa-abc12345&pin=segredo'), 'casa-abc12345');
assert.equal(f.normalizeCameraId('SecurityCam\nID: casa-abc12345\nSenha: segredo'), 'casa-abc12345');
assert.equal(f.normalizeCameraId('https://exemplo.app/#id=casa%zz&pin=x'), 'casa%zz', '% inválido não pode lançar');
assert.ok(f.isFullCameraId('casa-abc12345'));
assert.ok(!f.isFullCameraId('casa'));
const full = f.resolveCameraFullId('casa');
assert.match(full, /^casa-[a-z0-9]{8}$/);
assert.equal(f.resolveCameraFullId('casa'), full, 'ID completo estável entre reinícios');
assert.equal(f.resolveCameraFullId(full), full, 'colar o ID completo da própria câmera não gera outro sufixo');
assert.equal(f.resolveCameraFullId('a'.repeat(64)).length, 73, 'base de 64 gera ID completo de 73 (aceito no ASSISTIR)');

// Electron: link com fragmento continua sendo o app; download sem path traversal.
assert.ok(electron.includes('APP_INDEX_PATHNAME'), 'Electron deve ignorar #fragmento ao reconhecer o app');
assert.ok(electron.includes('path.basename(item.getFilename()'), 'download deve usar só o nome do arquivo');

// prepare-android falha alto se assinatura/versão não entrarem no Gradle.
for (const marker of ['não entrou no build.gradle', 'não entrou no AndroidManifest.xml']) {
  assert.ok(prepareAndroid.includes(marker), `prepare-android deve conter ${marker}`);
}

console.log('Testes estruturais OK');
