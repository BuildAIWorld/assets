# Scene effects

[tide.ts](tide.ts), [mist.ts](mist.ts) and [expedition.ts](expedition.ts) provide tide, boundary fog and exploration background shaders. [particles.ts](particles.ts) draws foam, smoke and sparks. [ceremony.ts](ceremony.ts) draws the birth platform, starlight, rings and character shadows. The [client](https://github.com/BuildAIWorld/web/blob/main/src/engine/official/README.md) compiles shaders, binds materials and drives updates.

[Parent guide](../README.md) · [Contributor instructions](../../AGENTS.md)

[weather.ts](weather.ts) maps public local time and weather to light, haze, wind and a single rain/sleet/snow shader. [globe.ts](globe.ts) projects the navigation coast mask, cloud field and solar terminator onto a sphere. Both are exported through models.js. They do not describe playable land.
