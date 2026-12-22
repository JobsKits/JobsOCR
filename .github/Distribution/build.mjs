// The public archives contain native tools, the C interface and notices only.
import assert from 'node:assert/strict'
import {execFileSync, spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync,
  readdirSync, realpathSync, rmSync, writeFileSync} from 'node:fs'
import {homedir, tmpdir} from 'node:os'
import {dirname, join, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const tools = realpathSync(dirname(fileURLToPath(import.meta.url)))
const project = join(tools, '../../代码/项目代码')
const root = join(project, 'Core')
const [destination, ...extra] = process.argv.slice(2)
assert(destination && !extra.length, 'Usage: node .github/Distribution/build.mjs <new-output-directory>')
const output = resolve(destination)
assert(!existsSync(output), 'Use a new output directory')
const platforms = {
  'darwin-arm64': ['aarch64-apple-darwin', 'JobsOCR-macOS-arm64.tar.gz'],
  'linux-x64': ['x86_64-unknown-linux-gnu', 'JobsOCR-Linux-x86_64.tar.gz']
}
const selected = platforms[process.platform + '-' + process.arch]
assert(selected, 'Build with native Node on macOS ARM64 or Linux x86_64')
const [host, name] = selected
const read = path => readFileSync(path)
const json = path => JSON.parse(read(path))
const digest = path => createHash('sha256').update(read(path)).digest('hex')
assert.deepEqual(json(join(tools, 'assets.json')).sort(), Object.values(platforms).map(x => x[1]).sort())

const work = realpathSync(mkdtempSync(join(tmpdir(), 'jobs-ocr-')))
const source = join(work, 'Core')
const target = join(work, 'target')
const stage = join(work, 'stage')
const unpacked = join(work, 'unpacked')
const archive = join(work, name)
const env = {
  ...process.env, COPYFILE_DISABLE: '1', TMPDIR: work, CARGO_TARGET_DIR: target,
  // Rust remaps source strings. The native linker must also omit absolute object paths.
  CARGO_ENCODED_RUSTFLAGS: [work, homedir()].map(p => '--remap-path-prefix=' + p + '=/build')
    .concat(['-Clink-arg=-Wl,-S']).join('\x1f')
}

function run(cwd, executable, ...args) {
  return execFileSync(executable, args, {
    cwd, env, timeout: 900000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']
  }).trim()
}

function copy(base, dest, file, outputName = file) {
  const path = join(base, file)
  assert.equal(realpathSync(path), path, 'Unexpected link: ' + file)
  assert(lstatSync(path).isFile() && lstatSync(path).size > 0, file)
  const out = join(dest, outputName)
  mkdirSync(dirname(out), {recursive: true})
  copyFileSync(path, out)
}

// No models, existing target directory, scripts or local Cargo configuration enter this build.
function prepare() {
  const inputs = ['Cargo.toml', 'Cargo.lock', 'tests/layout_reference.json',
    ...['lib', 'layout', 'lm', 'pipeline', 'pixels', 'routing', 'runtime'].map(x => 'src/' + x + '.rs'),
    ...['core_contract', 'layout_contract', 'lm_contract', 'mixed_script_e2e'].map(x => 'tests/' + x + '.rs')]
  for (const input of inputs) copy(root, source, input)
  copy(project, work, 'CLI/main.rs')
  const expected = inputs.filter(f => f.endsWith('.rs')).sort()
  const actual = ['src', 'tests'].flatMap(dir => readdirSync(join(root, dir), {recursive: true})
    .filter(f => f.endsWith('.rs')).map(f => dir + '/' + f))
  assert.deepEqual(actual.sort(), expected, 'Review the source and test list before publishing')
  assert.match(run(source, 'rustc', '-vV'), new RegExp('^host: ' + host + '$', 'm'))
}

function notices() {
  const licenseDir = 'ThirdParty/RustLicenses'
  const manifest = json(join(root, licenseDir, 'manifest.json'))
  assert.equal(manifest.cargo_lock_sha256, digest(join(source, 'Cargo.lock')))
  const names = new Set(manifest.packages.map(p => p.name + ' v' + p.version))
  const tree = run(source, 'cargo', 'tree', '--locked', '--target', host, '--prefix', 'none', '--format', '{p}')
  for (const line of tree.split('\n').slice(1)) {
    const dependency = line.split(' ').slice(0, 2).join(' ')
    assert(names.has(dependency), 'Missing dependency notices: ' + dependency)
  }
  for (const file of ['LICENSE', 'NOTICE', 'Cargo.lock', 'ThirdParty/Indra/LICENSE',
    'ThirdParty/ONNXRuntime/LICENSE', licenseDir + '/manifest.json']) {
    copy(root, stage, file)
  }
  copy(project, stage, 'C/JobsOCRCore.h', 'include/JobsOCRCore.h')
  for (const pkg of manifest.packages) {
    assert(pkg.files.length)
    for (const file of pkg.files) {
      assert.match(file.path, /^[A-Za-z0-9_.-]+\/(?:LICENSE|COPYING)(?:-[A-Z0-9-]+)?(?:\.md)?$/)
      assert.equal(dirname(file.path), pkg.name + '-' + pkg.version)
      const path = join(licenseDir, file.path)
      copy(root, stage, path)
      assert.equal(digest(join(stage, path)), file.sha256, path)
    }
  }
  const sysroot = realpathSync(run(source, 'rustc', '--print', 'sysroot'))
  copy(sysroot, stage, 'share/doc/rust/COPYRIGHT-library.html', 'ThirdParty/RustStandardLibrary.html')
  console.log('Verified Cargo.lock and notices for', names.size, 'packages')
}

// Rust's prebuilt native helpers can retain the upstream runner's DWARF paths.
// Apple strip on the whole archive also changes Rust symbols and breaks C linkage.
function stripNativeDebugInfo() {
  const library = join(stage, 'lib/libJobsOCRCore.a')
  const objects = run(stage, 'ar', '-t', library).split('\n')
    .filter(name => /^[a-f0-9]+-[A-Za-z0-9_]+\.o$/.test(name))
  if (!objects.length) return
  const dir = join(work, 'native-objects')
  mkdirSync(dir)
  run(dir, 'ar', '-x', library, ...objects)
  const affected = objects.filter(name => read(join(dir, name)).includes('/Users/'))
  if (!affected.length) return
  run(dir, 'strip', '-S', ...affected)
  run(dir, 'ar', '-r', library, ...affected)
}

function compile() {
  const tests = run(source, 'cargo', 'test', '--locked', '--release', '--all-targets')
  const passed = [...tests.matchAll(/test result: ok\. (\d+) passed/g)].reduce((n, m) => n + Number(m[1]), 0)
  assert(passed >= 30, 'Missing Rust regression tests')
  console.log('Rust tests passed:', passed, '· image inference is a separate optional check')
  run(source, 'cargo', 'build', '--locked', '--release', '--bin', 'jobs-ocr')
  run(source, 'cargo', 'rustc', '--locked', '--release', '--lib', '--crate-type', 'staticlib')
  const release = join(target, 'release')
  copy(release, stage, 'jobs-ocr', 'bin/jobs-ocr')
  copy(release, stage, 'libjobs_ocr.a', 'lib/libJobsOCRCore.a')
  chmodSync(join(stage, 'bin/jobs-ocr'), 0o755)
  const buildRoots = [work, homedir()]
  if (process.platform === 'darwin') {
    stripNativeDebugInfo()
    buildRoots.push('/Users')
  }
  for (const file of ['bin/jobs-ocr', 'lib/libJobsOCRCore.a']) {
    const bytes = read(join(stage, file))
    for (const path of buildRoots) assert(!bytes.includes(path + '/'), 'Build path in ' + file)
  }
  writeFileSync(join(stage, 'README.txt'), [
    'JobsOCR · ' + host,
    'Usage: bin/jobs-ocr <runtime-library> <model-folder> <image> [output.json]',
    'Use a compatible, trusted ONNX Runtime CPU library exposing C API v17, and matching Indra model data.',
    'Runtime, models and sample images are supplied separately and have their own terms.',
    'C interface: include/JobsOCRCore.h and lib/libJobsOCRCore.a. Install GetApi(17) before inference.',
    'Release each returned JSON string once with jobs_ocr_string_free. Keep the runtime loaded.',
    'See LICENSE, NOTICE and ThirdParty for attribution and license texts.', ''
  ].join('\n'))
}

function archiveAndTest() {
  const files = dir => readdirSync(dir, {recursive: true})
    .filter(f => !lstatSync(join(dir, f)).isDirectory()).sort()
  const entries = files(stage)
  run(stage, 'tar', '-czf', archive, ...entries)
  assert.deepEqual(run(work, 'tar', '-tzf', archive).split('\n').sort(), entries)
  mkdirSync(unpacked)
  run(unpacked, 'tar', '-xzf', archive)
  assert.deepEqual(files(unpacked), entries)
  for (const file of entries) {
    const path = join(unpacked, file)
    assert(lstatSync(path).isFile() && digest(path) === digest(join(stage, file)), file)
  }
  const cli = join(unpacked, 'bin/jobs-ocr')
  const usage = spawnSync(cli, [], {encoding: 'utf8', timeout: 10000})
  assert.equal(usage.status, 1)
  assert.match(usage.stderr, /Usage: jobs-ocr/)
  const libs = process.platform === 'linux' ? ['-ldl', '-lrt', '-lutil', '-lm'] : []
  run(unpacked, 'cc', '-std=c11', '-O2', '-Wall', '-Wextra', '-Werror', '-pthread', '-Iinclude',
    join(tools, 'stress.c'), 'lib/libJobsOCRCore.a', ...libs, '-o', join(work, 'stress'))
  console.log(run(unpacked, join(work, 'stress')))
  if (process.env.JOBS_OCR_RUNTIME) {
    const runtime = realpathSync(process.env.JOBS_OCR_RUNTIME)
    const models = realpathSync(process.env.JOBS_OCR_MODELS || join(root, 'Models'))
    const fixtures = join(root, 'tests/Fixtures/MixedScript')
    const manifest = json(join(fixtures, 'expected.json'))
    assert.equal(manifest.cases.length, 8)
    for (const test of manifest.cases) {
      assert.match(test.file, /^[A-Za-z0-9_.-]+\.png$/)
      const image = join(fixtures, test.file)
      assert.equal(digest(image), test.png_sha256)
      const result = JSON.parse(run(unpacked, cli, runtime, models, image))
      assert.equal(result.ok, true, test.file)
      if (test.exact_lines) assert.deepEqual(result.text.trim().split('\n').map(x => x.trim()), test.lines)
      const text = result.text.trim().replace(/\s+/g, ' ')
      for (const fragment of [...test.required_fragments, ...test.ascii_fragments_to_preserve]) {
        assert(text.includes(fragment), test.file)
      }
    }
    console.log('Inference passed for', manifest.cases.length, 'mixed-script fixtures')
  } else {
    console.log('Inference skipped: no local JOBS_OCR_RUNTIME supplied')
  }
}

try {
  prepare()
  notices()
  compile()
  archiveAndTest()
  mkdirSync(dirname(output), {recursive: true})
  mkdirSync(output)
  copyFileSync(archive, join(output, name))
  console.log('Verified', name, digest(archive))
} finally {
  rmSync(work, {recursive: true, force: true})
}
