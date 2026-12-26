export const tideShader = {
  vertexSource: `
    precision highp float;
    attribute vec3 position;
    uniform mat4 worldViewProjection;
    varying vec2 p;
    void main(){p=position.xz; gl_Position=worldViewProjection*vec4(position,1.);}
    `,
  fragmentSource: `
    precision highp float;
    varying vec2 p;
    uniform float time;
    uniform float portrait;
    uniform sampler2D depthMap;
    float hash(vec2 v){
      vec3 a=fract(v.xyx*vec3(.1031,.1030,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float noise(vec2 v){
      vec2 i=floor(v), f=fract(v);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                 mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      float t=time*.55;
      vec2 uv=p/64.+.5;
      float shelf=texture2D(depthMap,uv).r;
      float swell=noise(p*1.25+vec2(t*.34,t*.53));
      vec2 screen=mix(p,vec2(-p.y,p.x),portrait);
      vec2 flow=screen*vec2(2.0,9.)+vec2(t,swell*2.4-t);
      float ripple=noise(flow)*.63+noise(flow*1.9+vec2(0.,t*2.))*.37;
      float haze=noise(p*.25+vec2(.06*t,0.));
      float shoal=clamp(shelf+.085*(swell-.5),0.,1.);
      vec3 c=mix(vec3(.025,.31,.56),vec3(.035,.69,.77),.24+.62*shoal+.23*haze);
      c=mix(c,vec3(.31,.94,.85),smoothstep(.48,1.,shoal)*.92);
      c+=.082*(ripple-.48)+.042*(swell-.5);
      float front=.5+.5*cos(6.28318*(shelf*4.4-t*.34+.19*swell+.08*ripple));
      float foam=smoothstep(.79,.99,front)*smoothstep(.76,1.,shoal);
      foam+=smoothstep(.94,1.,shelf)*smoothstep(.32,.77,ripple);
      float sun=smoothstep(.71,.91,ripple)*(.26+.67*haze)*smoothstep(.2,.66,swell);
      c=mix(c,vec3(.92,1.,1.),clamp(foam+sun,0.,1.));
      c=mix(c,vec3(.68,.87,.97),smoothstep(1.,23.,screen.y)*.48);
      gl_FragColor=vec4(c,1.);
    }`,
}
