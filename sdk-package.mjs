import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import pkg from './package.json' with { type: 'json' }
import inputs from './sdk-inputs.json' with { type: 'json' }

function put(root, path, bytes) {
  const target = join(root, path)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, bytes)
}

export function pack(destination) {
  const scratch = mkdtempSync(join(tmpdir(), 'assets-build-'))
  const out = join(scratch, 'package')
  try {
    // Compile a clean snapshot. Never publish the working dist or scan unreviewed directories.
    for (const [path, digest] of Object.entries(inputs)) {
      assert(/^(system\/|schemas\/|(?:models|mapArt|interface|islands)\.ts$|(?:account|cards|folio)\.css$)/.test(path))
      assert(path.split('/').every((part) => /^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(part)))
      assert.equal(realpathSync(path), resolve(path))
      const bytes = readFileSync(path)
      assert.equal(createHash('sha256').update(bytes).digest('hex'), digest, path)
      put(scratch, path, bytes)
      if (/\.tsx?$/.test(path)) continue
      const compiled = /\.(jpg|svg)$/.test(path) && !path.startsWith('system/static/')
      put(out, compiled ? 'dist/' + path : path, bytes)
    }
    for (const file of ['package.json', 'tsconfig.json']) put(scratch, file, readFileSync(file))
    symlinkSync(resolve('node_modules'), join(scratch, 'node_modules'), 'junction')
    execFileSync(process.execPath, [resolve('node_modules/typescript/bin/tsc'), '--outDir', join(out, 'dist')], {
      cwd: scratch,
      stdio: 'inherit',
    })
    for (const file of ['node.mjs', 'node.d.mts', 'LICENSE', 'README.md']) put(out, file, readFileSync(file))
    const { name, type, dependencies, peerDependencies, peerDependenciesMeta } = pkg
    const exports = { ...pkg.exports }
    delete exports['./schemas/*']
    delete exports['./*.css']
    for (const style of ['account', 'cards', 'folio']) exports['./' + style + '.css'] = './' + style + '.css'
    for (const module of ['collection', 'cottage', 'trees', 'landscape', 'official']) {
      const key = './schemas/' + module + '.mjs'
      exports[key] = key
    }
    exports['./council'] = './dist/system/scenes/olympus.js'
    exports['./branding'] = './dist/branding.js'
    exports['./gateway'] = './dist/gateway.js'
    const gateway =
      "export { waterLight } from './system/effects/surface.js'\n" +
      "export { randomSource } from './system/random.js'\n" +
      "export { ocean, archipelago, cirrus } from './system/scenes/planet.js'\n"
    put(out, 'dist/gateway.js', gateway)
    put(out, 'dist/gateway.d.ts', gateway)
    const marks = {
      gameWordmark: 'static/wordmark',
      emblem: 'static/council',
      gameEmblem: 'static/logo',
      wordmark: 'static/council-wordmark',
      quill: 'illustrations/quill',
      temple: 'illustrations/temple',
    }
    const urls = Object.entries(marks).map(([key, file]) => {
      const data = readFileSync(join(scratch, 'system', file + '.svg')).toString('base64')
      return "export const " + key + " = 'data:image/svg+xml;base64," + data + "'\n"
    })
    put(out, 'dist/branding.js', urls.join(''))
    put(out, 'dist/branding.d.ts', Object.keys(marks).map((key) => 'export declare const ' + key + ': string\n').join(''))
    const manifest = {
      name, version: '1.0.1', type, exports, dependencies, peerDependencies, peerDependenciesMeta,
      license: 'GPL-3.0-or-later WITH Classpath-exception-2.0',
      repository: { type: 'git', url: 'git+https://github.com/BuildAIWorld/assets.git' },
      publishConfig: { access: 'public' },
    }
    put(out, 'package.json', JSON.stringify(manifest, null, 2) + '\n')
    const result = execFileSync('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', resolve(destination)], { cwd: out })
    return JSON.parse(result)[0]
  } finally {
    rmSync(scratch, { recursive: true, force: true })
  }
}

if (import.meta.main) {
  const dest = mkdtempSync(join(tmpdir(), 'assets-candidate-'))
  const result = pack(dest)
  console.log(join(dest, result.filename))
}
