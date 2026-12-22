
    attribute vec4 slushPatch,pose,liquid;
    varying vec2 rel;
    varying vec4 shape,water;
    void main(){
      shape=pose;water=liquid;
      rel=position.xy*2.*slushPatch.zw;
      vec2 m=slushPatch.xy+rel;
      vec2 px=pose.x==0.?(m+vec2(.5,.041))*(2304./1.656):
         vec2(pose.x<0.?0.:1152.,864.)+960.*(m+vec2(.12,.06));
      gl_Position=vec4(2.*px/vec2(2304.,1376.)-1.,0.,1.);
    }