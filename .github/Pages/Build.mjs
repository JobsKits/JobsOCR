import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const site = join(root, '.官网')
const assets = join(root, 'Build/WebsiteAssets')
const output = resolve(process.argv[2])
// 从空目录开始，只有公开资源可以进入 Pages 制品。
mkdirSync(output)
const files = [
  'index.html',
  'sample.png',
  'scene.js',
  'style.css',
  'viewer.js',
  'preferences.js',
  'THREE-LICENSE.txt',
]

for (const file of files) {
  const source = file === 'scene.js' || file === 'THREE-LICENSE.txt' ? assets : site
  const path = join(source, file)
  if (realpathSync(path) !== path || !lstatSync(path).isFile()) throw new Error('Invalid site file ' + file)
  const destination = join(output, file)
  mkdirSync(dirname(destination), { recursive: true })
  let data = readFileSync(path)
  if (!data.length) throw new Error('Empty site file ' + file)
  if (file === 'index.html') {
    const html = data.toString('utf8')
    if (!html.includes('</head>')) throw new Error('Invalid site entry')
    data = html.replace('</head>', '  <script src="./scene.js" defer></script>\n</head>')
  }
  writeFileSync(destination, data, { flag: 'wx' })
}
