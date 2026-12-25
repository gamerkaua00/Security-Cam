import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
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
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));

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
for (const permission of permissions) {
  if (!manifest.includes(permission)) {
    throw new Error(`prepare-android: permissão ${permission} não entrou no AndroidManifest.xml`);
  }
}
await writeFile(manifestPath, manifest);

// Versão e assinatura: o projeto android/ é gerado do zero no CI, então
// versionCode/versionName e a signingConfig precisam ser reaplicados aqui.
// versionCode sempre crescente (base + número da execução) para o Android
// aceitar atualizar por cima; assinatura release vem da chave fixa KMZ via
// variáveis de ambiente (secrets), nunca de chave debug gerada no runner.
const runNumber = Number.parseInt(process.env.GITHUB_RUN_NUMBER || '0', 10) || 0;
const versionCode = 10000 + runNumber;
const versionName = runNumber ? `${pkg.version}+${runNumber}` : pkg.version;

const gradlePath = path.join(androidDir, 'app', 'build.gradle');
let gradle = await readFile(gradlePath, 'utf8');
gradle = gradle
  .replace(/versionCode\s+\d+/, `versionCode ${versionCode}`)
  .replace(/versionName\s+"[^"]*"/, `versionName "${versionName}"`);

if (!gradle.includes('KMZ_SIGNING')) {
  gradle = gradle.replace(
    '    buildTypes {',
    `    // KMZ_SIGNING: assinatura release com a chave fixa KMZ (env/secrets).
    signingConfigs {
        release {
            def kmzKeystore = System.getenv('KMZ_KEYSTORE_FILE')
            if (kmzKeystore) {
                storeFile file(kmzKeystore)
                storePassword System.getenv('KMZ_KEYSTORE_PASSWORD')
                keyAlias System.getenv('KMZ_KEY_ALIAS')
                keyPassword System.getenv('KMZ_KEY_PASSWORD')
                storeType 'PKCS12'
            }
        }
    }
    buildTypes {`,
  );
  gradle = gradle.replace(
    /(buildTypes \{\s*release \{)/,
    `$1
            if (System.getenv('KMZ_KEYSTORE_FILE')) {
                signingConfig signingConfigs.release
            }`,
  );
}
// Se o template do Capacitor mudar o formato, falhar aqui é melhor do que
// gerar APK sem assinatura KMZ ou com versionCode que não atualiza por cima.
for (const marker of ['KMZ_SIGNING', 'signingConfigs.release', `versionCode ${versionCode}`, `versionName "${versionName}"`]) {
  if (!gradle.includes(marker)) {
    throw new Error(`prepare-android: "${marker}" não entrou no build.gradle`);
  }
}
await writeFile(gradlePath, gradle);

// Ícones do launcher gerados de assets/icon.svg. O ícone adaptativo
// (mipmap-anydpi-v26) é o que o Android moderno mostra: sem reescrever o
// XML dele e o foreground no tamanho certo (108dp), sobra o ícone padrão
// do Capacitor/Cordova gerado pelo cap add.
const resDir = path.join(androidDir, 'app', 'src', 'main', 'res');
const iconSvg = path.join(root, 'assets', 'icon.svg');
const legacySizes = {
  'mipmap-mdpi': 48,
  'mipmap-hdpi': 72,
  'mipmap-xhdpi': 96,
  'mipmap-xxhdpi': 144,
  'mipmap-xxxhdpi': 192,
};
const foregroundSizes = {
  'mipmap-mdpi': 108,
  'mipmap-hdpi': 162,
  'mipmap-xhdpi': 216,
  'mipmap-xxhdpi': 324,
  'mipmap-xxxhdpi': 432,
};
for (const [folder, size] of Object.entries(legacySizes)) {
  const dir = path.join(resDir, folder);
  await mkdir(dir, { recursive: true });
  for (const name of ['ic_launcher.png', 'ic_launcher_round.png']) {
    await sharp(iconSvg).resize(size, size).png().toFile(path.join(dir, name));
  }
}
for (const [folder, size] of Object.entries(foregroundSizes)) {
  const dir = path.join(resDir, folder);
  await mkdir(dir, { recursive: true });
  // Foreground com respiro (72%) sobre transparente: a máscara adaptativa
  // recorta as bordas, então o desenho inteiro precisa caber na área segura.
  const inner = Math.round(size * 0.72);
  const offset = Math.round((size - inner) / 2);
  const art = await sharp(iconSvg).resize(inner, inner).png().toBuffer();
  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: art, left: offset, top: offset }])
    .png()
    .toFile(path.join(dir, 'ic_launcher_foreground.png'));
}

const adaptiveDir = path.join(resDir, 'mipmap-anydpi-v26');
await mkdir(adaptiveDir, { recursive: true });
const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
await writeFile(path.join(adaptiveDir, 'ic_launcher.xml'), adaptiveXml);
await writeFile(path.join(adaptiveDir, 'ic_launcher_round.xml'), adaptiveXml);

const valuesDir = path.join(resDir, 'values');
await mkdir(valuesDir, { recursive: true });
await writeFile(
  path.join(valuesDir, 'ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#071A12</color>
</resources>
`,
);

// Remove os vetores padrão do template (fundo quadriculado e foreground
// genérico) para nenhum caminho de recurso cair no ícone padrão.
await rm(path.join(resDir, 'drawable', 'ic_launcher_background.xml'), { force: true });
await rm(path.join(resDir, 'drawable-v24', 'ic_launcher_foreground.xml'), { force: true });

console.log(
  `Android preparado: permissões, ícones de assets/icon.svg, versionCode ${versionCode}, versionName ${versionName}.`,
);
