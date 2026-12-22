
   uniform mat4 intoWorld;
   varying vec3 pos,N,V;
   varying vec2 panel;
   void main(){
     mat3 R=mat3(intoWorld);
     pos=(intoWorld*vec4(position,1.)).xyz;
     V=R*(cameraPosition-position);
     N=R*normal;
     panel=position.xz;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }