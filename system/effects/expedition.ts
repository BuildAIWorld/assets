export const expeditionShader = (a: number, side: number) => ({
  vertexSource: `precision highp float;
 attribute vec3 position;
 uniform mat4 worldViewProjection;
 varying vec2 p;
 void main(){p=position.xz+vec2(${(-a).toFixed(1)});gl_Position=worldViewProjection*vec4(position,1.);}`,
  fragmentSource: `precision highp float;
 varying vec2 p;
 float line(vec2 uv,float width){
 vec2 d=abs(fract(uv-.5)-.5)/max(fwidth(uv),vec2(.00001));
 return 1.-smoothstep(.0,width,min(d.x,d.y));}
 void main(){
 vec2 q=p/${side.toFixed(1)};
 float d=min(min(q.x,q.y),min(1.-q.x,1.-q.y));
 float shine=.5+.5*sin(p.x*.076+sin(p.y*.084))*cos(p.y*.05);
 vec3 color=mix(vec3(.026,.119,.177),vec3(.04,.206,.25),shine);
 color+=vec3(.13,.47,.53)*(.32*line(p,.78)+.4*line(p/16.,1.1)+.44*line(p/64.,1.4));
 color+=vec3(.13,.38,.4)*exp(-d*75.);
 color+=vec3(.24,.62,.59)*(1.-smoothstep(.0,.006,d));
 gl_FragColor=vec4(color,1.);}`,
})
