
 uniform sampler2D bonnetTex;
 uniform vec2 bonnetRect;
 vec3 overBody(vec3 road,vec2 coord){
   float row=(coord.y-bonnetRect.x)/max(.0001,bonnetRect.y);
   if(bonnetRect.y<=0.||row<=0.||row>=1.)return road;
   vec4 paint=texture2D(bonnetTex,vec2(coord.x,row));
   return paint.rgb+(1.-paint.a)*road;
 }
