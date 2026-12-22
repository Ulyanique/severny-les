
float random2(vec2 a){vec3 p=fract(a.xyx*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float valueNoise(vec2 p){
 vec2 id=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(random2(id),random2(id+vec2(1.,0.)),f.x),mix(random2(id+vec2(0.,1.)),random2(id+vec2(1.)),f.x),f.y);
}
