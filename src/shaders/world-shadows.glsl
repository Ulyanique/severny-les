
uniform highp sampler2DShadow winterDepth;
uniform mat4 beamClip;
uniform float beamSpan;
uniform mat4 lampClips[6];
uniform vec4 lampTiles[6];
uniform vec2 shadowStep;
uniform float shadowOn;
float winterPCF(vec4 pos,vec4 rect,float strength) {
  if(pos.w<=0.0) return 1.;
  vec3 ndc=pos.xyz/pos.w;
  float edge=max(abs(ndc.x),abs(ndc.y));
  if(edge>=.999 || abs(ndc.z)>=1.) return 1.;
  vec2 texel=shadowStep;
  vec2 uv=rect.xy+(ndc.xy*.5+.5)*rect.zw;
  uv=clamp(uv,rect.xy+2.*texel,rect.xy+rect.zw-2.*texel);
  float z=ndc.z*.5+.5-.000009-.00068/pos.w;
  // Four rotated bilinear comparison taps. Do not mix across atlas boundaries.
  float vis=texture(winterDepth,vec3(uv+vec2(-.76,-.28)*texel,z));
  vis+=texture(winterDepth,vec3(uv+vec2(.28,-.76)*texel,z));
  vis+=texture(winterDepth,vec3(uv+vec2(.76,.28)*texel,z));
  vis+=texture(winterDepth,vec3(uv+vec2(-.28,.76)*texel,z));
  return 1.-strength*(1.-vis*.25)*(1.-smoothstep(.83,1.,edge));
}
float headShadow(vec3 p,vec3 n) {
  if(shadowOn<.5) return 1.;
  vec4 q=beamClip*vec4(p,1.);
  if(q.w<.4 || q.w>=60.)return 1.;
  q+=beamClip*vec4(n*(.006+.0025*q.w),0.);
  return winterPCF(q,vec4(0.,0.,beamSpan,beamSpan),.89*(1.-smoothstep(42.,60.,q.w)));
}
float lampShadow(int i,vec3 p,vec3 n) {
  if(shadowOn<.5)return 1.;
  vec4 q=lampClips[i]*vec4(p+(.055*n),1.);
  return winterPCF(q,lampTiles[i],.86);
}