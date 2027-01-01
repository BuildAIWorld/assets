export type Cell = { x: number; z: number }

// Shared with the host's height table and prepared-cell set.
export const cellKey = ({ x, z }: Cell) => x + ',' + z
