import sheet from './animals.jpg'

// Crop the original illustration once per species, independent of picker order.
// A future portrait may use a different sheet or a standalone background.
function flatPortrait(tile: number) {
  const y = [165.5, 492, 807, 1107.5][Math.floor(tile / 4)]!
  const x = ((tile % 4) + 0.5) * 108.5
  return {
    backgroundImage: 'url(' + sheet + ')',
    backgroundSize: '434% 434%',
    backgroundPosition: (x - 50) / 3.34 + '% ' + ((y * 434) / 1254 - 50) / 3.34 + '%',
  }
}
export const portraitArt = {
  cat: flatPortrait(0),
  fox: flatPortrait(1),
  rabbit: flatPortrait(2),
  bear: flatPortrait(3),
  'red-panda': flatPortrait(4),
  owl: flatPortrait(5),
  dalmatian: flatPortrait(6),
  wolf: flatPortrait(7),
  otter: flatPortrait(8),
  panda: flatPortrait(9),
  deer: flatPortrait(10),
  duck: flatPortrait(11),
  lion: flatPortrait(12),
  koala: flatPortrait(13),
  raccoon: flatPortrait(14),
  tabby: flatPortrait(15),
}
