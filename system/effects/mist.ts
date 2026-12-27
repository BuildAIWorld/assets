export const mistShader = {
  vertexSource: `
      precision highp float;
      attribute vec3 position;
      uniform vec4 frame;
      varying vec2 point;
      void main(){
        point = frame.xy + position.xy * frame.zw;
        gl_Position = vec4(position.xy,0.,1.);
      }`,
  fragmentSource: `
      precision highp float;
      varying vec2 point;
      uniform vec2 radii;
      uniform float clock;
      float hash(vec2 p) {
        vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      float noise(vec2 v){
        vec2 i=floor(v),f=fract(v);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      float clouds(vec2 p){
        mat2 turn=mat2(1.68,1.21,-1.21,1.68);
        float value=0.;
        float weight=.52;
        for(int i=0;i<5;i++){
          value+=noise(p)*weight;
          p=turn*p+13.41;
          weight*=.5;
        }
        return value;
      }
      void main(){
        float radius=length(point/radii);
        if(radius<.72)discard;
        vec2 drift=vec2(clock*.047,clock*.013);
        vec2 p=point*vec2(.43,.59);
        float bank=clouds(p*.54-drift);
        float detail=clouds(p*1.3+bank*2.1-drift*1.63);
        float density=bank*.57+detail*.43;
        float edge=radius+(density-.5)*.58;
        float veil=smoothstep(.79,1.37,radius);
        float opacity=mix(veil,smoothstep(.84,1.27,edge),.68);
        opacity=max(opacity,smoothstep(1.16,1.44,radius));
        vec3 shadow=vec3(.38,.57,.72);
        vec3 light=vec3(.98,1.,1.);
        float billow=smoothstep(.24,.75,density);
        vec3 color=mix(shadow,light,.26+.74*billow);
        color+=vec3(.052,.041,.025)*(detail-.5);
        color+=vec3(.055,.039,.017)*smoothstep(.36,.63,bank)*(1.-billow);
        gl_FragColor=vec4(color,opacity);
      }`,
}
