import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { preview } from '@myaiworld/assets/schemas/cottage.mjs'

test('official cottage data passes the standalone validator', () => {
  assert.ok(preview(readFileSync('system/buildings/cottage-1.json')))
  assert.throws(() => preview(Buffer.from('{}')))
})

test('model and map exports load without the browser', async () => {
  for (const name of ['models', 'mapArt', 'islands'])
    assert.ok(Object.keys(await import('@myaiworld/assets/' + name + '.js')).length)
})

test('solar light follows game noon, twilight, rain, sleet and clearing', async () => {
  const { illumination } = await import('./dist/system/effects/weather.js')
  const sample = (local, code = 0) =>
    illumination({
      sky: { local, daylight: 43200000 },
      air: { code, precipitation: 10000, cloud: 0, wind: -300 },
    })
  assert.ok(sample(0).red < sample(21600000).red)
  assert.ok(sample(21600000).blue < sample(43200000).blue)
  assert.equal(sample(0, 3).snow, 0)
  assert.equal(sample(0, 4).snow, sample(0, 4).rain)
  assert.equal(sample(0, 5).rain, 0)
  assert.equal(sample(0, 0).snow, 0)
  assert.equal(illumination().red, 1)
})

test('walking omits only survey marks and stakes', async () => {
  const { landscape } = await import('@myaiworld/assets/models.js')
  const home = { dx: 0, dz: 0, x: 0, z: 0, elevation: 1, prepared: false, joined: false }
  function boxes(survey) {
    const result = []
    landscape({ box: (...args) => result.push(args), tier() {} }, home, [home], undefined, survey)
    return result
  }
  const walk = boxes(false)
  const overview = boxes()
  assert.deepEqual(overview, boxes(true))
  assert.ok(overview.some((box) => box.at(-1) === '#cffff1'))
  assert.ok(overview.some((box) => box.at(-1) === '#354d54'))
  assert.deepEqual(walk, overview.filter((box) =>
    !['#cffff1', '#354d54', '#62ffe1', '#f9ffff'].includes(box.at(-1))))
})

test('map covers keep public land intact and flags belong only to the viewer', async () => {
  const { cover, model } = await import('@myaiworld/assets/models.js')
  const base = '#a3cf6a'
  assert.equal(cover(base, 'public'), base)
  assert.equal(cover(base, 'reserved'), base)
  assert.equal(new Set([base, cover(base, 'mine'), cover(base, 'owned')]).size, 3)
  const flags = []
  const plot = { x: 0, z: 0, id: 1, elevation: 1, wood: 0, ore: 0 }
  model(
    {
      tier() {},
      box() {},
      face(points, color) {
        if (color === '#ff4329') flags.push(points[0][0])
      },
    },
    ['public', 'owned', 'mine'].map((tenure, x) => ({ x, z: 0, plot, tenure })),
  )
  assert.deepEqual(flags, [2 - 0.36])
})

test('survey hourglass empties before turning and restarts after a half turn', async () => {
  const { sandPhase } = await import('./dist/system/maps/survey.js')
  assert.deepEqual(sandPhase(0), { remaining: 1, angle: 0 })
  assert.ok(sandPhase(1404).remaining < 1)
  assert.equal(sandPhase(2808).angle, 0)
  assert.equal(sandPhase(3200).remaining, 0)
  assert.ok(Math.abs(sandPhase(3599).angle - Math.PI) < 0.001)
  assert.deepEqual(sandPhase(3600), sandPhase(0))
})

test('public and first-sale states never draw a private listing badge', async () => {
  const { badge } = await import('./dist/system/maps/markers.js')
  for (const tenure of ['public', 'priority', 'available', 'reserved']) badge({}, tenure, 96)
})

test('atlas rest is neutral when frozen and stays within the planted stance', async () => {
  const { atlasRest } = await import('@myaiworld/assets/models.js')
  assert.deepEqual(atlasRest(0), { lean: 0, look: 0, lift: 0 })
  assert.notEqual(atlasRest(1).lean, 0)
  for (let t = 0; t < 30; t += 0.1) {
    const { lean, look, lift } = atlasRest(t)
    assert.ok(Math.abs(lean) < 0.04 && Math.abs(look) < 0.15 && Math.abs(lift) < 0.02)
  }
})

test('the atlas legend separates owner listings from first sales', async () => {
  const { atlasSymbols } = await import('@myaiworld/assets/models.js')
  assert.deepEqual(Object.keys(atlasSymbols), ['mine', 'owned', 'public', 'listed'])
  assert.equal(atlasSymbols.listed[0][1], '#ffdf84')
})
