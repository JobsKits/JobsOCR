import {build} from 'esbuild'
import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const site = fileURLToPath(new URL('.', import.meta.url))
const output = join(site, 'Dist')
const read = path => readFile(join(site, path), 'utf8')
const sample = await readFile(join(site, 'sample.png'))
const original = await readFile(join(site, '../代码/项目代码/Core/tests/Fixtures/MixedScript/00-OriginalThreeLines.png'))
assert(sample.equals(original), 'Screenshot must match the real test input')
const lines = JSON.parse(await read('sample-lines.json'))
const viewer = await read('viewer.js')
assert.equal(lines.length, 3)
// Only the replay data ships with the site. Check the full local receipt when available.
const receipt = await read('../项目相关报告/混排回归/After/00-OriginalThreeLines.json').catch(error => {
  if (error.code !== 'ENOENT') throw error
  return null
})
if (receipt !== null) {
  const report = JSON.parse(receipt)
  assert.equal(report.ok, true)
  assert.deepEqual(lines, report.lines.map(({text, bbox, confidence}) => ({text, bbox, confidence})))
}
for (const {text, bbox, confidence} of lines) {
  assert(viewer.includes(JSON.stringify(text)))
  assert(viewer.includes(JSON.stringify(bbox)))
  assert(viewer.includes(String(confidence).slice(1)))
}
await mkdir(output, {recursive:true})
await build({
  absWorkingDir: site,
  entryPoints: ['scene.js'],
  bundle: true,
  minify: true,
  outfile: 'Dist/scene.js',
  target: 'es2021'
})
const html = await read('index.html')
assert(html.includes('</head>'))
await writeFile(join(output, 'index.html'), html.replace('</head>', '  <script src="./scene.js" defer></script>\n</head>'))
for (const file of ['viewer.js', 'style.css', 'sample.png']) {
  await copyFile(join(site,file), join(output,file))
}
await copyFile(join(site,'node_modules/three/LICENSE'), join(output,'THREE-LICENSE.txt'))
console.log('Built JobsOCR site with 3 verified OCR lines')
