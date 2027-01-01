import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { preview } from '@myaiworld/assets/schemas/cottage.mjs'

test('official cottage data matches the built-in blueprint', async () => {
  const { cottage } = await import('@myaiworld/assets/models.js')
  assert.deepEqual(preview(readFileSync('system/buildings/cottage-1.json')), cottage)
  assert.throws(() => preview(Buffer.from('{}')))
})

test('island heights and resources share signed x,z keys with the host', async () => {
  const { landscape } = await import('@myaiworld/assets/islands.js')
  const { drawResources } = await import('@myaiworld/assets/models.js')
  const land = { x: -2, z: 1, elevation: 2, private: true }
  const water = { x: 1, z: -2, elevation: 0, private: false }
  const calls = []
  const g = {
    box: (...args) => calls.push(['box', ...args]),
    tier: (...args) => calls.push(['tier', ...args]),
    face: (...args) => calls.push(['face', ...args]),
  }
  const world = { region: 'wilderness', explored: [land, water], plots: [water, land] }
  const heights = landscape(g, world, assert.fail)
  assert.deepEqual([...heights], [['-2,1', 0.33], ['1,-2', 0.015]])
  calls.length = 0
  const site = { x: -2, z: 1, wood: 2, ore: 3 }
  drawResources(g, heights, [site], false)
  assert.ok(calls.length > 0)
  const expected = calls.splice(0)
  drawResources(g, new Map([['-2,1', 0.33]]), [site], false)
  assert.deepEqual(calls, expected)
  calls.length = 0
  drawResources(g, heights, [{ ...site, x: 1, z: -2 }, { ...site, x: 2 }], false)
  assert.deepEqual(calls, [])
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
    landscape(
      { box: (...args) => result.push(args), tier() {}, face() {} },
      home,
      [home],
      undefined,
      survey,
    )
    return result
  }
  const walk = boxes(false)
  const overview = boxes()
  assert.deepEqual(overview, boxes(true))
  assert.ok(overview.some((box) => box.at(-1) === '#cffff1'))
  assert.ok(overview.some((box) => box.at(-1) === '#354d54'))
  assert.deepEqual(
    walk,
    overview.filter((box) => !['#cffff1', '#354d54', '#62ffe1', '#f9ffff'].includes(box.at(-1))),
  )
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

test('rendered mountain centroids, border samples and weather share one surface', async () => {
  const { parcelSurface, landscape } = await import('@myaiworld/assets/models.js')
  const p = { x: 5, z: -3, dx: 16, dz: 0, elevation: 4, prepared: false, joined: false }
  const surface = parcelSurface(p)
  const snow = parcelSurface(p, { environment: new Map([['5,-3', { slopeSnow: true }]]) })
  const faces = []
  landscape(
    {
      box() {},
      tier() {},
      face(points) {
        faces.push(points)
      },
    },
    p,
    [],
  )
  let count = 0
  surface.triangles((a, b, c) => {
    const x = (a[0] + b[0] + c[0]) / 3,
      z = (a[2] + b[2] + c[2]) / 3
    const at = surface.sample(x, z)
    assert.ok(Math.abs(at.height - (a[1] + b[1] + c[1]) / 3) < 1e-9)
    assert.deepEqual(at, snow.sample(x, z))
    assert.deepEqual(
      faces[count++],
      [a, b, c].map(([u, y, v]) => [u + 16, y, v]),
    )
  })
  assert.equal(count, 512)
  assert.ok(surface.sample(0, 0).height > 1)
  for (let i = -8; i <= 8; i += 0.125)
    for (const j of [-8, 8]) {
      assert.ok(Math.abs(surface.sample(i, j).height) < 1e-10)
      assert.ok(Math.abs(surface.sample(j, i).height) < 1e-10)
    }
  assert.equal(parcelSurface({ ...p, prepared: true }).sample(0, 0).height, 0)
  assert.equal(parcelSurface({ ...p, elevation: -2 }).sample(0, 0).height, -0.36)
})

test('built-in styles preserve water classes and ice without mutating catalog lookup', async () => {
  const { waterPaint, waterAt } = await import('@myaiworld/assets/models.js')
  const p = { x: 0, z: 0, elevation: -2 }
  for (const [waterStyle, pattern] of [
    ['river', 'stream'],
    ['lake', 'ripple'],
    ['sea', 'swell'],
    ['ocean', 'swell'],
    ['unknown', 'ripple'],
  ]) {
    const land = { environment: new Map([['0,0', { waterStyle, waterIce: 10000, iceSnow: 3000 }]]) }
    assert.equal(waterAt(land, p), undefined)
    const s = waterPaint(land, p)
    assert.equal(s.model.pattern, pattern)
    assert.equal(s.ice, 1)
    assert.equal(s.snow, 0.3)
  }
})

test('near resource geometry is repeatable and independent of the original picking hull', async () => {
  const { deposit } = await import('@myaiworld/assets/models.js')
  for (const kind of ['wood', 'ore']) {
    function draw(mode) {
      const parts = []
      const emit = (...args) => parts.push(args)
      deposit(
        { face: emit, tier: emit, box: emit },
        { slot: 3, x: 1, z: 2, kind },
        { x: 1, z: 1, dx: 0, dz: 0, elevation: 1, prepared: false },
        undefined,
        undefined,
        mode,
      )
      return parts
    }
    assert.deepEqual(draw('near'), draw())
    assert.ok(draw().length > draw('far').length)
    assert.notDeepEqual(draw('hit'), draw('near'))
  }
})

test('all residents keep their identity and return to a planted neutral pose', async () => {
  const { drawExplorer, explorerPose } = await import('@myaiworld/assets/models.js')
  const g = { tier() {}, box() {}, face() {} }
  const styles = new Set()
  for (let i = 1; i <= 24; i++) {
    const { style, w } = drawExplorer(i, g, g)
    styles.add(style)
    const joint = () => ({
      position: {
        set(x, y, z) {
          Object.assign(this, { x, y, z })
        },
      },
      rotation: { x: 0, y: 0, z: 0 },
    })
    const limbs = Array.from({ length: 4 }, joint),
      pose = explorerPose(joint(), joint(), limbs, w)
    for (const act of ['wave', 'wood', 'ore', 'prepare', 'celebrate']) pose(0.35, 2, act, true, 1)
    pose(0, 0, undefined, false, 0, [0.07, -0.03])
    assert.ok(Math.abs(limbs[1].position.y - 0.628) < 1e-6)
    assert.ok(Math.abs(limbs[3].position.y - 0.528) < 1e-6)
    assert.ok(limbs.every((m) => m.rotation.x === 0))
  }
  assert.equal(styles.size, 24)
})

test('open banks require visible land and ice leaves no ripples above its plates', async () => {
  const { landscape, waterPaint } = await import('@myaiworld/assets/models.js')
  const p = { x: 0, z: 0, dx: 0, dz: 0, elevation: -1, prepared: false, joined: false }
  const coast = { ...p, x: 1, dx: 16, elevation: 1 }
  function draw(waterStyle, waterIce, others) {
    const faces = []
    const land = { environment: new Map([['0,0', { waterStyle, waterIce, iceSnow: 7500 }]]) }
    landscape(
      {
        tier() {},
        box() {},
        face(points, color) {
          for (const [x, y, z] of points)
            assert(Math.abs(x) <= 8 && Math.abs(z) <= 8 && Number.isFinite(y))
          faces.push({ points, color })
        },
      },
      p,
      [p, ...others],
      land,
      false,
    )
    return { faces, ...waterPaint(land, p) }
  }
  const kinds = new Set()
  for (const id of ['river', 'lake', 'sea', 'ocean']) {
    const open = draw(id, 0, [])
    kinds.add(open.motion)
    assert.deepEqual(open.faces, draw(id, 0, [{ ...coast, elevation: 0 }]).faces)
    assert(draw(id, 0, [coast]).faces.length > open.faces.length)
    for (const ice of [999, 1000, 5000, 10000]) {
      const s = draw(id, ice, [])
      assert.equal(s.snow, ice < 1000 ? 0 : 0.75)
      if (ice === 10000) assert(s.faces.every(({ points }) => points[0][1] >= -0.357))
    }
    assert.deepEqual(open.faces, draw(id, 0, []).faces)
  }
  assert.equal(kinds.size, 4)
})

test('all articulated residents hold the contact foot and recover forward in both gaits', async () => {
  const { drawExplorer } = await import('@myaiworld/assets/models.js')
  const g = { tier() {}, box() {}, face() {} }
  const joint = () => ({
    position: {
      set(x, y, z) {
        Object.assign(this, { x, y, z })
      },
    },
    rotation: { x: 0, y: 0, z: 0 },
  })
  for (let id = 1; id <= 24; id++) {
    const style = drawExplorer(id, g, g)
    const torso = joint(),
      head = joint(),
      parts = []
    const pose = style.rig(torso, head, (name, draw, parent) => {
      draw(g)
      const part = { ...joint(), name, parent }
      parts.push(part)
      return part
    })
    assert.equal(parts.length, 12)
    const boot = parts.find((p) => p.name === 'boot')
    const knee = boot.parent,
      hip = knee.parent
    // Reconstruct the sole from the actual three transforms, not the curve.
    function sole(phase, run) {
      pose(0, phase, undefined, run, 1, [], { moving: 1, air: 0, water: 0, swim: 0, crouch: 0 })
      const a = hip.rotation.x,
        b = a + knee.rotation.x,
        c = b + boot.rotation.x
      return {
        pitch: c,
        z:
          hip.position.z +
          knee.position.y * Math.sin(a) +
          boot.position.y * Math.sin(b) -
          0.079 * Math.sin(c),
        y:
          hip.position.y +
          knee.position.y * Math.cos(a) +
          boot.position.y * Math.cos(b) -
          0.079 * Math.cos(c),
      }
    }
    for (const run of [false, true]) {
      const d = style.strideLength(run)
      for (let i = -15; i <= 15; i++) {
        const at = i / 100,
          foot = sole(2 * Math.PI * at, run)
        assert.ok(Math.abs(foot.y) < 1e-6 && Math.abs(foot.z + at * d) < 1e-6)
      }
      const back = sole(Math.PI - 0.25, run),
        front = sole(Math.PI + 0.25, run)
      assert.ok(back.y > (run ? 0.15 : 0.05) && front.y > (run ? 0.15 : 0.05) && front.z > back.z)
      const steps = (2 * (run ? 4.2 : 2)) / d
      assert.ok(Math.abs(steps - (run ? 3.68 : 2.63)) < 0.02)
      // Test a complete cycle. The head is a child of the spine, so checking
      // only the root or the torso translation misses bob from rotation.
      const heights = [],
        lift = []
      let previousBend
      for (let i = 0; i < 360; i++) {
        const foot = sole((i * Math.PI) / 180, run)
        const pitch = Math.sin(foot.pitch)
        const clear = Math.min(foot.y + 0.105 * pitch, foot.y - 0.21 * pitch)
        assert.ok(clear >= -1e-6)
        // The active heel/toe pivot stays planted until push-off.
        const at = i < 180 ? i / 360 : i / 360 - 1
        if (Math.abs(at) < (run ? 0.157 : 0.254)) {
          const pivot = foot.pitch > 0 ? 0.21 : -0.105
          assert.ok(Math.abs(foot.z + at * d + pivot * (Math.cos(foot.pitch) - 1)) < 1e-6)
        }
        if (previousBend !== undefined)
          assert.ok(Math.abs(previousBend - knee.rotation.x) < (run ? 0.053 : 0.025))
        previousBend = knee.rotation.x
        lift.push(clear)
        heights.push(
          style.scaleY *
            (torso.position.y +
              head.position.y * Math.cos(torso.rotation.x) * Math.cos(torso.rotation.z)),
        )
        if (i === 90 || i === 270) assert.ok(parts[0].rotation.x * foot.z > 0)
      }
      const high = Math.max(...lift)
      assert.ok(run ? high > 0.15 && high < 0.23 : high > 0.05 && high < 0.08)
      assert.ok(Math.max(...heights) - Math.min(...heights) <= (run ? 0.05 : 0.02))
    }
    for (const gesture of [undefined, 'wood', 'ore', 'prepare', 'wave', 'celebrate']) {
      for (const v of [0, 0.5, 1]) {
        pose(0.43, 1.4, gesture, true, 1, [], { moving: 1, air: v, water: 0, swim: 0, crouch: 0 })
        assert.ok(knee.rotation.x > 0)
        pose(0.43, 1.4, gesture, false, 1, [], { moving: v, air: 0, water: 1, swim: 1, crouch: 0 })
        assert.ok(torso.position.y + Math.cos(torso.rotation.x) * head.position.y > 0)
        for (const part of parts) assert.ok(Object.values(part.rotation).every(Number.isFinite))
      }
    }
    // At mid-pull one arm is underwater, the other clears the surface.
    pose(0, Math.PI, undefined, false, 1, [], { moving: 1, air: 0, crouch: 0, swim: 1, water: 1 })
    const arms = parts.filter((p) => p.name === 'upper arm')
    const down = arms.map((m) => Math.cos(m.rotation.x + torso.rotation.x))
    assert.ok(down[0] > 0.9 && down[1] < -0.9)
    pose(0)
    assert.equal(torso.rotation.x, 0)
    assert.equal(parts[1].rotation.z, 0)
  }
})

test('surface bands respect known materials, prepared soil and snow', async () => {
  const { groundPaint } = await import('./dist/system/terrain/appearance.js')
  const p = { x: 0, z: 0, elevation: 1 }
  const land = (state) => ({ environment: new Map([[p.x + ',' + p.z, state]]) })
  assert.equal(groundPaint(undefined, p).surface, 'grass')
  p.z = 2
  assert.equal(groundPaint(undefined, p).surface, 'sand')
  assert.equal(groundPaint(land({ groundSnow: true }), p).surface, 'sand')
  assert.equal(groundPaint(land({ surface: 'grass' }), p).surface, 'grass')
  assert.equal(groundPaint(land({ surface: 'sand' }), { ...p, prepared: true }).surface, 'soil')
  assert.equal(groundPaint(undefined, { ...p, elevation: 3 }), undefined)
})

test('resident hair covers the temples and nape below every hat', async () => {
  const { drawExplorer } = await import('@myaiworld/assets/models.js')
  for (let model = 1; model <= 24; model++) {
    const edges = []
    const body = { face() {}, box() {}, tier() {} }
    // Slice the mesh just above the ears. A continuous outer surface must
    // sit beyond the skin all the way between the two temples.
    const head = {
      ...body,
      face(points) {
        const hits = []
        for (let i = 0; i < points.length; i++) {
          const [x, y, z] = points[i],
            [u, v, w] = points[(i + 1) % points.length]
          if (y < 0.303 === v < 0.303) continue
          const t = (0.303 - y) / (v - y)
          hits.push([x + t * (u - x), z + t * (w - z)])
        }
        if (hits.length === 2) edges.push(hits)
      },
    }
    drawExplorer(model, body, head)
    for (let i = 0; i <= 32; i++) {
      const angle = Math.PI * (0.5 + i / 32)
      const x = Math.sin(angle),
        z = Math.cos(angle)
      const covered = edges.some(([[a, b], [c, d]]) => {
        const left = a * z - b * x,
          right = c * z - d * x
        if (left * right > 0 || left === right) return false
        const k = left / (left - right)
        return (a + k * (c - a)) * x + (b + k * (d - b)) * z > 0.38
      })
      assert.ok(covered, 'model ' + model + ', ray ' + i)
    }
  }
})

test('outer rings retain a subset of the same world-space ground details', async () => {
  const { landscape } = await import('@myaiworld/assets/models.js')
  function shapes(dx, dz, surface) {
    const p = { x: 7, z: -3, dx, dz, elevation: 1, prepared: false, joined: false }
    const land = { environment: new Map([['7,-3', { surface }]]) }
    const neighbors = [
      [16, 0],
      [-16, 0],
      [0, 16],
      [0, -16],
    ].map(([u, v]) => ({
      ...p,
      dx: dx + u,
      dz: dz + v,
    }))
    const result = []
    const point = ([x, y, z]) => [x - dx, y, z - dz].map((v) => v.toFixed(8))
    const save = (x, y, z, ...rest) => result.push(JSON.stringify([point([x, y, z]), ...rest]))
    landscape(
      {
        tier: save,
        box: save,
        face(points, ...rest) {
          result.push(JSON.stringify([points.map(point), ...rest]))
        },
      },
      p,
      neighbors,
      land,
      false,
    )
    return result
  }
  for (const material of ['grass', 'sand']) {
    const near = shapes(0, 0, material)
    assert.deepEqual(shapes(16, -16, material), near)
    const far = shapes(-32, 0, material)
    assert.deepEqual(shapes(0, 32, material), far)
    const all = new Set(near)
    assert.ok(far.length < near.length && far.length > 100)
    for (const mark of far) assert.ok(all.has(mark), mark)
  }
})

test('built-in distant ore keeps its crystal and leaves the collection hull independent', async () => {
  const { deposit } = await import('@myaiworld/assets/models.js')
  const slot = { kind: 'ore', slot: 2, x: 1, z: -0.5 }
  const p = { x: 0, z: 0, dx: 0, dz: 0, elevation: 1, prepared: false }
  function render(detail, land) {
    const tiers = []
    let triangles = 0
    deposit(
      {
        tier(...args) {
          const [, , , , h, top, , n = 4] = args
          tiers.push(args)
          triangles += (top ? n - 2 : 0) + (h ? 2 * n : 0)
        },
        face(points) {
          triangles += points.length - 2
        },
      },
      slot,
      p,
      undefined,
      land,
      detail,
    )
    return { tiers, triangles }
  }
  const far = render('far')
  assert.ok(far.triangles < render('near').triangles * 0.4)
  assert.ok(far.tiers.some((row) => row[6] === '#26c4d4'))
  const slate = JSON.parse(readFileSync('system/resources/slate.json', 'utf8'))
  const land = { rocks: [{ id: 'slate', model: { ...slate, crystal: 0 } }] }
  assert.deepEqual(render('hit', land), render('hit'))
  assert.ok(!render('far', land).tiers.some((row) => row[6] === slate.colors[2]))
})

test('map mineral detail respects 17 px, exhausted stock, preparation and water', async () => {
  const { drawTile } = await import('@myaiworld/assets/models.js')
  const plot = { id: 12, x: 0, z: 0, elevation: 1, ore: 2, wood: 0, prepared: false }
  function crystal(size, changes = {}) {
    const colors = []
    const canvas = new Proxy(
      {},
      {
        get: () => () => {},
        set(_, key, value) {
          if (key === 'fillStyle') colors.push(value)
          return true
        },
      },
    )
    drawTile(canvas, { ...plot, ...changes }, 0, 0, size, false)
    return colors.includes('#26c4d4')
  }
  assert.equal(crystal(16.99), false)
  assert.equal(crystal(17), true)
  assert.equal(crystal(18), true)
  for (const change of [{ ore: 0 }, { prepared: true }, { elevation: -1 }])
    assert.equal(crystal(18, change), false)
})

test('ice borders grow continuously and snow starts only at the public threshold', async () => {
  const { waterPaint } = await import('@myaiworld/assets/models.js')
  const { drawWater } = await import('./dist/system/terrain/water.js')
  const p = { x: 1, z: 0, elevation: -2 }
  for (const waterStyle of ['river', 'lake', 'sea', 'ocean']) {
    const states = []
    for (const waterIce of [0, 999, 1000, 5000, 10000, 0]) {
      const environment = new Map([['1,0', { waterStyle, waterIce, iceSnow: 7100 }]])
      const style = waterPaint({ environment }, p)
      assert.equal(style.snow, waterIce < 1000 ? 0 : 0.71)
      const faces = []
      drawWater(
        {
          face(points, color) {
            assert.ok(
              points.every(
                ([x, y, z]) => Number.isFinite(y) && Math.abs(x) <= 8 && Math.abs(z) <= 8,
              ),
            )
            faces.push([points, color])
          },
        },
        style,
        0,
        0,
        0,
        true,
      )
      assert.equal(
        faces.some(([points]) => points[0][1] < 0.0025),
        waterIce < 10000,
      )
      states.push(faces)
    }
    assert.deepEqual(states.at(-1), states[0])
  }
})

const surveyedPlot = (
  x,
  z,
  h,
  ports = 0,
  levelDm = null,
  side = null,
  out = null,
  kind = side === null ? 0 : 6,
) => ({
  x,
  z,
  prepared: false,
  terrain: kind === 0 ? 3 : kind === 6 ? -2 : kind === 1 ? 0 : -1,
  cornersDm: typeof h === 'number' ? [h, h, h, h] : h,
  ports,
  flow: { kind, levelDm, outlet: side === null ? null : { side, levelDm: out } },
})
function near(a, b) {
  assert.ok(Math.abs(a - b) < 1e-7, a + ' != ' + b)
}
function seam(a, b) {
  const dx = b.x - a.x,
    dz = b.z - a.z
  for (let i = -8; i <= 8; i += 0.25) {
    const l = a.sample(8 * dx + i * dz, 8 * dz + i * dx),
      r = b.sample(-8 * dx + i * dz, -8 * dz + i * dx)
    for (const k of ['height', 'depth', 'vx', 'vz']) near(l[k], r[k])
    if (Number.isInteger(i)) {
      const normal = (tile, x, z) => tile.ground[(z + 8) * 17 + x + 8].normal
      const n = normal(a, 8 * dx + i * dz, 8 * dz + i * dx)
      normal(b, -8 * dx + i * dz, -8 * dz + i * dx).forEach((v, k) => near(v, n[k]))
    }
  }
}
test('survey grid shares seams, normals, datum and the walking triangles', async () => {
  const { surveyedSurface } = await import('@myaiworld/assets/models.js')
  const a = surveyedPlot(-1, 0, [970, 1020, 990, 1060]),
    b = surveyedPlot(0, 0, [1020, 1230, 1060, 1160])
  b.prepared = true
  const [left, right] = surveyedSurface([a, b], 100)
  seam(left, right)
  near(left.sample(-8, -8).height, -3)
  near(left.sample(0, 0).height, 1)
  near(right.sample(-4, 4).height, right.sample(4, -4).height)
  assert.equal(left.water.length, 0)
  for (const tile of [left, right]) {
    assert.equal(tile.indices.length, 1536)
    for (let i = 0; i < tile.indices.length; i += 3) {
      const points = tile.indices.slice(i, i + 3).map((k) => tile.ground[k].position)
      const [x, y, z] = [0, 1, 2].map((k) => points.reduce((n, p) => n + p[k], 0) / 3)
      near(tile.sample(x, z).height, y)
    }
  }
  assert.throws(() => surveyedSurface([a, { ...b, cornersDm: [0, 0, 0, 0] }]), /edge/)
})

test('all outlet directions carry surface, flow and foam through a shared lip', async () => {
  const { surveyedSurface } = await import('@myaiworld/assets/models.js')
  for (const [side, [dx, dz]] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ].entries()) {
    const a = surveyedPlot(0, 0, 600, 1 << side, 600, side, 599)
    const b = surveyedPlot(dx, dz, 600, 3 << (side & 2), 599, side, 598)
    const [up, down] = surveyedSurface([a, b], 58)
    seam(up, down)
    near(up.sample(0, 0).water, 2)
    near(down.sample(0, 0).water, 1.9)
    let previous = Infinity
    for (let i = -8; i <= 8; i += 0.25) {
      const v = down.sample(dx * i, dz * i)
      assert.ok(v.depth > 0 && v.water <= previous + 1e-7)
      assert.ok(dx * v.vx + dz * v.vz > 0)
      previous = v.water
    }
    assert.throws(() => surveyedSurface([b]), /upstream/)
    const [isolated] = surveyedSurface([b], 58, undefined, [a])
    assert.deepEqual(isolated.water, down.water)
  }
})
test('falling reach across rising ground, bend, confluence and independent lips', async () => {
  const { surveyedSurface } = await import('@myaiworld/assets/models.js')
  const west = surveyedPlot(-1, 0, [31, 25, 31, 25], 2, 28, 1, 24)
  const north = surveyedPlot(0, -1, [32, 32, 25, 29], 8, 29, 3, 26)
  const here = surveyedPlot(0, 0, [25, 29, 25, 29], 7, 24, 1, 23)
  const [a, b, c] = surveyedSurface([west, north, here])
  seam(a, c)
  seam(b, c)
  near(c.sample(0, 0).water, 2.4)
  near(c.sample(8, 0).water, 2.3)
  assert.ok(c.sample(0, -6).vz > 0 && c.sample(6, 0).vx > 0)
  assert.equal(c.sample(7, 7).water, null)
  const lip = surveyedPlot(0, 0, 600, 5, null, null, null, 2)
  const [pool] = surveyedSurface([lip], 0, undefined, [
    surveyedPlot(-1, 0, 600, 2, 600, 1, 590),
    surveyedPlot(0, -1, 600, 8, 600, 3, 586),
  ])
  assert.equal(pool.sample(0, 0).water, null)
  near(pool.sample(-8, 0).water, 59)
  near(pool.sample(0, -8).water, 58.6)
  const falls = surveyedPlot(1, 0, [600, 520, 600, 520], 3, 560, 1, 520)
  const [tile] = surveyedSurface([falls], 0, undefined, [surveyedPlot(0, 0, 600, 2, 600, 1, 599)])
  assert.ok(tile.water.some((v) => v.current[3] > 0.4))
  for (const {
    position: [x, y, z],
    current,
  } of tile.water) {
    const v = tile.sample(x, z)
    near(v.height + v.depth, y)
    near(current[2], v.depth)
  }
})
test('closed pools, estuary and coastal corners share levels without inventing outlets', async () => {
  const { surveyedSurface } = await import('@myaiworld/assets/models.js')
  for (const kind of [3, 4, 5]) {
    const [lake] = surveyedSurface([surveyedPlot(0, 0, 260, 0, 260, null, null, kind)])
    assert.equal(lake.sample(0, 0).water, 26)
    assert.ok(lake.water.every((v) => v.current[0] === 0 && v.current[1] === 0))
  }
  const sea = (x, z, h) => surveyedPlot(x, z, h, 0, 0, null, null, 1)
  const river = surveyedPlot(-1, 0, [8, 2, 8, 2], 2, 5, 1, 1)
  const [up, mouth, south] = surveyedSurface([
    river,
    { ...sea(0, 0, [2, -20, 2, -20]), ports: 1 },
    sea(0, 1, [2, -20, -4, -20]),
  ])
  seam(up, mouth)
  seam(mouth, south)
  near(mouth.sample(0, 0).water, 0)
  const [a, b] = surveyedSurface([sea(-1, 0, -450), sea(0, 0, -450), sea(0, 1, -450)])
  seam(a, b)
  near(a.sample(0, 0).water, 0)
})

