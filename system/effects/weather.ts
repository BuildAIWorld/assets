// Public presentation inputs. Time is local solar time in game milliseconds.
export type Weather = {
  sky: { local: number; daylight: number; height: number }
  air: {
    code: number
    slot: number
    cloud: number
    precipitation: number
    wind: number
    strongWind: boolean
    fog: boolean
    storm: boolean
  }
}
const clamp = (n: number) => Math.max(0, Math.min(1, n))
export function illumination(weather?: Weather) {
  const daylight = weather?.sky.daylight ?? 43200000
  const horizon = daylight / 2 - Math.abs((weather?.sky.local ?? 43200000) - 43200000)
  const day = clamp(0.5 + horizon / 7200000)
  const dusk = 4 * day * (1 - day)
  const air = weather?.air
  const shade = 1 - (air?.cloud ?? 0) * 0.000018 - (air?.storm ? 0.1 : 0)
  const amount = air ? 0.28 + (0.72 * air.precipitation) / 10000 : 0
  return {
    red: (0.39 + 0.61 * day + 0.17 * dusk) * shade,
    green: (0.5 + 0.5 * day - 0.07 * dusk) * shade,
    blue: (0.76 + 0.24 * day - 0.21 * dusk) * shade,
    haze: air?.fog ? 1 : (air?.cloud ?? 0) * 0.000025,
    wind: air ? air.wind / (air.strongWind ? 160 : 360) : 0,
    rain: air?.code === 3 ? amount : air?.code === 4 ? amount / 2 : 0,
    snow: air?.code === 5 ? amount : air?.code === 4 ? amount / 2 : 0,
    storm: air?.storm ? 1 : 0,
  }
}

export const precipitationShader = {
  vertexSource: `
    precision highp float;
    attribute vec3 position;
    uniform mat4 viewProjection;
    uniform mat4 view;
    uniform vec3 center;
    uniform vec4 weather;
    varying vec2 uv;
    varying float flake,opacity;
    float seed(float i){return fract(sin(i*78.233)*43758.5453);}
    void main(){
      float i=position.z+1.;
      uv=position.xy;
      flake=mod(i,2.);
      float speed=mix(13.,1.7,flake)*(.8+.45*seed(i+17.));
      float clock=weather.x;
      float fall=fract(seed(i+37.)+speed*clock/12.);
      float wind=weather.y;
      vec3 p=vec3(fract(seed(i)+clock*wind/22.+flake*.023*sin(clock*1.7+i))-.5,
                  1.-fall,seed(i+395.)-.5)*vec3(22.,12.,22.);
      opacity=mix(weather.z,weather.w,flake)*smoothstep(0.,.12,fall)*(1.-smoothstep(.94,1.,fall));
      p.xz+=flake*vec2(.25*sin(clock*2.+i),.21*cos(clock*1.6+i));
      p+=center;
      vec3 right=vec3(view[0].x,view[1].x,view[2].x);
      vec3 up=vec3(view[0].y,view[1].y,view[2].y);
      float depth=seed(i+419.);
      float size=.018+.036*depth;
      opacity*=.68+.32*depth;
      opacity*=1.-.57*smoothstep(.965,1.,fall);
      p+=uv.x*right*mix(.008+.005*depth,size,flake);
      p+=uv.y*mix(vec3(-wind/speed,1.,0.)*(.116+depth*.094),up*size,flake);
      gl_Position=viewProjection*vec4(p,1.);
    }`,
  fragmentSource: `
    precision highp float;
    varying vec2 uv;
    varying float flake,opacity;
    void main(){
      float edge=1.-smoothstep(.48,1.,length(uv));
      gl_FragColor=vec4(mix(vec3(.71,.88,1.),vec3(1.),flake),edge*opacity*mix(.46-.24*uv.y,.93,flake));
    }`,
}
