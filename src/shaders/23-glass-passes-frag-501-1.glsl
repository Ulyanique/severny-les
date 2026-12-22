
    varying vec2 coord;varying vec4 meta;varying float size;
    void main(){
      vec2 p=coord;float seed=meta.w;
      if(meta.z<0.){
        float crossSection=max(0.,1.-p.x*p.x);
        float thread=crossSection*(1.-smoothstep(.62,1.,abs(p.y)))*meta.y;
        gl_FragColor=vec4(.134*thread,0.,0.,thread);
        return;
      }
      float ice=meta.z;
      float edge=sin(seed+4.7*p.x+2.3*p.y)*sin(seed+5.7*p.y-2.9*p.x);
      p.x*=1.-.155*p.y;
      float grit=sin(13.*p.x+seed)*cos(p.y*10.+seed);
      float rim=dot(p,p)+(.062+.243*ice)*edge+.141*ice*grit;
      float dome=max(0.,1.-rim);
      float cover=meta.y*(1.-smoothstep(.69,1.,rim));
      gl_FragColor=vec4(sqrt(dome)*cover*min(.94,185.*size),
                      cover*(1.-.62*ice),cover*ice*(.82+.18*grit),0.);
    }