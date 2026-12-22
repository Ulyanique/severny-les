
    attribute vec4 dropPatch,shape;
    varying vec2 coord;
    varying vec4 meta;
    varying float size;
    void main(){
      coord=position.xy*2.;meta=shape;size=dropPatch.z;
      float c=cos(shape.x),s=sin(shape.x);
      vec2 q=dropPatch.xy+mat2(c,-s,s,c)*(coord*dropPatch.zw);
      gl_Position=vec4((q+vec2(.5,.041))*vec2(2./1.656,2./.621)-1.,0.,1.);
    }