import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
await sharp(path.join(root, 'assets', 'icon.svg'))
  .resize(512, 512)
  .png()
  .toFile(path.join(root, 'assets', 'icon.png'));
console.log('assets/icon.png gerado (512x512)');
