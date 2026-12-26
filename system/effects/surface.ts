// The river demo supplies an authored channel. Game tiles have no downstream
// vector, so their streamlets travel both ways on the same continuous field.
export const waterLight = `
float waterNoise(vec2 p) {
  return sin(p.x + sin(p.y * .73)) * cos(p.y + .42 * sin(p.x * 1.75));
}
vec3 waterLight(vec3 ink,vec2 p,float t,float kind,float bank,float channel) {
  float river=1.-step(.5,kind);
  float swell=step(1.5,kind);
  float offshore=smoothstep(.04,1.55,bank);
  float pulse=waterNoise(p*.69+vec2(.14*t,.23*t));
  vec2 uv=p;
  uv.x+=river*(.22*sin(p.y*.94+.22*t)+.08*pulse);
  float speed=mix(.28,1.,offshore);
  float lane=.5+.5*sin(p.x*1.3);
  float eddy=sin(5.*bank+1.45*t+.8*pulse)*(1.-offshore);
  uv.y+=eddy*.12;
  vec2 scale=mix(vec2(2.8,9.),vec2(7.4,1.67),river);
  scale*=1.-swell*clamp(.35+.96*(kind-2.),.2,.64);
  float phase=t-.39*(1.-speed)*sin(1.8*t);
  float a=waterNoise(uv*scale+vec2(.31*t,1.1*phase)+pulse);
  float back=waterNoise(uv*scale-vec2(.32*t,1.3*phase)+pulse);
  a=mix(a,back,river*lane*(1.-channel));
  float b=waterNoise(uv.yx*scale.yx*1.76+vec2(mix(-.87,1.8,channel)*phase,.25*t)+1.2*a);
  float wave=.63*a+.37*b;
  float crest=smoothstep(.49,.83,wave)*(.65+.35*pulse);
  float glint=smoothstep(.58,.92,b)*smoothstep(.14,.8,a);
  float foam=(1.-smoothstep(.02,.41+.16*eddy,bank))*smoothstep(-.24,.48,b+.52*a);
  float breaker=(1.-offshore)*smoothstep(.58,.95,cos(bank*9.+t*2.1+pulse*1.6));
  vec3 c=ink*(.93+.09*wave+.09*pulse)+vec3(.04,.11,.075)*(1.-offshore);
  return mix(c,vec3(.89,1.,.97),min(.93,.44*crest+.64*glint+.72*foam+.21*breaker));
}
`

// Inputs are local geometry positions even when the host rebases a retained mesh.
export const surfaceMotion = {
  vertex: {
    CUSTOM_VERTEX_DEFINITIONS: 'varying vec3 artLocal;',
    CUSTOM_VERTEX_UPDATE_POSITION: `
      artLocal=positionUpdated-vec3(artAnchor.x,artAnchor.y,artAnchor.z);
      if(artAnchor.w<0.) {
        float h=max(0.,artLocal.y-.13);
        float phase=artClock.x*1.75+artClock.y*.33+artClock.z*.21-.54*h;
        float gust=.72*sin(phase)+.28*sin(phase*1.83+artLocal.z*1.8);
        float flex=h*min(h,3.6)*.009;
        positionUpdated.xz+=vec2(gust,.36*cos(phase*.84))*flex*artClock.w;
      }
    `,
  },
  fragment: {
    CUSTOM_FRAGMENT_DEFINITIONS: 'varying vec3 artLocal;\n' + waterLight,
    CUSTOM_FRAGMENT_UPDATE_DIFFUSE: `
      if(artAnchor.w>=0. && artLocal.y>=-.0001 && artLocal.y<.0025) {
        vec4 dist=vec4(8.+artLocal.x,8.-artLocal.x,8.+artLocal.z,8.-artLocal.z)+artEdges;
        vec2 tangent=artLocal.zx;
        vec2 rim=.46+.153*sin(1.48*tangent)+.136*cos(.72*tangent)+.066*cos(4.*tangent);
        float bank=max(0.,min(min(dist.x,dist.y)-rim.x,min(dist.z,dist.w)-rim.y));
        baseColor.rgb=waterLight(baseColor.rgb,artLocal.xz+artClock.yz,artClock.x,artAnchor.w,bank,0.);
      }
    `,
  },
}