test('survey details and resource hits stay tied to the sampled slope', async () => {
  const { surveyedSurface, deposit } = await import('@myaiworld/assets/models.js')
  const p = surveyedPlot(1, 2, [990, 1020, 1030, 1040])
  const [a] = surveyedSurface([p], 100),
    [b] = surveyedSurface([p], 101)
  const ink = (tile, kind, detail) => {
    const ys = []
    const g = {
      tier: (_x, y) => ys.push(y),
      box: (_x, y) => ys.push(y),
      face: (points) => ys.push(...points.map((v) => v[1])),
    }
    if (kind)
      deposit(
        g,
        { x: 6.99, z: -6.95, kind, slot: 0 },
        { ...p, dx: 16, dz: 32, elevation: 3 },
        undefined,
        undefined,
        detail,
        tile,
      )
    else tile.details(g)
    return ys
  }
  for (const kind of [null, 'wood', 'ore'])
    for (const detail of ['near', 'hit']) {
      const xs = ink(a, kind, detail),
        ys = ink(b, kind, detail)
      assert.ok(xs.length)
      assert.equal(xs.length, ys.length)
      xs.forEach((v, i) => near(v - ys[i], 1))
    }
})

test('survey water retains the same mesh through thaw, with stable colours at shared points', async () => {
  const { surveyedSurface } = await import('@myaiworld/assets/models.js')
  const here = surveyedPlot(0, 0, [600, 600, 600, 600], 1, 600, 0, 599)
  const west = surveyedPlot(-1, 0, [571, 600, 571, 600], 3, 585, 0, 571)
  const plots = [here, west]
  const frozen = surveyedSurface(plots, 0, {
    environment: new Map([['0,0', { waterStyle: 'river', waterIce: 10000 }]]),
  })
  const [a, b] = surveyedSurface(plots)
  seam(a, b)
  assert.equal(frozen[0].paint.ice, 1)
  assert.equal(a.paint.ice, 0)
  assert.deepEqual(frozen[0].water, a.water)
  for (let j = 0; j <= 16; j++) assert.equal(a.ground[j * 17].color, b.ground[j * 17 + 16].color)
  near(a.sample(-8, 0).water, 59.9)
  near(b.sample(0, 0).water, 58.5)
  near(b.sample(-8, 0).water, 57.1)
  assert.equal(b.sample(0, 0).vx < 0, true)
})

