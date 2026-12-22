
   varying vec3 pos,N,V;
   varying vec2 panel;
   uniform vec4 lamps[6];
   void main(){
     vec3 n=normalize(N),v=normalize(V);
     float nv=max(.0005,dot(n,v));
     float d=abs(panel.x-.326);
     float fold=.699+.054*(panel.y+1.66);
     float seam=1.-smoothstep(.0012,.004+fwidth(d)*.48,abs(d-fold));
     // Damp dark graphite, a softened clear coat over a diffuse base.
     vec3 pigment=vec3(.042,.046,.050)*(1.-.86*seam);
     float a=.088+.078*seam;
     float a2=a*a;
     vec3 radiance=vec3(0.);
     for(int i=0;i<6;i++){
       vec4 src=lamps[i];
       vec3 to=src.xyz-pos;
       float r=dot(to,to)+.1;
       if(r>=1250.)continue;
       vec3 l=to*inversesqrt(r);
       float nl=max(dot(n,l),0.);
       if(nl<=0.)continue;
       vec3 h=normalize(l+v);
       float nh=max(dot(n,h),0.);
       float f=.04+.96*pow(1.-clamp(dot(h,v),0.,1.),5.);
       float den=1.-nh*nh*(1.-a2);
       float D=a2/(3.14159265*den*den);
       float gv=nl*sqrt(nv*nv*(1.-a2)+a2);
       float gl=nv*sqrt(nl*nl*(1.-a2)+a2);
       float spec=.5*f*D/max(gv+gl,.0001);
       float beam=(.35+.65*smoothstep(-.05,.8,l.y))*60./(r+5.);
       vec3 E=lampSurfaceColor(src.w);
       E*=nl*beam*(1.-smoothstep(230.,1250.,r))*lampShadow(i,pos,n);
       radiance+=E*(pigment*(1.-f)+spec*(1.-.8*seam));
     }
     gl_FragColor=vec4(radiance,1.);
   }