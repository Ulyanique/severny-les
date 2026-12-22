];
         void main(){
           vec4 mvPosition=partView[int(cabinPart)]*vec4(position,1.);
           gl_Position=projectionMatrix*mvPosition;
         }