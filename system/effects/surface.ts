// Legacy tiles lack a downstream vector. Surveyed terrain uses currentShader.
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
  // Streaks stretch along the channel, ripples cross in two directions,
  // long offshore ridges fold and brighten as they reach the shallows.
  float streamTime=.89*phase+.39*sin(phase*.33);
  float streak=waterNoise(uv*vec2(3.31,1.74)+vec2(.17*t,1.51*phase));
  float drift=mix(streak,waterNoise(uv*vec2(4.21,2.04)-vec2(.26*t,1.2*phase)),lane*(1.-channel));
  float filaments=sin(uv.x*22.+2.3*waterNoise(uv*vec2(1.8,.85)+vec2(.17*t,streamTime))+.94*pulse);
  float ribbon=smoothstep(.71,.99,filaments)*smoothstep(-.12,.68,drift)*(.38+.62*abs(a));
  float ripple=cos(dot(uv,vec2(6.7,3.2))+1.93*t+1.84*pulse);
  float roll=sin(dot(uv,vec2(1.85,3.76))*(1.45-.29*kind)+1.51*t+.96*pulse);
  wave+=river*.24*ribbon+(1.-river)*(1.-swell)*.18*ripple+swell*.29*roll;
  // Break the rolling highlights into short, hard-edged facets. Their phase
  // uses the same world coordinates as the swell on the next tile.
  float lip=smoothstep(.27,.51,wave)*(1.-smoothstep(.54,.71,wave));
  float crest=smoothstep(.58,.86,wave)*(.63+.37*pulse);
  float facets=lip*smoothstep(-.14,.58,b+.35*pulse);
  float glint=smoothstep(.58,.92,b)*smoothstep(.14,.8,a);
  float foam=(1.-smoothstep(.02,.41+.16*eddy,bank))*smoothstep(-.24,.48,b+.52*a);
  float breaker=(1.-offshore)*smoothstep(.58,.95,cos(bank*9.+t*2.1+pulse*1.6));
  vec3 c=ink*(.96+.12*wave+.086*pulse)+vec3(.09,.16,.091)*(1.-offshore);
  c+=vec3(.023,.054,.092)*offshore*(1.-river*.54);
  c=mix(c,vec3(.57,.94,.89),facets*(.27+swell*.12));
  return mix(c,vec3(.89,1.,.97),min(.93,.42*crest+.57*glint+.79*foam+(.16+swell*.32)*breaker+.33*river*ribbon));
}
`

// Only hosts that bind a wake uniform append this fragment. Floes and bank
// polygons are above the animated surface, so their depth hides the wake.
const swimmer = `
  if (artAnchor.w>=0. && artWake.w>0. && artLocal.y>=-.0001 && artLocal.y<.0025) {
    vec2 offset=artLocal.xz+artClock.yz-artWake.xy;
    vec2 direction=vec2(sin(artWake.z),cos(artWake.z));
    float trail=-dot(offset,direction);
    float side=dot(offset,vec2(direction.y,-direction.x));
    float impact=length(offset)+.045*sin(side*12.+artClock.x*4.);
    float splash=smoothstep(.84,.98,waterNoise(offset*vec2(23.,15.)+artClock.x*3.));
    splash*=1.-smoothstep(.36,.78,impact);
    float rings=smoothstep(.68,1.,cos(impact*18.-artClock.x*6.))*(1.-smoothstep(.31,1.46,impact));
    float wake=1.-smoothstep(.025,.17,abs(abs(side)-.26-.32*trail+.048*sin(9.*trail-4.*artClock.x)));
    wake*=smoothstep(-.25,.4,trail)*(1.-smoothstep(.48,2.16,trail));
    baseColor.rgb=mix(baseColor.rgb,vec3(.86,1.,.99),min(.88,(.31*rings+.76*wake*(.78+.22*cos(17.*trail-5.*artClock.x))+.86*splash)*artWake.w));
  }
`

// Inputs are local geometry positions even when the host rebases a retained mesh.
export const surfaceMotion = {
  swimmer,
  vertex: {
    CUSTOM_VERTEX_DEFINITIONS: 'varying vec3 artLocal;',
    CUSTOM_VERTEX_UPDATE_POSITION: `
      artLocal=positionUpdated-vec3(artAnchor.x,artAnchor.y,artAnchor.z);
      if(artAnchor.w<0.) {
        float h=max(0.,artLocal.y-.13);
        vec2 cell=mod(artClock.yz,256.);
        float phase=artClock.x*1.75+dot(cell,vec2(13.,9.))*.0245436926-.54*h;
        float twig=smoothstep(.45,1.8,h)*sin(phase*2.18+3.2*artLocal.z+artLocal.x*1.4);
        float gust=.69*sin(phase)+.23*sin(phase*1.83+artLocal.z*1.8)+.16*twig;
        float crown=smoothstep(.75,2.55,h);
        gust+=.17*crown*sin(phase*3.91+5.6*artLocal.x+4.2*artLocal.z);
        float flex=h*min(h,3.6)*.009*(.58+.42*crown);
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
