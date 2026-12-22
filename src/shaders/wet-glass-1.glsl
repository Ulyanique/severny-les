
vec4 bladeFilm(vec2 p,float sweep,float side,float cycle,float ageBase,vec3 rubber){
 float radius=length(p);
 float radialMask=smoothstep(rubber.x-.001,rubber.x+.001,radius)*
                  (1.-smoothstep(rubber.y-.0012,rubber.y+.0012,radius));
 float start=asin(clamp(rubber.z/max(.001,radius),-.95,.95))+