import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { appendFileSync, copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { pack } from './sdk-package.mjs'
import inputs from './sdk-inputs.json' with { type: 'json' }
import lock from './package-lock.json' with { type: 'json' }

const [mode, tag, expected] = process.argv.slice(2)
const gamePackage = /@myaiworld\/(?:game-core|protocol)\b/
assert.doesNotMatch(JSON.stringify(lock.packages), gamePackage, 'workspace dependency on a game package')
if (mode) {
  assert.equal(process.env.GITHUB_REPOSITORY, 'BuildAIWorld/assets')
  assert(['pack', 'verify'].includes(mode))
  assert.match(tag, /^assets-sdk-v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/)
}
const cwd = mkdtempSync(join(tmpdir(), 'assets-consumer-'))
const run = (cmd, ...args) => execFileSync(cmd, args, { cwd, stdio: 'inherit' })
try {
  const ground = 'system/terrain/ground.json'
  const approved = inputs[ground]
  try {
    inputs[ground] = 'invalid'
    assert.throws(() => pack(cwd), /system\/terrain\/ground.json/)
  } finally {
    inputs[ground] = approved
  }
  const result = pack(cwd)
  assert.equal(result.name, '@myaiworld/assets')
  const spec = result.name + '@' + result.version
  if (mode) assert.equal(tag, 'assets-sdk-v' + result.version)
  const archive = join(cwd, result.filename)
  const manifest = JSON.parse(execFileSync('tar', ['-xOf', archive, 'package/package.json']))
  assert.doesNotMatch(JSON.stringify(manifest), gamePackage, 'game package in SDK manifest')
  assert.equal(manifest.repository.url, 'git+https://github.com/BuildAIWorld/assets.git')
  assert.equal(manifest.license, 'GPL-3.0-or-later WITH Classpath-exception-2.0')
  assert(!manifest.private && !manifest.scripts && manifest.publishConfig.access === 'public')
  for (const file of ['README.md', 'LICENSE', ...Object.values(manifest.exports).map((v) => v.slice(2))])
    assert(result.files.some(({ path }) => path === file), file)
  for (const { path } of result.files) {
    assert(/^(dist\/|schemas\/|system\/|node\.(mjs|d\.mts)$|[a-z]+\.css$|README.md$|LICENSE$|package.json$)/.test(path), path)
    assert(!/(organizations|experiments|\.env|\.local|node_modules|sandbox|\.map$)/.test(path), path)
  }
  writeFileSync(join(cwd, 'package.json'), '{"private":true,"type":"module"}')
  const version = (name) => name + '@' + lock.packages['node_modules/' + name].version
  const install = (...pkgs) => run('npm', 'install', '--ignore-scripts', '--prefer-offline', '--no-audit', '--no-fund', ...pkgs)
  install(mode === 'verify' ? spec : './' + result.filename)
  const installed = JSON.parse(readFileSync(join(cwd, 'package-lock.json'))).packages
  const entry = installed['node_modules/' + result.name]
  assert.equal(entry.version, result.version)
  assert.equal(entry.integrity, mode === 'verify' ? expected : result.integrity)
  assert.doesNotMatch(JSON.stringify(installed), gamePackage, 'game package in consumer dependency tree')
  for (const { path } of result.files) {
    if (/\.(?:m?js|d\.m?ts)$/.test(path)) {
      const source = readFileSync(join(cwd, 'node_modules', result.name, path), 'utf8')
      assert.doesNotMatch(source, gamePackage, path)
    }
  }
  writeFileSync(join(cwd, 'check.mjs'), `
    import assert from 'node:assert/strict'
    import { execFileSync } from 'node:child_process'
    import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
    import { createHash } from 'node:crypto'
import { join } from 'node:path'
    import { icons, sample, packer, inspectOfficial, installOfficial } from '@myaiworld/assets/node'
    import { drawResources, surveyedSurface, currentShader } from '@myaiworld/assets/models.js'
    import { guardian, olympus } from '@myaiworld/assets/council'
    import * as marks from '@myaiworld/assets/branding'
    assert.equal(typeof surveyedSurface, 'function')
    assert.match(currentShader.fragmentSource, /flow/)
    assert.equal(typeof guardian, 'function')
    assert.equal(typeof olympus, 'function')
    assert.deepEqual(Object.keys(marks).sort(), ['emblem', 'gameEmblem', 'gameWordmark', 'quill', 'temple', 'wordmark'])
    for (const url of Object.values(marks)) assert(url.startsWith('data:image/svg+xml;base64,'))
    assert.deepEqual(Buffer.from(marks.emblem.split(',')[1], 'base64'), readFileSync(join(icons, 'council.svg')))
    assert.equal(typeof drawResources, 'function')
    assert(readFileSync(join(icons, 'logo.svg')).length)
    assert.throws(() => sample('terrain', '../resources/slate'))
    assert.throws(() => packer('../publish'))
    await assert.rejects(import('@myaiworld/assets/dist/models.js'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' })
    mkdirSync('stage')
    mkdirSync('live')
    const original = readFileSync(sample('terrain', 'ground'), 'utf8')
    for (const revision of [1, 2, 3]) {
      const data = revision === 2 ? original.replace('#78b763', '#78b764') : original
      writeFileSync('ground.json', data)
      execFileSync(process.execPath, [packer('landscape'), String(revision), 'stage',
        'ground=ground.json', 'slate=' + sample('resources', 'slate')])
      const { digest } = inspectOfficial('stage')
      assert.throws(() => installOfficial('stage', 'live', 'wrong'), /digest/)
      installOfficial('stage', 'live', digest)
      const [group] = inspectOfficial('live').groups
      assert.equal(group.revision, revision)
      assert.equal(group.items.find(i => i.id === 'ground').model.grass.base[0],
        revision === 2 ? '#78b764' : '#78b763')
      assert.throws(() => installOfficial('stage', 'live', digest), /Increase revision/)
    }
  `)
  run(process.execPath, 'check.mjs')
  install(...['typescript', 'vite', 'react', '@types/react'].map(version))
  writeFileSync(join(cwd, 'browser.ts'), `
    import '@myaiworld/assets/account.css'
    export * as gateway from '@myaiworld/assets/gateway'
    export * as council from '@myaiworld/assets/council'
    export * as marks from '@myaiworld/assets/branding'
    export * as models from '@myaiworld/assets/models.js'
    export * as maps from '@myaiworld/assets/mapArt.js'
    export * as islands from '@myaiworld/assets/islands.js'
    export * as ui from '@myaiworld/assets/interface.js'
    export * as catalog from '@myaiworld/assets/schemas/collection.mjs'
  `)
  writeFileSync(join(cwd, 'types.ts'), `
    import { cottage, drawResources, surveyedSurface, parcelSurface, type Geometry, type SurveyPlot } from '@myaiworld/assets/models.js'
    import { landscape } from '@myaiworld/assets/islands.js'
    import { preview } from '@myaiworld/assets/schemas/cottage.mjs'
    type Part = readonly [string, number, number, number, number, number, number, number]
    type Plan = { readonly format: 'tiers/1', readonly parts: readonly Part[] }
    declare const g: Geometry
    declare const draw: (g: Pick<Geometry, 'tier'>, plan: Plan, x: number, y: number, z: number) => void
    declare const bytes: Uint8Array
    const plan: Plan = preview(bytes)
    const builtIn: typeof cottage = plan
    const cell = { x: -1, z: 2 }
    const world = { explored: [cell], plots: [{ ...cell, private: true, elevation: 2 }] }
    const heights = landscape(g, world, draw)
    drawResources(g, heights, [{ ...cell, wood: 1, ore: 2 }], false)
    const plot: SurveyPlot = { x:0,z:0,prepared:false,terrain:1,cornersDm:[10,10,10,10],
      ports:0,flow:{kind:0,levelDm:null,outlet:null} }
    surveyedSurface([plot])[0].sample(0,0)
    parcelSurface({...plot,elevation:1}).sample(0,0)
    export * from './browser.js'
    export * from '@myaiworld/assets/node'
  `)
  run(process.execPath, 'node_modules/typescript/bin/tsc', '--strict', '--noEmit', '--module', 'NodeNext', '--target', 'es2023', 'types.ts')
  run(process.execPath, '--input-type=module', '-e', `
    import { build } from 'vite'
    await build({ build: { lib: { entry: 'browser.ts', formats: ['es'], fileName: 'art' } } })
  `)
  if (mode === 'pack' && process.env.GITHUB_OUTPUT) {
    const dest = join(mkdtempSync(join(tmpdir(), 'assets-release-')), 'release.tgz')
    copyFileSync(archive, dest)
    assert.equal('sha512-' + createHash('sha512').update(readFileSync(dest)).digest('base64'), result.integrity)
    appendFileSync(process.env.GITHUB_OUTPUT,
      'archive=' + dest + '\nspec=' + spec + '\nintegrity=' + result.integrity + '\n')
  }
  console.log(mode || 'check', spec, entry.integrity)
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
