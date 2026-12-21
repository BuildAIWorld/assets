// Rendezvous hashing keeps existing assignments stable when a new ID loses the vote.
export function varietyAt<T extends { id: string }>(
  entries: readonly T[],
  plot: { x: number; z: number },
) {
  const seed = Math.imul(plot.x, 374761393) ^ Math.imul(plot.z, 668265263)
  let best = -1
  let chosen: T | undefined
  for (const entry of entries) {
    let h = seed ^ 2166136261
    for (let i = 0; i < entry.id.length; i++) h = Math.imul(h ^ entry.id.charCodeAt(i), 16777619)
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    const score = (h ^ (h >>> 16)) >>> 0
    if (!chosen || score > best || (score === best && entry.id < chosen.id)) {
      best = score
      chosen = entry
    }
  }
  return chosen
}
