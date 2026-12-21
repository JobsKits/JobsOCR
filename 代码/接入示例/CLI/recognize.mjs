// JobsOCR · Created by Jobs.
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const core = new URL('../../项目代码/Core/', import.meta.url);
const [binary, runtime, image = fileURLToPath(new URL('tests/Fixtures/MixedScript/00-OriginalThreeLines.png', core)),
  models = fileURLToPath(new URL('Models/', core))] = process.argv.slice(2);

if (!binary || !runtime) {
  console.error('usage: node recognize.mjs <jobs-ocr> <runtime-library> [image] [models]');
  process.exitCode = 2;
} else {
  try {
    const json = execFileSync(realpathSync(binary), [runtime, models, image], {
      encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, timeout: 120000
    });
    const result = JSON.parse(json);
    if (result.ok !== true || typeof result.text !== 'string') throw new Error('OCR failed');
    console.log(result.text);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
