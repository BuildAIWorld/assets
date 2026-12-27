// Angles are relative to the central meridian of the illustrated Vara coast.
// Red identifies the open coast, green the two closed silhouettes.
export const globeShader = {
  vertexSource: `
    precision highp float;
    attribute vec3 position;
    varying vec2 point;
    void main(){point=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentSource: `
    precision highp float;
    varying vec2 point;
    uniform sampler2D atlas;
    uniform vec4 lens;
    uniform vec4 orbit;
    uniform vec4 sun;
    uniform vec4 clouds;
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
        mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    float field(vec3 p){
      float z=floor(p.z);
      return mix(noise(p.xy+z*17.),noise(p.xy+(z+1.)*17.),smoothstep(0.,1.,fract(p.z)));
    }
    void main(){
      vec2 p=point*lens.xy;
      float radius=length(p);
      float rim=exp(-abs(radius-1.)*14.);
      vec3 color=mix(vec3(.018,.054,.13),vec3(.035,.18,.25),exp(-radius*radius*.69));
      color+=vec3(.1,.41,.49)*rim;
      vec2 grid=p*155.;
      color+=step(.994,hash(floor(grid)))*(1.-smoothstep(0.,.36,length(fract(grid)-.5)))*.78;
      if(radius<=1.){
        float z=sqrt(max(0.,1.-dot(p,p)));
        float c=cos(orbit.y),s=sin(orbit.y);
        vec3 n=vec3(p.x,c*p.y+s*z,c*z-s*p.y);
        float lon=atan(n.x,n.z)+orbit.x;
        float lat=asin(clamp(n.y,-1.,1.));
        vec2 uv=vec2(fract(.5+lon/6.2831853),.5+lat/3.14159265);
        vec2 land=texture2D(atlas,uv).rg;
        vec3 normal=vec3(sin(lon)*cos(lat),sin(lat),cos(lon)*cos(lat));
        vec3 map=normal*14.;
        float relief=.58*field(map)+.29*field(map*3.)+.13*field(map*8.);
        vec3 water=mix(vec3(.014,.23,.46),vec3(.04,.65,.74),relief);
        vec3 soil=mix(vec3(.09,.42,.31),vec3(.67,.82,.35),smoothstep(.2,.7,relief));
        soil=mix(soil,vec3(.88,.74,.44),smoothstep(.6,.77,relief));
        soil=mix(soil,vec3(.86,.96,.98),smoothstep(1.07,1.42,abs(lat)+relief*.25));
        // Sample only the illustrated open silhouette. Light one coast and
        // leave the two closed regions under their original green mask.
        float shore=texture2D(atlas,uv+vec2(.0022,-.0036)).r;
        float shelf=max(0.,shore-land.r);
        float cliff=max(0.,land.r-shore);
        water=mix(water,vec3(.41,.89,.83),.67*shelf);
        soil=mix(soil,vec3(.96,.83,.54),.68*cliff);
        color=mix(water,soil,land.r);
        color=mix(color,vec3(.29,.36,.43)+.23*relief,land.g);
        float daylight=dot(normal,sun.xyz);
        float cloud=mix(mix(clouds.x,clouds.y,uv.x),mix(clouds.z,clouds.w,uv.x),uv.y);
        vec3 air=map*vec3(.7,1.45,.83)+vec3(orbit.z*.055,0.,0.);
        float vapor=.63*field(air)+.24*field(air*3.)+.13*field(air*7.);
        float cover=smoothstep(.69-.28*cloud,.82-.16*cloud,vapor);
        color*=1.-.16*smoothstep(.49,.67,vapor)*(1.-cover);
        color=mix(color,vec3(.95,.98,1.),cover*.81);
        color*=mix(vec3(.24,.35,.55),vec3(1.),smoothstep(-.12,.14,daylight));
        color+=vec3(.45,.23,.06)*exp(-abs(daylight)*14.);
        color+=vec3(.22,.63,.74)*pow(1.-z,3.);
        color+=vec3(.09,.35,.42)*rim;
      }
      gl_FragColor=vec4(color,lens.z);
    }`,
}
