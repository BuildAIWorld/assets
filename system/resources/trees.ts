import { treeId, type TreeAppearance, type TreeStyle, type TreeView } from '@myaiworld/assets/schemas/trees.mjs'
export { treeId, type TreeStyle, type TreeAppearance }

// A map symbol represents a stock, not an individual harvest slot.
export const builtInTree: TreeStyle = {
  id: treeId,
  base: ['#765035', '#805638', '#166254', '#228369', '#46aa73', '#90d66c'],
  views: {
    pine: ['#765035', '#805638', '#245d51', '#377e59', '#57a255', '#aad769'],
    round: ['#765035', '#805638', '#47853d', '#78af3d', '#78af3d', '#b9d84e'],
    gold: ['#765035', '#805638', '#b65f2b', '#ef942e', '#ef942e', '#ffcc48'],
    relief: ['#905534', '#905534', '#125f50', '#125f50', '#4ab46e', '#4ab46e'],
    island: ['#885132', '#885132', '#167560', '#229368', '#229368', '#42ad6b'],
    sunny: ['#885132', '#885132', '#b75129', '#dd7e2f', '#dd7e2f', '#ffab3b'],
    zone0: ['#835337', '#835337', '#155752', '#218366', '#218366', '#60b85b'],
    zone1: ['#835337', '#835337', '#a04336', '#e46832', '#e46832', '#ffba39'],
    zone2: ['#835337', '#835337', '#265371', '#247e8e', '#247e8e', '#79dbc7'],
    map: ['#765333', '#765333', '#175e50', '#2f8860', '#2f8860', '#63b569'],
  },
}

export function treePalette(style: TreeAppearance, view: TreeView) {
  if ('models' in style) style = builtInTree
  return style.views[view] ?? style.base
}
