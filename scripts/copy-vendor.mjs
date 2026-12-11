// Copia o login do Firebase (builds "compat" para <script>) e o three.js para public/shared/vendor/,
// para os jogos e o app funcionarem sem CDN/offline. O Firestore é usado pela API REST (shared/nuvem.js).
import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const out = join(process.cwd(), 'public', 'shared', 'vendor');
mkdirSync(out, { recursive: true });

const firebase = dirname(require.resolve('firebase/package.json'));
for (const f of ['firebase-app-compat.js', 'firebase-auth-compat.js']) {
  copyFileSync(join(firebase, f), join(out, f));
  console.log(`${f} → public/shared/vendor/`);
}
const three = dirname(require.resolve('three/package.json'));
copyFileSync(join(three, 'build', 'three.min.js'), join(out, 'three.min.js'));
console.log('three.min.js → public/shared/vendor/');
