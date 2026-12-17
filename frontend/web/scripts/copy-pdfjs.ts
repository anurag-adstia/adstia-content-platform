/**
 * Copies the files PDF.js loads at run time (its worker, character maps, standard fonts, image
 * decoders and colour profiles) into public/pdfjs/<version>/, where the File block's viewer
 * (src/components/blocks/PdfViewer.tsx) finds them. The folder is generated, not committed: `dev`
 * and `build` run this first. A versioned folder lets browsers keep the files for good.
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const pkgDir = dirname(require.resolve('pdfjs-dist/package.json'));
const { version } = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8')) as {
  version: string;
};

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'pdfjs');
const target = join(root, version);

// Folders of other PDF.js versions are left over from an upgrade: only this version is served.
if (existsSync(root)) {
  for (const entry of readdirSync(root)) {
    if (entry !== version) rmSync(join(root, entry), { recursive: true, force: true });
  }
}

mkdirSync(target, { recursive: true });
cpSync(join(pkgDir, 'legacy', 'build', 'pdf.worker.min.mjs'), join(target, 'pdf.worker.min.mjs'));
for (const folder of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) {
  cpSync(join(pkgDir, folder), join(target, folder), { recursive: true });
}
console.log(`PDF.js ${version} files copied to public/pdfjs/${version}`);
