
 attribute float panel,turn;
 varying vec3 P,N,L;
 varying float frontPanel;
 void main(){
   P=(instanceMatrix*vec4(position,1.)).xyz;
   N=mat3(instanceMatrix)*normal;
   L=vec3(position.x*turn,position.y-.91,position.z)/.56;
   frontPanel=panel;
   gl_Position=projectionMatrix*viewMatrix*vec4(