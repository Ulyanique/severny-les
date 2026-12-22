,0.,1.))),1.5);
 float ridge=radialMask*exp(-abs((a-blade)*radius)*188.)*smoothstep(.0,.13,blade);
 return vec4(band*load,sheen*(.18+.82*load),ridge*load,mask);
}
vec4 wipeMarks(vec2 p){
 float cycle=wipeState.x,age=wipeState.y;
 vec4 l=bladeFilm(p-vec2(