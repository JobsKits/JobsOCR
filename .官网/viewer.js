const find = id => document.getElementById(id)
const stage = find('stage')
const sheets = Array.from(stage.querySelectorAll('.sheet'))
const toggles = Array.from(document.querySelectorAll('[data-step]'))
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = (x, low, high) => Math.min(high, Math.max(low, x))
let step = 1
let pitch = .72
let turn = .19
let drag
let replayTimer
let picked = 0
const sample = JSON.parse(find('sample-data').textContent)
const {lines} = sample
let renderLayers
let onScreen = true

function draw() {
  const w = stage.clientWidth, h = stage.clientHeight
  const scale = Math.min(w / 530, h / 510)
  const selected = [0, 1, 2].filter(i => i !== step)
  selected.push(step)
  const depth = [-102, 0, 102]
  for (const [i, n] of selected.entries()) {
    const sheet = sheets[n]
    sheet.classList.toggle('selected', n === step)
    sheet.inert = n !== step
    sheet.style.zIndex = i + 1
    sheet.style.setProperty('--y', (-depth[i] * scale * Math.sin(pitch)) + 'px')
    sheet.style.setProperty('--scale', scale)
    sheet.style.setProperty('--pitch', pitch + 'rad')
    sheet.style.setProperty('--turn', -turn + 'rad')
    toggles[n].setAttribute('aria-pressed', n === step)
  }
  const current = ['01 / 原图', '02 / 行框', '03 / 文字'][step]
  if (find('current').textContent !== current) find('current').textContent = current
  renderLayers?.({selected, pitch, turn, scale, depth, w, h})
}

function reset() {
  pitch = .72
  turn = .19
  draw()
}

function stopReplay() {
  clearTimeout(replayTimer)
  replayTimer = undefined
  find('replay').firstChild.textContent = reduced.matches ? '下一层' : '回放识别过程 '
  find('replay').lastElementChild.textContent = '▶'
}

function selectLayer(n) {
  stopReplay()
  step = n
  draw()
}

find('replay').onclick = () => {
  if (replayTimer !== undefined) return stopReplay()
  const bounds = find('demo').getBoundingClientRect()
  if (bounds.bottom > innerHeight || bounds.top < 0) {
    find('demo').scrollIntoView({block: 'center', behavior: 'instant'})
  }
  if (reduced.matches) return selectLayer((step + 1) % sheets.length)
  find('replay').firstChild.textContent = '停止回放 '
  find('replay').lastElementChild.textContent = '■'
  step = 0
  reset()
  const advance = () => {
    step++
    draw()
    if (step === sheets.length - 1) stopReplay()
    else replayTimer = setTimeout(advance, 1150)
  }
  replayTimer = setTimeout(advance, 950)
}

find('reset').onclick = () => { stopReplay(); reset() }
toggles.forEach((button, n) => { button.onclick = () => selectLayer(n) })
stage.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) return
  stopReplay()
  drag = {x: event.clientX, y: event.clientY, turn, pitch, id: event.pointerId}
}
stage.onpointermove = event => {
  if (drag?.id !== event.pointerId) return
  const dx = event.clientX - drag.x, dy = event.clientY - drag.y
  if (!drag.moved) {
    if (Math.hypot(dx, dy) < 5) return
    // Taking capture only for a drag preserves a real click on the projected row.
    drag.moved = true
    stage.setPointerCapture(event.pointerId)
  }
  turn = clamp(drag.turn + dx / 270, -.5, .5)
  pitch = clamp(drag.pitch + dy / 230, .35, 1.1)
  draw()
}
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) {
  stage.addEventListener(event, e => { if (e.pointerId === drag?.id) drag = null })
}
stage.onkeydown = event => {
  const offsets = {ArrowLeft: [-.08, 0], ArrowRight: [.08, 0], ArrowUp: [0, -.08], ArrowDown: [0, .08]}
  if (event.key === 'Enter' && event.target === stage) return find('reset').click()
  if (!offsets[event.key]) return
  event.preventDefault()
  stopReplay()
  const [x, y] = offsets[event.key]
  turn = clamp(turn + x, -.5, .5)
  pitch = clamp(pitch + y, .35, 1.1)
  draw()
}

function pause() {
  if (document.hidden || reduced.matches || !onScreen) stopReplay()
  stage.classList.toggle('paused', !onScreen || document.hidden || reduced.matches)
}
document.addEventListener('visibilitychange', pause)
reduced.addEventListener('change', () => { stopReplay(); pause() })
new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; pause() }).observe(stage)
new ResizeObserver(draw).observe(stage)
draw()
pause()
if (location.protocol === 'file:' && !document.querySelector('script[src="./scene.js"]')) {
  // The Pages exporter inserts its own bundle. Local files can use the same build.
  const bundle = document.createElement('script')
  bundle.src = '../Build/WebsiteAssets/scene.js'
  document.head.append(bundle)
}

