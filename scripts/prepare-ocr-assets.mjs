import { copyFile, mkdir, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'public', 'ocr');
const packageDir = (name) => dirname(require.resolve(`${name}/package.json`));
await mkdir(output, { recursive: true });
await copyFile(join(packageDir('tesseract.js'), 'dist', 'worker.min.js'), join(output, 'worker.min.js'));
await copyFile(join(packageDir('tesseract.js'), 'dist', 'worker.min.js.LICENSE.txt'), join(output, 'worker.min.js.LICENSE.txt'));
await copyFile(join(packageDir('tesseract.js'), 'LICENSE.md'), join(output, 'TESSERACT-JS-LICENSE'));
const core = packageDir('tesseract.js-core');
// Each feature-detected .wasm.js variant embeds its WASM binary.
for (const file of await readdir(core)) {
    if (file.endsWith('.wasm.js')) await copyFile(join(core, file), join(output, file));
}
await copyFile(join(packageDir('@tesseract.js-data/eng'), '4.0.0_best_int', 'eng.traineddata.gz'), join(output, 'eng.traineddata.gz'));
await copyFile(join(core, 'LICENSE'), join(output, 'TESSERACT-CORE-LICENSE'));
console.log('Prepared local OCR worker, cores, and English language data.');
