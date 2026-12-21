import { roads, type Point } from '../terrain/atlas.js'
export function populate(walker: (path: Point[], offset: number, shirt?: string) => void) {
  const road = roads[0]!
  walker(road.slice(0, 5), 0.12, '#d33827')
  walker(road.slice(4, 8), 0.27, '#1555b3')
  walker(road.slice(7, 10), 0.39, '#f9e9cd')
  walker(roads[1]!, 0.65, '#297878')
  walker(roads[2]!, 0.28, '#952635')
  walker(
    [
      [-5.57, -5.56],
      [-4.22, -5.53],
    ],
    0.22,
  )
  walker(
    [
      [-5.85, -5.87],
      [-4.78, -6.04],
    ],
    0.14,
  )
  walker(
    [
      [-2.5, 4.45],
      [-1.44, 4.4],
    ],
    0.41,
  )
  walker(
    [
      [-2.38, 4.82],
      [-1.53, 4.81],
    ],
    0.08,
  )
}
