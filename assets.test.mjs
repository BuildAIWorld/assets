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