test('open ocean retains its sea floor to the frontier and covers zero-height shelves', async () => {
  const { surveyedSurface } = await import('@myaiworld/assets/models.js')
  const sea = (h) => surveyedPlot(0, 0, h, 0, 0, null, null, 1)
  const [ocean] = surveyedSurface([sea(-450)])
  for (const vertex of ocean.ground) {
    near(vertex.position[1], -45)
    near(vertex.depth, 45)
  }
  const [shelf] = surveyedSurface([sea(0)])
  near(shelf.sample(0, 0).water, 0)
  assert.ok(shelf.sample(0, 0).depth > 0)
})

function surveyBatch(draw) {
  const faces = [],
    tiers = []
  draw({
    face: (points, color, light = 1) => faces.push({ points, color, light }),
    tier: (...args) => tiers.push(args),
  })
  for (const { points, color, light } of faces) {
    assert.ok(points.flat().every(Number.isFinite))
    assert.match(color, /^#[0-9a-f]{6}$/i)
    assert.ok(Number.isFinite(light))
  }
  for (const args of tiers) assert.ok(args.slice(0, 6).every(Number.isFinite))
  const triangles =
    faces.reduce((sum, f) => sum + f.points.length - 2, 0) +
    tiers.reduce((sum, [, , , , h, top, , n = 4]) => sum + (h ? 2 * n : 0) + (top ? n - 2 : 0), 0)
  return { faces, tiers, triangles }
}

test('survey cover is deterministic, thins at distance and respects prepared, sand and snow masks', async () => {
  const { surveyedSurface } = await import('@myaiworld/assets/models.js')
  const plot = { ...surveyedPlot(8, -5, [980, 982, 978, 980]), terrain: 1 }
  const draw = (surface, groundSnow = false, prepared = false, far = false) => {
    const [tile] = surveyedSurface([{ ...plot, prepared }], 97, {
      environment: new Map([['8,-5', { surface, groundSnow }]]),
    })
    return surveyBatch((g) => tile.details(g, far))
  }
  const grass = draw('grass'),
    sand = draw('sand'),
    far = draw('grass', false, false, true)
  assert.deepEqual(grass, draw('grass'))
  assert.ok(grass.faces.some((f) => ['#ffd24e', '#fffbdd', '#c6abfa'].includes(f.color)))
  assert.ok(grass.tiers.some((t) => t[6] === '#416f46'))
  assert.ok(far.triangles > 0 && far.triangles < grass.triangles * 0.35)
  assert.ok(sand.faces.length > 0 && sand.faces.every((f) => f.points.length === 4))
  assert.equal(draw('grass', true).triangles, 0)
  assert.equal(draw('grass', false, true).triangles, 0)
})

test('rock and snow follow the slope, daylight datum and input order preserve geometry', async () => {
  const { surveyedSurface } = await import('@myaiworld/assets/models.js')
  const p = { ...surveyedPlot(1, 1, [880, 1010, 980, 1110]), terrain: 4 }
  const q = { ...surveyedPlot(2, 1, [1010, 1030, 1110, 1130]), terrain: 4 }
  const frost = { environment: new Map([['1,1', { slopeSnow: true }]]) }
  const [dry] = surveyedSurface([p, q], 80)
  const [snow] = surveyedSurface([p, q], 80, frost)
  const [other, repeat] = surveyedSurface([q, p], 80, frost)
  seam(repeat, other)
  assert.deepEqual(snow.ground, repeat.ground)
  assert.deepEqual(snow.indices, dry.indices)
  assert.deepEqual(
    snow.ground.map((v) => v.position),
    dry.ground.map((v) => v.position),
  )
  assert.notDeepEqual(snow.ground, dry.ground)
  assert.ok(
    surveyBatch((g) => snow.details(g)).triangles >
      surveyBatch((g) => snow.details(g, true)).triangles,
  )
})

test('surveyed trees and ore retain hit profiles and mineral selection across distances', async () => {
  const { surveyedSurface, deposit } = await import('@myaiworld/assets/models.js')
  const p = { ...surveyedPlot(-2, 5, 1000), terrain: 1, dx: 0, dz: 0, elevation: 1 }
  const [tile] = surveyedSurface([p], 100)
  for (const kind of ['wood', 'ore']) {
    const n = { x: 3, z: 1, kind, slot: 4 }
    const draw = (detail, model, ground = tile) =>
      surveyBatch((g) => deposit(g, n, p, undefined, model, detail, ground))
    const near = draw('near')
    assert.ok(draw('far').triangles < near.triangles * 0.5)
    assert.deepEqual(near, draw('near'))
    assert.deepEqual(draw('hit'), draw('hit', undefined, null))
    if (kind === 'ore') {
      const colors = ['#4a4a4a', '#9d8d7e', '#fe0102', '#ff01ff']
      const bare = {
        rocks: [
          { id: 'bare', model: { colors, width: 1000, height: 1000, facets: 6, crystal: 0 } },
        ],
      }
      const solid = draw('near', bare)
      assert.ok(!solid.faces.some((f) => colors.slice(2).includes(f.color)))
      assert.ok(near.faces.some((f) => f.color === '#bdffff'))
    }
  }
})

test('atlas keeps slope inventory, ground and tenure separate from relief', async () => {
  const { drawTile } = await import('@myaiworld/assets/models.js')
  const { drawAtlasTile } = await import('@myaiworld/assets/mapArt.js')
  const { builtInTree } = await import('@myaiworld/assets/models.js')
  const plot = { x: -3, z: -86, elevation: 4, id: 101, ore: 1, wood: 6, prepared: false }
  function render(mode, changes={}, layer={}, owner='public', snow=false) {
    const calls = []
    const g = new Proxy({}, {
      get: (_,key) => key === "createLinearGradient" ? ()=>({addColorStop(){}}) : (...args) => calls.push([key,...args]),
      set: (_,key,value) => {calls.push([key,value]); return true},
    })
    const args = [g,{...plot,...changes},0,0,28,owner,builtInTree,{environment:new Map([['-3,-86',{slopeSnow:snow}]])}]
    if (mode) drawAtlasTile(...args,{mode,...layer})
    else drawTile(...args)
    return calls
  }
  assert.ok(!render(undefined).some(c=>c[1]==='#26c4d4'))
  for(const style of ['natural','relief','ink','contour']){
    const painted=render(style)
    assert.deepEqual(painted,render(style,{elevation:1}))
    assert.deepEqual(painted,render(style,{elevation:3}))
    assert.notDeepEqual(painted,render(style,{}, {},'mine'))
    assert.notDeepEqual(painted,render(style,{}, {},'public',true))
    assert.ok(painted.some(c=>c[1]==='#26c4d4'))
    assert.ok(painted.some(c=>c[0]==='ellipse'))
    assert.ok(!render(style,{wood:0,ore:0}).some(c=>c[1]==='#26c4d4'||c[0]==='ellipse'))
    assert.ok(!render(style,{prepared:true}).some(c=>c[1]==='#26c4d4'))
  }
  const arrow=(elevation,ports,outlet)=>render('natural',{elevation},{ports,outlet}).some(c=>c[0]==='rotate')
  assert.ok(arrow(-2,3,1))
  assert.ok(!arrow(-2,1,1) && !arrow(-2,3) && !arrow(4,3,1))
  assert.notDeepEqual(render('contour'),render('contour',{}, {cornersDm:[10,190,10,190]}))
})
test('10 metre contours meet on shared edges even on a saddle and at negative heights',async()=>{
  const {contours}=await import('./dist/system/maps/atlas.js')
  function edge(h,side) {
    const out=[]
    contours(h,100,(level,x,z,u,v)=>{
      assert.ok([x,z,u,v].every(k=>k>=0 && k<=1))
      if(x===side)out.push([level,z])
      if(u===side)out.push([level,v])
    })
    return out
  }
  const left=edge([150,-150,-150,250],1)
  assert.deepEqual(left,[[-100,.125],[0,.375],[100,.625],[200,.875]])
  assert.deepEqual(left,edge([-150,220,250,-120],0))
  assert.deepEqual(edge([200,200,200,200],0),[])
})

test('survey scree stays within 12 cm of its own triangle on steep and folded land', async () => {
  const { surveyedSurface } = await import('@myaiworld/assets/models.js')
  for (const corners of [[1698,1786,1706,1800], [200,600,600,200], [980,992,995,1000]]) {
    const terrain = corners[0] === 980 ? 3 : 4
    const [tile] = surveyedSurface([{ ...surveyedPlot(-3,-86,corners), terrain }])
    const near = surveyBatch((g) => tile.details(g))
    const far = surveyBatch((g) => tile.details(g, true))
    assert.deepEqual(near, surveyBatch((g) => tile.details(g)))
    assert(near.faces.length > 0 && near.faces.length <= 28 * 5)
    assert(far.faces.length < near.faces.length)
    const keys = new Set(near.faces.map((f) => JSON.stringify(f)))
    for (const face of far.faces) assert(keys.has(JSON.stringify(face)))
    for (const {points} of near.faces) {
      const center = points[0].map((_, i) => points.reduce((n,p) => n+p[i],0) / points.length)
      for (const [x,y,z] of [...points, center]) {
        const h = y - tile.sample(x,z).height
        assert(h >= -1e-7 && h <= 0.12)
      }
    }
  }
})
