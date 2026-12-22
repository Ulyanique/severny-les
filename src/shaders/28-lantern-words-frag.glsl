
       uniform sampler2D mask;
       uniform float amount,vapor,reply,veil,drift,nearInk;
       varying vec2 uv0;
       float noiseHash(vec2 q){
         vec3 p=fract(q.xyx*vec3(.1031,.103,.0973));
         p+=dot(p,p.yzx+33.33);
         return fract((p.x+p.y)*p.z);
       }
       float field(vec2 q){
         vec2 cell=floor(q),p=fract(q);
         p=p*p*(3.-2.*p);
         return mix(mix(noiseHash(cell),noiseHash(cell+vec2(1.,0.)),p.x),
           mix(noiseHash(cell+vec2(0.,1.)),noiseHash(cell+vec2(1.)),p.x),p.y);
       }
       void main(){
         float t=vapor;
         vec2 p=uv0;
         // Refraction belongs to the strokes alone. Coordinates are local to
         // the inscription; neither camera motion nor the HUD drives them.
         if(nearInk>0.){
           vec2 cell=(p-.5)*vec2(19.2,6.88);
           vec2 flow=vec2(.19,-.43)*drift;
           vec2 n=vec2(field(cell*vec2(1.3,2.1)+flow),
                       field(cell*vec2(1.65,.84)+flow.yx+4.1))-.5;
           vec2 wave=sin(vec2(5.2*cell.y,3.8*cell.x)+vec2(1.25,-1.05)*drift+2.6*n);
           p+=(n*.115+wave*.015)*nearInk/vec2(19.2,6.88);
         }
         float opacity=1.;
         float level=0.;
         if(t>0.){
           // Advect bright strokes upwards at different speeds. Low frequency
           // curl gives each stroke a tail, fine eddies break up its edges.
           vec2 q=p*vec2(19.2,6.88);
           float plume=field(q*vec2(1.35,.46)-vec2(.21,1.8)*t);
           float swirl=field(q*vec2(2.6,.93)-vec2(-.8,2.4)*t);
           float fine=field(q*vec2(6.6,2.2)-vec2(.2,4.2)*t);
           float age=t*(.35+.98*plume+.42*swirl);
           float side=t*(.36+1.4*(swirl-.5)+.6*(fine-.5));
           p-=vec2(side/19.2,age*(.48+1.38*t)/6.88);
           opacity=(1.-smoothstep(.2,1.,t))*(1.-smoothstep(.35,1.2,age+.5*t*fine));
           float blur=1.+t*2.7;
           vec2 trail=vec2(.002*side,.026*age);
           level=.48*texture2D(mask,p,blur-1.).r+.31*texture2D(mask,p+trail,blur-.45).r+
                 .21*texture2D(mask,p+2.*trail,blur).r;
         }else{
           // In the distance the strokes blend into a low-frequency glow.
           vec2 lines=texture2D(mask,p,veil*2.35).rg;
           level=mix(lines.g,lines.r,reply);
         }
         vec3 red=vec3(1.,.006,.015)+vec3(0.,.026,.03)*level;
         gl_FragColor=vec4(red*level*amount*opacity,0.);
       }