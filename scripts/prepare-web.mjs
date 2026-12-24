import { cp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const www = path.join(root, 'www');

await rm(www, { recursive: true, force: true });
await mkdir(www, { recursive: true });
await cp(path.join(root, 'index.html'), path.join(www, 'index.html'));
await cp(path.join(root, 'assets'), path.join(www, 'assets'), { recursive: true });
console.log('www/ preparado a partir de index.html + assets/');
