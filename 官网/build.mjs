import {build} from 'esbuild'
import {copyFile, mkdir, readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const site = fileURLToPath(new URL('.', import.meta.url))
const output = join(site, '..', 'Build', 'WebsiteAssets')
const read = path => readFile(join(site, path), 'utf8')
const sample = await readFile(join(site, 'sample.png'))
const original = await readFile(join(site, '../代码/项目代码/Core/tests/Fixtures/MixedScript/00-OriginalThreeLines.png'))
assert(sample.equals(original), 'Screenshot must match the real test input')
const lines = JSON.parse(await read('sample-lines.json'))
const viewer = await read('viewer.js')
assert.equal(lines.length, 3)
// Only the replay data ships with the site. Check the full local receipt when available.
const receipt = await read('../.项目相关报告/混排回归/After/00-OriginalThreeLines.json').catch(error => {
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
  outfile: join(output, 'scene.js'),
  target: 'es2021'
})
const html = await read('index.html')
assert(html.includes('</head>'))
for (const [tag] of html.matchAll(/<a\b[^>]*>/gi)) {
  if (!/\shref\s*=\s*["'](?:https?:)?\/\//i.test(tag) || /\sdownload\b/i.test(tag)) continue
  assert.match(tag, /\starget\s*=\s*["']_blank["']/i)
  const rel = tag.match(/\srel\s*=\s*["']([^"']*)["']/i)?.[1].toLowerCase().split(/\s+/) ?? []
  assert(rel.includes('noopener') && !rel.includes('opener'), tag)
}
// 标题、跳转顺序与公开分数在本地构建和发布时一起核对。
const nav = html.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/)[1]
const links = [...nav.matchAll(/<a href="#([^"]+)">([^<]+)<\/a>/g)].map(match => match.slice(1))
const sections = [...html.matchAll(/<section\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)]
assert.deepEqual(links, sections.map(([, id, body]) => [id, body.match(/<h2\b[^>]*>([^<]+)<\/h2>/)[1]]))
const scores = sections.find(([, id]) => id === 'engineering-score')[2]
const rows = [...scores.matchAll(/<dt>[^<]+<span>(\d+) \/ 20<\/span><\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)]
assert.equal(rows.length, 5)
const points = rows.map(([, value, body]) => {
  const gaps = body.match(/<mark class="score-gap">待验/g)?.length ?? 0
  assert.equal(Number(value), 20 - 5 * gaps)
  return Number(value)
})
const total = points.reduce((sum, value) => sum + value, 0)
assert(scores.includes('<strong>' + total + '</strong> / 100'))
assert(scores.includes(points.join(' + ') + ' = ' + total))
assert(scores.includes('20 项，' + total / 5 + ' 项通过，<mark class="score-gap">' + (100 - total) / 5 + ' 项待验'))
await copyFile(join(site,'node_modules/three/LICENSE'), join(output,'THREE-LICENSE.txt'))
console.log('Built JobsOCR site with 3 verified OCR lines')
