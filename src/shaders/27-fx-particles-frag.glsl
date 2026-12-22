
 uniform sampler2D noiseTile;
 uniform float time;
 varying vec2 coord;
 varying vec3 illumination;
 varying float alpha,kind,shift;
 void main(){
  float r=dot(coord,coord)*4.; if(r>1.) discard;
  float opacity=alpha;
  if(kind<.5){
   vec2 q=coord*.035+vec2(shift+time*.008,shift*.41+time*.01);
   float gr=texture2D(noiseTile,q).r*.52+texture2D(noiseTile,q*2.5).r*.29+texture2D(noiseTile,q*8.).r*.19;
   opacity*=smoothstep(.18,.83,gr)*pow(1.-r,1.65);
  }else if(kind<1.5){
   float edge=.13*sin(17.*coord.x+shift*31.)*cos(11.*coord.y+shift*18.);
   opacity*=1.-smoothstep(.21,1.,r+edge);
  }else opacity*=(1.-smoothstep(.11,1.,r))*(1.+.62*coord.x);
  gl_FragColor=vec4(illumination,opacity);
 }