const rows = []
const percent = line => (line.confidence * 100).toFixed(2) + '%'
function paintLine(n) {
  stopReplay()
  picked = n
  const line = lines[n]
  const coordinate = '[' + line.bbox.map(Math.round).join(', ') + '] px'
  find('coordinate').textContent = '行 ' + (n + 1) + '  ·  ' + coordinate
  find('picked').textContent = line.text
  const bounds = document.createElement('span')
  bounds.textContent = coordinate
  find('metrics').replaceChildren('第 ' + (n + 1) + ' 行 · 置信度 ' + percent(line) + '  ', bounds)
  rows.forEach((group, i) => group.forEach(button => button.setAttribute('aria-pressed', n === i)))
}

// The stack shows the left half of this image. Coordinates always use full pixels.
const crops = sheets.map(sheet => sheet.querySelector('.crop'))
lines.forEach((line, n) => {
  const buttons = []
  const [x, y, x2, y2] = line.bbox
  const center = (y + y2) / 2
  for (const container of [...crops, find('page'), find('lines')]) {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.row = n
    button.setAttribute('aria-label', '第 ' + (n + 1) + ' 行，' + line.text + '，置信度 ' + percent(line))
    if (container === find('lines')) {
      const score = document.createElement('small')
      score.textContent = percent(line)
      button.append(line.text, score)
    } else {
      button.className = 'region'
      button.style.top = center / sample.height * 100 + '%'
      if (container === crops[2]) {
        button.textContent = line.text
      } else {
        const box = document.createElement('span')
        const viewWidth = container === find('page') ? sample.width : sample.width / 2
        Object.assign(box.style, {
          left: (x - 8) / viewWidth * 100 + '%',
          width: (x2 - x + 16) / viewWidth * 100 + '%',
          height: (y2 - y + 16) / (sample.height * .28) * 100 + '%'
        })
        button.append(box)
      }
    }
    button.onclick = () => paintLine(n)
    container.append(button)
    buttons.push(button)
  }
  rows.push(buttons)
})
paintLine(0)

const formats = [...find('formats').querySelectorAll('button')]
function setFormat(name) {
  find('payload').textContent = name === 'json' ? JSON.stringify(sample, null, 2) : sample[name]
  find('payload').parentElement.scrollTop = 0
  formats.forEach(button => button.setAttribute('aria-pressed', button.dataset.format === name))
}
formats.forEach(button => { button.onclick = () => setFormat(button.dataset.format) })
setFormat('text')

