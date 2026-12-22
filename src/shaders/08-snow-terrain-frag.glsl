
    varying vec4 layers;
    varying vec2 offset;
    void main(){
     float r=dot(offset,offset);
     float q=max(0.,1.-r);
     gl_FragColor=layers*(q*q*q);
    }