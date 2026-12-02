// Copia o supabase-js (build UMD) para public/shared/vendor/, para os jogos e o app funcionarem sem CDN/offline.
import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const pkgDir = dirname(require.resolve('@supabase/supabase-js/package.json'));
const out = join(process.cwd(), 'public', 'shared', 'vendor');
mkdirSync(out, { recursive: true });
copyFileSync(join(pkgDir, 'dist', 'umd', 'supabase.js'), join(out, 'supabase.js'));
const three = dirname(require.resolve('three/package.json'));
copyFileSync(join(three, 'build', 'three.min.js'), join(out, 'three.min.js'));
console.log('three.min.js → public/shared/vendor/');
console.log('supabase.js → public/shared/vendor/');
