import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp, readFile, readdir, rm} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const site = join(root, '.官网')
const {chromium} = createRequire(join(site, 'package.json'))('playwright-core')
const lines = JSON.parse(await readFile(join(site, 'sample-lines.json'), 'utf8'))
const temp = await mkdtemp(join(tmpdir(), 'jobsocr-demo-'))
const output = join(temp, 'site')
const home = 'https://jobskits.github.io/JobsOCR/'
let browser

async function check({width, pages = false, fallback = false, dark = false, reduced = false}) {
  const hasTouch = width < 600
  const page = await browser.newPage({
    locale: 'zh-CN', viewport: {width, height: hasTouch ? 844 : 900}, hasTouch,
    colorScheme: dark ? 'dark' : 'light', reducedMotion: reduced ? 'reduce' : 'no-preference'
  })
  page.setDefaultTimeout(4500)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('requestfailed', r => errors.push(r.url()))
  // Chrome's actual clipboard must stay untouched.
  await page.addInitScript(({fallback}) => {
    Object.defineProperty(navigator, 'clipboard', {value: {writeText: async text => {window.copied = text}}})
    if (fallback) {
      const supports = CSS.supports.bind(CSS)
      CSS.supports = (...args) => args[0] !== 'perspective' && supports(...args)
    }
  }, {fallback})
  const files = await readdir(output)
  await page.route(/^https?:/, async route => {
    const url = route.request().url()
    const file = url.slice(home.length) || 'index.html'
    if (pages && url.startsWith(home) && files.includes(file)) {
      return route.fulfill({path: join(output, file)})
    }
    errors.push(url)
    return route.abort()
  })
  const at = s => page.locator(s)
  const press = s => hasTouch ? at(s).tap() : at(s).click()
  await page.goto(pages ? home : pathToFileURL(join(site, 'index.html')).href)
  if (!fallback) await at('[data-renderer="three-css3d"]').waitFor()
  else assert.equal(await at('#stage').getAttribute('data-renderer'), null)
  assert.equal(await at('[data-step][aria-pressed="true"]').getAttribute('data-step'), '1')
  assert.equal(await at('#picked').textContent(), lines[0].text)
  await press('#replay')
  if (!reduced) {
    await at('[data-step="0"][aria-pressed="true"]').waitFor()
    await at('[data-step="1"][aria-pressed="true"]').waitFor()
  }
  await at('[data-step="2"][aria-pressed="true"]').waitFor()
  for (const step of [2, 0, 1]) {
    await press('[data-step="' + step + '"]')
    const n = (step + 1) % lines.length
    await press('.sheet.selected [data-row="' + n + '"]')
    assert.equal(await at('#picked').textContent(), lines[n].text)
    assert((await at('#metrics').textContent()).includes((lines[n].confidence * 100).toFixed(2) + '%'))
    assert((await at('#coordinate').textContent()).includes(lines[n].bbox.map(Math.round).join(', ')))
    assert.equal(await at('[data-row="' + n + '"][aria-pressed="true"]').count(), 5)
  }
  await press('[data-copy="line"]')
  assert.equal(await page.evaluate(() => window.copied), lines[2].text)
  if (!hasTouch) {
    const row = await at('.sheet.selected [data-row="1"]').boundingBox()
    const initial = await at('.selected').getAttribute('style')
    await page.mouse.move(row.x + row.width / 2, row.y + row.height / 2)
    await page.mouse.down()
    await page.mouse.move(row.x + row.width / 2 + 45, row.y + row.height / 2, {steps: 6})
    await page.mouse.up()
    assert.notEqual(await at('.selected').getAttribute('style'), initial)
    assert.equal(await at('#picked').textContent(), lines[2].text, 'Dragging must not select a row')
    await at('#stage').press('Enter')
    assert.equal(await at('.selected').getAttribute('style'), initial)
    await at('#stage').press('ArrowLeft')
    assert.notEqual(await at('.selected').getAttribute('style'), initial)
    await press('#reset')
    await at('.selected [data-row="1"]').press('Enter')
    assert.equal(await at('#picked').textContent(), lines[1].text)
  }
  await press('#page [data-row="0"]')
  assert.equal(await at('#picked').textContent(), lines[0].text)
  await press('#lines [data-row="1"]')
  assert.equal(await at('#picked').textContent(), lines[1].text)
  for (const mode of ['markdown', 'json', 'text']) {
    await press('[data-format="' + mode + '"]')
    const value = await at('#payload').textContent()
    if (mode === 'json') {
      assert.deepEqual(JSON.parse(value).lines.map(({text,bbox,confidence}) => ({text,bbox,confidence})), lines)
    } else {
      assert.equal(value, mode === 'text' ? lines.map(l => l.text).join('\n') : '## ' + lines.map(l => l.text).join('\n\n'))
    }
    await press('[data-copy="export"]')
    assert.equal(await page.evaluate(() => window.copied), value)
  }
  assert.equal(await at('#platforms button').count(), 8)
  for (const [index, call] of ['jobs-ocr ', 'jobs-ocr.exe', 'jobs_ocr::recognizeFile', 'recognize(data:', 'JobsOCR.recognizeFile', 'ocr.recognizeFile', 'ocr.recognizeFile', 'ocr.recognize_file'].entries()) {
    await at('#platforms button').nth(index).click()
    assert((await at('#snippet').textContent()).includes(call))
    if (index === 3) {
      const apple = await at('#detail').textContent()
      assert(apple.includes('./bazelw build //:ocr_ios') && apple.includes('JobsOCRCore.xcframework'))
    }
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await page.reload()
  assert.equal(await at('#picked').textContent(), lines[0].text)
  assert.equal(await at('#payload').textContent(), lines.map(l => l.text).join('\n'))
  // 不让翻译器改写识别原文，也不重置用户选择的图层、行和输出格式。
  await press('[data-step="2"]')
  await press('[data-format="json"]')
  const outputBefore = await at('#payload').textContent()
  const locales = ['zh-CN','zh-TW','bo','en','ja','fr','es','de','ru','ko']
  assert.deepEqual(await at('#language-choice option').evaluateAll(items => items.map(o => o.value)), ['system', ...locales])
  const headings = new Set()
  for (const code of locales) {
    await page.selectOption('#language-choice', code)
    assert.equal(await at('html').getAttribute('lang'), code)
    headings.add(await at('h1').textContent())
    assert.equal(await at('#payload').textContent(), outputBefore)
    assert.equal(await at('#picked').textContent(), lines[0].text)
    assert.equal(await at('[data-step="2"]').getAttribute('aria-pressed'), 'true')
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), code + ' ' + width)
  }
  assert.equal(headings.size, 10)
  await page.selectOption('#theme', dark ? 'light' : 'dark')
  await page.reload()
  assert.equal(await at('html').getAttribute('lang'), 'ko')
  assert.equal(await at('html').getAttribute('data-theme'), dark ? 'light' : 'dark')
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'languages', {value:['xx','fr-CA'], configurable:true})
    window.dispatchEvent(new Event('languagechange'))
  })
  assert.equal(await at('html').getAttribute('lang'), 'ko')
  await page.selectOption('#language-choice', 'system')
  assert.equal(await at('html').getAttribute('lang'), 'fr')
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'languages', {value:['zh-HK']})
    window.dispatchEvent(new Event('languagechange'))
  })
  assert.equal(await at('html').getAttribute('lang'), 'zh-TW')
  await page.selectOption('#theme', 'system')
  assert.equal(await at('html').getAttribute('data-theme'), dark ? 'dark' : 'light')
  assert.deepEqual(errors, [])
  console.log(pages ? 'Pages' : 'file', width, dark ? 'dark' : 'light', fallback ? 'CSS' : 'Three.js', reduced ? 'reduced' : 'motion', 'OK')
  await page.close()
}

try {
  execFileSync(process.execPath, [join(root, '.github/Pages/Build.mjs'), output])
  assert.deepEqual((await readdir(output)).sort(), ['THREE-LICENSE.txt','index.html','preferences.js','sample.png','scene.js','style.css','viewer.js'])
  browser = await chromium.launch({channel: 'chrome', headless: true})
  await check({width: 1366})
  await check({width: 390, dark: true, reduced: true})
  await check({width: 320, pages: true})
  await check({width: 768, pages: true, dark: true, reduced: true})
  await check({width: 1280, pages: true, fallback: true, reduced: true})
} finally {
  await browser?.close()
  await rm(temp, {recursive: true, force: true})
}
