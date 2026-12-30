// Babylon WebGL shader pair. 'current' comes from the clipped surface mesh.
// Supply the plot centre modulo 64 in metres. All noise is periodic across that wrap.
export const currentShader = {
  vertexSource: `
    precision highp float;
    attribute vec3 position;
    attribute vec4 current;
    uniform mat4 worldViewProjection;
    uniform vec2 origin;
    varying vec2 p;
    varying vec4 flow;
    varying vec2 offset;
    varying float distanceToEye;
    void main(){
      gl_Position=worldViewProjection*vec4(position,1.);
      distanceToEye=gl_Position.w;
      p=origin+position.xz;
      offset=position.xz;
      flow=current;
    }`,
  fragmentSource: `
    precision highp float;
    varying vec2 p;
    varying vec2 offset;
    varying float distanceToEye;
    varying vec4 flow;
    uniform vec3 shallow,deep;
    uniform vec4 wake,atmosphere;
    uniform float seconds,ice,snow,swell;
    const float unit=.098174770424681;
    float wave(vec2 q,vec2 frequency){
      return sin(dot(q,frequency)*unit);
    }
    float randomCell(vec2 cell){
      vec3 v=fract(vec3(mod(cell,256.),mod(cell.x,256.))*.1031);
      v+=dot(v,v.yzx+33.33);
      return fract((v.x+v.y)*v.z);
    }
    float flecks(vec2 q){
      vec2 grid=4.*q;
      vec2 f=fract(grid);
      f=f*f*(3.-2.*f);
      vec2 k=floor(grid);
      return mix(mix(randomCell(k),randomCell(k+vec2(1.,0.)),f.x),
                 mix(randomCell(k+vec2(0.,1.)),randomCell(k+vec2(1.)),f.x),f.y);
    }
    // Stretch bright patches down the local tangent without rotating the noise at bends.
    vec2 thread(vec2 q,vec2 stepAlong){
      float a=flecks(q), b=flecks(q+stepAlong), c=flecks(q-stepAlong);
      return vec2((a+b+c)/3.,a);
    }
    void main(){
      float depth=flow.z;
      float speed=length(flow.xy);
      float running=smoothstep(.04,.75,speed);
      vec2 tangent=flow.xy/max(speed,.01);
      float wet=smoothstep(.0,.22,depth);
      float t=seconds;
      // Overlapping advected layers reset at zero opacity, avoiding cumulative shear.
      float cycle=t*.63;
      float phase=fract(cycle);
      vec2 stepAlong=tangent*.17;
      vec2 qa=p-flow.xy*(phase-.5)/.63+mod(floor(cycle),64.)*vec2(5.,7.);
      vec2 qb=p-flow.xy*(fract(phase+.5)-.5)/.63+mod(floor(cycle+.5),64.)*vec2(3.,5.)+vec2(7.,3.);
      vec2 a=thread(qa,stepAlong);
      vec2 b=thread(qb,stepAlong);
      vec2 drift=mix(b,a,1.-abs(phase*2.-1.));
      // Fine striations and broken foam travel with the same reach as the broad current.
      float detail=mix(flecks(qb*3.),flecks(qa*3.),1.-abs(phase*2.-1.));
      float swellWave=sin(dot(p,vec2(9.,18.))*unit-1.4*t+.34*wave(p,vec2(17.,9.)));
      float ripple=sin(dot(p,vec2(45.,-87.))*unit-1.15*t+1.7*wave(p,vec2(51.,39.)));
      float still=.49+.16*ripple+.18*mix(wave(p+vec2(.13*t,0.),vec2(81.,47.)),swellWave,swell);
      float light=mix(still,drift.x+.12*(detail-.5),running);
      float caustic=wave(p+.07*sin(t),vec2(28.,16.))*.04;
      vec3 col=mix(shallow,deep,smoothstep(.0,.94,depth+caustic));
      col=mix(col,vec3(.09,.29,.39),.18+.16*(1.-wet));
      // Refract a stationary layer of pebbles through moving shallows.
      vec2 floorUV=p*2.+vec2(light-.5,detail-.5)*.039;
      float grit=flecks(floorUV);
      float sand=smoothstep(.14,.8,grit);
      vec3 bed=mix(vec3(.18,.31,.29),vec3(.61,.65,.48),sand);
      float shallows=1.-smoothstep(.04,.38,depth);
      col=mix(col,bed,shallows*.58);
      col*=.86+.24*light+.045*drift.y;
      col+=vec3(.046,.079,.093)*smoothstep(.48,.76,light);
      float ribbons=smoothstep(.68,.87,light);
      float glint=smoothstep(.81,.94,drift.y)*smoothstep(.59,.79,light);
      float white=flow.w*smoothstep(.24,.78,drift.y+.38*(detail-.5));
      float spray=smoothstep(.71,.94,detail)*smoothstep(.47,.84,drift.y)*running;
      float fringe=(1.-wet)*smoothstep(.35,.77,drift.y)*(.17+.26*running);
      float breaker=smoothstep(.44,.85,swellWave)*swell*(1.-running)*shallows;
      float rim=(1.-smoothstep(.01,.094,depth))*smoothstep(.33,.77,detail);
      float froth=.39*ribbons+.66*glint+white+fringe+.54*spray+.47*breaker+.26*rim;
      vec2 rel=offset-wake.xy;
      float radius=length(rel);
      float tail=max(0.,-dot(rel,vec2(sin(wake.z),cos(wake.z))));
      froth+=wake.w*wet*exp(-1.9*radius+tail)*(.45+.32*sin(17.*radius-5.*t));
      col=mix(col,vec3(.88,.99,.975),clamp(froth,0.,.96));
      float floe=.5+.25*wave(p,vec2(27.,-21.))+.18*wave(p,vec2(13.,41.))+.07*flecks(p);
      if(ice>=1. || (ice>0. && floe<ice)){
        vec3 crust=mix(vec3(.43,.68,.78),vec3(.79,.94,.96),.4+.6*flecks(p));
        col=mix(crust,vec3(.91,.965,.99),snow*smoothstep(.06,.38,ice-floe));
      }
      vec3 sun=atmosphere.r>0.?atmosphere.rgb:vec3(1.);
      float mist=smoothstep(12.,64.,distanceToEye)*(.14+.56*atmosphere.w);
      gl_FragColor=vec4(mix(col,vec3(.74,.86,.91),mist)*sun,1.);
    }`,
}
