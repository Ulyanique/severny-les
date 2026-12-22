
    varying vec2 rel;
    varying vec4 shape,water;
    float hash(vec2 p){
      vec3 u=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      u+=dot(u,u.yzx+33.33);return fract((u.x+u.y)*u.z);
    }
    float grain(vec2 p){
      vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
      return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),
                 mix(hash(a+vec2(0.,1.)),hash(a+vec2(1.)),b.x),b.y);
    }
    vec2 local(vec2 v,float angle){
       float c=cos(angle),s=sin(angle);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);
    }
    void main(){
      float pane=shape.x;
      if(pane==0.?gl_FragCoord.y>=864.:(gl_FragCoord.y<864.||(gl_FragCoord.x-1152.)*pane<0.))discard;
      float ice=shape.y,seed=shape.z,fade=shape.w;
      vec2 w=local(rel,water.z)/water.xy;
      if(ice<0.){
        float h=fade*max(0.,1.-w.x*w.x)*(1.-smoothstep(.59,1.,abs(w.y)));
        gl_FragColor=vec4(.22*h,.24*h,0.,h);return;
      }
      // A rough clump recedes to an elongated lens. Grain positions stay
      // fixed in metres while ice thins, rather than swimming as it melts.
      float mass=0.;
      if(ice>.001){
        vec2 p=local(rel,seed)/water.w;
        p.y*=1.+.33*sin(4.21*seed);
        vec2 g=rel*155.+seed*21.;
        float coarse=grain(g),fine=grain(3.43*g+3.),crystal=grain(9.27*g+7.);
        float d=length(p)+.49*(coarse-.5)+.28*(fine-.5)+.21*(crystal-.5);
        float fill=1.-smoothstep(.54*ice+.15,.68*ice+.47,d);
        mass=fill*(.39+.32*fine+.23*crystal+.18*coarse)*smoothstep(.0,.56,ice);
      }
      w.x*=1.+.24*w.y;
      float rho=dot(w,w)+.046*sin(4.*w.x+seed)*cos(6.*w.y-seed);
      float wet=(1.-smoothstep(.60,1.,rho))*(1.-.16*ice);
      float bulge=wet*sqrt(max(0.,1.-rho))*min(.97,water.x*233.);
      gl_FragColor=vec4(max(.32*mass,bulge),wet,mass,0.)*fade;
    }