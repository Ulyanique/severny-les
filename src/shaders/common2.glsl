
 uniform sampler2D hideMap,wearMap;
 uniform vec4 finish;
 uniform vec3 touch;
 vec3 specNormal;
 float specStrength;
 uniform float specBase;
 // Blend the three projections in gradient space. All sizes are in metres.
 vec3 surfaceDetail(sampler2D pattern,vec3 p,vec3 w,out vec2 masks){
   vec4 a=texture2D(pattern,p.zy);
   vec4 b=texture2D(pattern,p.xz);
   vec4 c=texture2D(pattern,p.xy);
   masks=(a.ba*w.x+b.ba*w.y+c.ba*w.z);
   vec2 zero=vec2(128./255.);
   vec2 u=(a.rg-zero)*w.x,vv=(b.rg-zero)*w.y,t=(c.rg-zero)*w.z;
   return vec3(vv.x+t.x,u.y+t.y,u.x+vv.y)*2.;
 }
 float rub(vec3 p,vec3 extent){
   vec3 q=p/extent;
   return exp(-dot(q,q));
 }
 vec3 pinch(vec3 d,vec3 r,float depth){
   vec3 q=d/r;
   return (q/r)*(2.*depth*exp(-dot(q,q)));
 }
 