const platforms = [
  ['命令行', 'MacOS 与 Linux', '下载对应平台包或编译 jobs-ocr。将三个变量分别指向运行时动态库、模型目录和图片。示例使用 POSIX 终端，省略输出文件可直接查看结果。', 'CLI/main.rs', 'Shell',
   './bin/jobs-ocr "$JOBS_OCR_RUNTIME" \\\n  "$JOBS_OCR_MODELS" "$IMAGE" result.json'],
  ['Windows', 'Windows 命令行', '从源码编译 jobs-ocr.exe，准备与程序架构一致的 onnxruntime.dll 及其依赖。在包含程序、运行库、Models 目录和 sample.png 的测试目录中运行。省略 result.json 可直接查看结果。', 'CLI/main.rs', 'PowerShell',
   String.raw`& .\jobs-ocr.exe .\onnxruntime.dll .\Models .\sample.png result.json
if ($LASTEXITCODE -ne 0) { throw 'JobsOCR failed' }
Get-Content .\result.json -Raw -Encoding UTF8 | ConvertFrom-Json | Select-Object -ExpandProperty text`],
  ['C / C++', '原生宿主', '用 CMake 将 Rust 静态库和同架构的 ONNX Runtime 链接成 jobsocr_host。C++ 用智能指针自动释放结果，C 调用者每次取得 JSON 后需显式释放一次。', 'C/JobsOCRHost.h · Cpp/JobsOCR.hpp', 'C++17',
   '#include <cstdio>\n#include "JobsOCR.hpp"\nauto result = jobs_ocr::recognizeFile(image, models);\nif (result) {\n    std::puts(result.get());\n}'],
  ['Apple', 'iOS 与 MacOS', 'iOS 在 JobsOCR 根目录执行 ./bazelw build //:ocr_ios，链接已含 ONNX Runtime 的 JobsOCRCore.xcframework。MacOS 单独编译静态库。两端均将 Objective-C++ 图片桥编入宿主，Swift 导入公开头，把模型放入 JobsRustOCRResources.bundle。后台识别完成后在主队列接收结果。', 'Apple/Core/JobsRustOCR', 'Swift',
   'JobsRustOCR.recognize(data: imageData) { result, error in\n    guard error == nil, let result else { return }\n    print(result["text"] as? String ?? "")\n}'],
  ['Android', 'Java 与 Kotlin', '为每个 ABI 编译 JNI，打包时保留原生方法名。模型须解包到可读取的应用目录。已检查 ARM64 桥接编译，设备推理待验。', 'Android/JobsOCR.java', 'Java',
   'import com.jobs.ocr.JobsOCR;\n\nString json = JobsOCR.recognizeFile(image, models);'],
  ['HarmonyOS', 'ArkTS 与 Native API', '宿主链接 OpenHarmony 原生模块并导入类型声明，在工作线程传入真实文件路径。已检查 ARM64 桥接编译，设备推理待验。', 'HarmonyOS/JobsOCRModule.cpp', 'ArkTS',
   "import ocr from 'libjobsocr_host.so';\n\nconst json: string = ocr.recognizeFile(image, models);"],
  ['Dart', 'Dart 与 Flutter', '按本地包引入 jobs_ocr。加载与宿主架构一致的动态库，在工作 isolate 中识别。已验证桌面 Dart 调用，移动宿主需单独集成。', 'Dart/lib/jobs_ocr.dart', 'Dart',
   "import 'dart:ffi';\nimport 'package:jobs_ocr/jobs_ocr.dart';\n\nfinal ocr = JobsOCR(DynamicLibrary.open(library));\nfinal result = ocr.recognizeFile(image, models);"],
  ['Python', '本地文件处理', '将 Python 目录加入模块路径。传入 jobsocr_host 的可信绝对路径，模型目录和图像路径由调用者指定。', 'Python/jobs_ocr.py', 'Python [3.10, +∞)',
   "from jobs_ocr import JobsOCR\n\nocr = JobsOCR(library)\nresult = ocr.recognize_file(image, models)\nprint(result['text'] if result['ok'] else result['error'])"]
]
function activate(n) {
  const [, platform, detail, path, language, code] = platforms[n]
  find('platform').textContent = platform
  find('detail').textContent = detail
  find('path').textContent = '项目代码/' + path
  find('lang').textContent = language
  find('snippet').textContent = code
  find('snippet').parentElement.scrollLeft = 0
  Array.from(find('platforms').children).forEach((el, i) => el.setAttribute('aria-pressed', n === i))
}
platforms.forEach(([name], n) => {
  const button = document.createElement('button')
  button.textContent = name
  button.onclick = () => activate(n)
  find('platforms').append(button)
})
activate(0)
let noticeTimer
document.querySelectorAll('[data-copy]').forEach(button => {
  button.onclick = async () => {
    const text = {
      code: find('snippet').textContent,
      plain: sample.text,
      line: lines[picked].text,
      export: find('payload').textContent
    }[button.dataset.copy]
    try {
      await navigator.clipboard.writeText(text)
      find('notice').textContent = '已复制'
    } catch {
      const field = document.createElement('textarea')
      field.value = text
      field.style.cssText = 'position:fixed;inset:38% 12% auto;width:76%;height:10em;padding:1em;z-index:10'
      field.onblur = () => field.remove()
      field.onkeydown = e => { if (e.key === 'Escape') button.focus() }
      document.body.append(field)
      field.select()
      find('notice').textContent = '请手动复制选中的文字'
    }
    clearTimeout(noticeTimer)
    noticeTimer = setTimeout(() => { find('notice').textContent = '' }, 2000)
  }
})
const jumps = find('jump')
const [up, down] = jumps.querySelectorAll('a')
const scroller = document.scrollingElement
const header = document.querySelector('header')

function updateJumps() {
  const end = scroller.scrollHeight - scroller.clientHeight
  const focused = document.activeElement
  jumps.hidden = end <= 1
  up.hidden = scroller.scrollTop <= 1
  down.hidden = scroller.scrollTop >= end - 1
  if (jumps.hidden) return
  if (focused === up && up.hidden) down.focus({ preventScroll: true })
  if (focused === down && down.hidden) up.focus({ preventScroll: true })
}

function layout() {
  document.documentElement.style.setProperty('--bar-height', header.offsetHeight + 'px')
  updateJumps()
}

jumps.addEventListener('click', event => {
  const link = event.target.closest('a')
  if (!link || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
  event.preventDefault()
  window.scrollTo({ top: link === up ? 0 : scroller.scrollHeight, behavior: 'instant' })
  updateJumps()
})
const resize = new ResizeObserver(layout)
resize.observe(header)
resize.observe(document.body)
window.addEventListener('resize', layout)
window.addEventListener('scroll', updateJumps, { passive: true })
layout()
