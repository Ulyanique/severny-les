
  illumination*=mix(.72,1.05,z);
  vec4 v=viewMatrix*vec4(q,1.);
  if(kind<1.5){
    alpha*=smoothstep(.64,1.29,-v.z);
    vec3 drift=mat3(viewMatrix)*travel;
    vec2 path=(drift.xy+v.xy*drift.z/max(.65,-v.z));
    float rate=length(path);
    vec2 dir=rate>.001?path/rate:vec2(1.,0.);
    float streak=kind<.5?.27*radius:min(.107,rate*.0065);
    v.xy+=dir*position.x*(radius+streak)+vec2(-dir.y,dir.x)*position.y*radius;
    if(kind>.5)alpha*=clamp(radius/(radius+streak)*2.1,.29,1.);
  }else if(v.z<-.5){
   // Project the relative velocity at this flake's own depth. Its
   // centre advances with the snowfall; the tail follows behind it.
   vec3 drift=mat3(viewMatrix)*travel;
   vec2 velocityXY=drift.xy+v.xy*drift.z/max(.55,-v.z);
   float rate=length(velocityXY);
   vec2 dir=rate>.001?velocityXY/rate:vec2(1.,0.);
   float len=min(min(.218,.063*(-v.z)),rate*.0117);
   v.xy+=dir*(position.x*(radius+len)-len*.17)+vec2(-dir.y,dir.x)*position.y*radius;
   alpha*=clamp(radius/(radius+len)*2.1,.16,1.)*smoothstep(.55,1.42,-v.z);
  }else v.xy+=position.xy*radius;
  gl_Position=projectionMatrix*v;
  if(alpha<.001)gl_Position=vec4(3.,3.,1.,1.);
 }