import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { pack } from './sdk-package.mjs'
import inputs from './sdk-inputs.json' with { type: 'json' }
import lock from './package-lock.json' with { type: 'json' }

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
  for (const { path } of result.files) {
    assert(/^(dist\/|schemas\/|system\/|node\.(mjs|d\.mts)$|[a-z]+\.css$|README.md$|LICENSE$|package.json$)/.test(path), path)
    assert(!/(organizations|experiments|\.env|\.local|node_modules|sandbox|\.map$)/.test(path), path)
  }
  writeFileSync(join(cwd, 'package.json'), '{"private":true,"type":"module"}')
  const version = (name) => name + '@' + lock.packages['node_modules/' + name].version
  const install = (...pkgs) => run('npm', 'install', '--ignore-scripts', '--prefer-offline', '--no-audit', '--no-fund', ...pkgs)
  install('./' + result.filename)
  writeFileSync(join(cwd, 'check.mjs'), `
    import assert from 'node:assert/strict'
    import { execFileSync } from 'node:child_process'
    import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
    import { join } from 'node:path'
    import { icons, sample, packer, inspectOfficial, installOfficial } from '@myaiworld/assets/node'
    import { drawResources } from '@myaiworld/assets/models.js'
    import { guardian, olympus } from '@myaiworld/assets/council'
    import * as marks from '@myaiworld/assets/branding'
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
    export * from './browser.js'
    export * from '@myaiworld/assets/node'
  `)
  run(process.execPath, 'node_modules/typescript/bin/tsc', '--strict', '--noEmit', '--module', 'NodeNext', '--target', 'es2023', 'types.ts')
  run(process.execPath, '--input-type=module', '-e', `
    import { build } from 'vite'
    await build({ build: { lib: { entry: 'browser.ts', formats: ['es'], fileName: 'art' } } })
  `)
  console.log(result.filename, result.entryCount, result.integrity)
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
