import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const androidDir = path.join(root, 'android');
const capBin = path.join(
  root,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'cap.cmd' : 'cap',
);

if (!existsSync(androidDir)) {
  execFileSync(capBin, ['add', 'android'], { cwd: root, stdio: 'inherit' });
}

const manifestPath = path.join(
  androidDir,
  'app',
  'src',
  'main',
  'AndroidManifest.xml',
);
let manifest = await readFile(manifestPath, 'utf8');

const permissions = [
  'android.permission.CAMERA',
  'android.permission.RECORD_AUDIO',
  'android.permission.MODIFY_AUDIO_SETTINGS',
  'android.permission.WAKE_LOCK',
  'android.permission.VIBRATE',
];
for (const permission of permissions) {
  if (!manifest.includes(permission)) {
    manifest = manifest.replace(
      '</manifest>',
      `    <uses-permission android:name="${permission}" />\n</manifest>`,
    );
  }
}

const features = [
  '<uses-feature android:name="android.hardware.camera" android:required="false" />',
  '<uses-feature android:name="android.hardware.camera.autofocus" android:required="false" />',
  '<uses-feature android:name="android.hardware.microphone" android:required="false" />',
];
for (const feature of features) {
  const name = feature.match(/android:name="([^"]+)"/)[1];
  if (!manifest.includes(name)) {
    manifest = manifest.replace('</manifest>', `    ${feature}\n</manifest>`);
  }
}
await writeFile(manifestPath, manifest);

// Launcher icons gerados do SVG versionado (o projeto android/ em si não é versionado).
const densities = {
  'mipmap-mdpi': 48,
  'mipmap-hdpi': 72,
  'mipmap-xhdpi': 96,
  'mipmap-xxhdpi': 144,
  'mipmap-xxxhdpi': 192,
};
const resDir = path.join(androidDir, 'app', 'src', 'main', 'res');
for (const [folder, size] of Object.entries(densities)) {
  const dir = path.join(resDir, folder);
  await mkdir(dir, { recursive: true });
  for (const name of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
    await sharp(path.join(root, 'assets', 'icon.svg'))
      .resize(size, size)
      .png()
      .toFile(path.join(dir, name));
  }
}

console.log('Android preparado: permissões de câmera/microfone/wake lock/vibração e ícones.');
