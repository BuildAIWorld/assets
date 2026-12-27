# Scene effects

[tide.ts](tide.ts), [mist.ts](mist.ts) and [expedition.ts](expedition.ts) provide tide, boundary fog and exploration background shaders. [particles.ts](particles.ts) draws foam, smoke and sparks. [ceremony.ts](ceremony.ts) draws the birth platform, starlight, rings and character shadows. The [client](https://github.com/BuildAIWorld/web/blob/main/src/engine/official/README.md) compiles shaders, binds materials and drives updates.

[Parent guide](../README.md) · [Contributor instructions](../../AGENTS.md)

[weather.ts](weather.ts) maps public local time and weather to light, haze, wind and a single rain/sleet/snow shader. [globe.ts](globe.ts) projects the navigation coast mask, cloud field and solar terminator onto a sphere. Both are exported through models.js. They do not describe playable land.

[surface.ts](surface.ts) exports the `waterLight` GLSL helper and `surfaceMotion` hooks. Bind the motion value from `waterPaint` for streams, ripples and length-scaled swells. A negative value selects foliage. The host binds the clock, original coordinates, four exposed shore distances and local anchor. Water movement stays below floes. Wind displacement grows with height above the root. Both need a WebGL host, with the static mesh used independently.

The optional surfaceMotion.swimmer fragment extends the diffuse hook for hosts providing a vec4 artWake uniform with original world X/Z in metres, heading in radians and strength. Zero disables it. Banks and floes occlude ripples and wake streaks. The base hooks still work without the uniform.

[Surface lighting](surface.ts) breaks long waves into short crests using the existing world coordinates. Wake intensity follows the host uniform. Gusts phase across the tips with zero flex at the root. Rain streaks taper and snow varies in size. The atlas shader samples the red coastline for a shelf while preserving the green mask for closed regions. [Ceremony](ceremony.ts) spaces smaller sparks away from the face and marks the selection ring in groups of five. Birth and gathering duration remain host inputs.
