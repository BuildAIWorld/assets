import { plainDetails, terrain, type TerrainPlot } from '../terrain/appearance.js'

// Project this one plot into the confirmation row without opening another WebGL context.
export function BirthplaceThumbnail({ plot }: { plot: TerrainPlot }) {
  const { trees, rocks } = plainDetails(plot)
  const project = (x: number, z: number) => `translate(${32 + 30 * (x + z)} ${32 + 14 * (x - z)})`
  return (
    <svg viewBox="0 0 64 60" aria-hidden="true">
      <path fill="#714431" d="M2 32 32 46 62 32V39L32 56 2 39Z" />
      <path fill="#a96a42" d="M2 32 32 46V56L2 41Z" />
      <path fill={terrain(plot)} d="M2 32 32 18 62 32V36L32 50 2 36Z" />
      <path fill="#102a3080" d="M2 32 32 46 62 32V36L32 50 2 36Z" />
      <path fill="#fff4b748" d="M2 32 32 18 62 32 32 21Z" />
      {plot.prepared ? (
        <path
          stroke="#925b42"
          strokeWidth="2.5"
          d="M10 31l24 11M16 28l24 11M22 25l24 11M28 22l24 11"
        />
      ) : (
        <>
          {rocks.map(({ x, z }, i) => (
            <g key={i} transform={project(x, z)}>
              <ellipse cx="1" cy="0.7" rx="5.4" ry="1.8" fill="#1736445c" />
              <path fill="#74849b" d="M-4 0 -2-5 2-5 4 0 1 2Z" />
              <path fill="#49536a" d="M0-1 2-5 4 0 1 2Z" />
              <path fill="#e5eff2" d="M-4 0 -2-5 2-5 0-1Z" />
              <path fill="#1595ac" d="M-2-4 -3-9 -1-12 1-9 1-4Z" />
              <path fill="#8ff5ec" d="M-1-12 1-9 1-4 0-5Z" />
              <path fill="#d9fff2" d="M-1-12 1-9 0-8 -3-9Z" />
            </g>
          ))}
          {trees.map(({ x, z, height }, i) => (
            <g key={i} transform={`${project(x, z)} scale(1 ${height})`}>
              <ellipse cx="2" rx="8" ry="3" fill="#123e4466" />
              <path stroke="#794829" strokeWidth="3" d="M0 0V-10" />
              <path fill="#125f50" d="M-9-6 0-28 9-6 0-3Z" />
              <path fill="#208765" d="M-8-10 0-31 8-11 0-7Z" />
              <path fill="#4ab46e" d="M-7-15 0-34 7-15 0-12Z" />
              <path fill="#b4f785" d="M-7-15 0-34 0-12Z" />
              <path fill="#15395255" d="M0-34 7-15 5-16 8-11 5-12 9-6 0-3 2-10 0-9 2-16 0-14Z" />
              <path fill="#88d776" d="M-9-6 -5-13 -2-10Z M-9-12 -4-19 -1-16Z" />
            </g>
          ))}
        </>
      )}
    </svg>
  )
}
