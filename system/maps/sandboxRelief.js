const colors = ['#228db7', '#49ced4', '#f8dc91', '#a6d966', '#63b77a', '#99ae90', '#e2f5ff']
export function drawRelief(ctx, tiles, { polygon, project, unit, depth, c, s, hash }) {
  const ring = (x, y, z, r) => [
    [x - r, y, z - r],
    [x + r, y, z - r],
    [x + r, y, z + r],
    [x - r, y, z + r],
  ]
  const cone = (x, y, z, r, h, a, b) => {
    const base = ring(x, y, z, r)
    for (const j of [c > 0 ? 2 : 0, s > 0 ? 1 : 3])
      polygon([base[j], base[(j + 1) % 4], [x, y + h, z]], j % 2 ? a : b)
  }
  for (const { x, z, y, k, t } of [...tiles].sort((a, b) => depth(a.x, a.z) - depth(b.x, b.z))) {
    const top = ring(x, y, z, 0.502)
    for (const j of [c > 0 ? 2 : 0, s > 0 ? 1 : 3]) {
      const next = (j + 1) % 4
      for (const [lift, palette] of [
        [-1.05, ['#234056', '#152c43']],
        [-0.72, ['#926452', '#664a47']],
        [y - 0.14, ['#638453', '#456950']],
      ]) {
        const bottom = ring(x, lift, z, 0.502)
        polygon(
          [top[j], top[next], bottom[next], bottom[j]],
          t < 2 ? (j % 2 ? '#105481' : '#197999') : palette[j % 2],
        )
      }
    }
    polygon(top, colors[t])
    polygon([top[0], top[1], top[2]], hash(k, 3) > 0.5 ? '#ffffff15' : '#10334812')
    if (t === 4 || (t === 3 && hash(k, 4) > 0.65)) {
      const u = 0.6 + hash(k, 1) * 0.51
      polygon(
        [
          [x - 0.24, y, z],
          [x + 0.19, y, z - 0.2],
          [x + 0.42, y, z + 0.28],
        ],
        '#103b4660',
      )
      cone(x, y, z, 0.31, u * 0.74, '#135349', '#227354')
      cone(x, y + u * 0.29, z, 0.235, u * 0.64, '#238361', '#50a662')
    } else if (t >= 5) {
      cone(x, y, z, 0.47, 0.85, '#667c88', '#a8b4b2')
      cone(x, y + 0.45, z, 0.23, 0.41, '#cde6ef', '#fff')
    } else if (t < 2)
      polygon(
        ring(x, y + 0.01, z, 0.14).map(([a, b, d]) => [a, b, z + (d - z) * 0.14]),
        '#d7ffff9c',
      )
    if (!x && !z) {
      polygon(ring(x, y + 0.01, z, 0.49), '#ffc75866')
      ctx.strokeStyle = '#ffe898'
      ctx.lineWidth = 4
      ctx.stroke()
      const start = project([0, y, 0]),
        end = project([0, y + 1.75, 0])
      ctx.beginPath()
      ctx.moveTo(...start)
      ctx.lineTo(...end)
      ctx.strokeStyle = '#ffefc6'
      ctx.stroke()
      ctx.fillStyle = '#ff6844'
      ctx.beginPath()
      ctx.moveTo(...end)
      ctx.lineTo(end[0] + unit * 0.72, end[1] + unit * 0.2)
      ctx.lineTo(end[0], end[1] + unit * 0.46)
      ctx.fill()
    }
  }
}
