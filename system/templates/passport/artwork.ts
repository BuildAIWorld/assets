import auroraCover from './aurora/cover.svg'
import auroraLandscape from './aurora/landscape.svg'
import auroraSeal from './aurora/seal.svg'
import solaraCover from './solara/cover.svg'
import solaraLandscape from './solara/landscape.svg'
import solaraSeal from './solara/seal.svg'

export const artwork = {
  aurora: { cover: auroraCover, landscape: auroraLandscape, seal: auroraSeal },
  solara: { cover: solaraCover, landscape: solaraLandscape, seal: solaraSeal },
}

export type PassportArt = (typeof artwork)[keyof typeof artwork]
