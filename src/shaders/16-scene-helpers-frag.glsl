
    varying vec3 centreRay,localPoint;
    uniform vec3 radiance;
    void main(){
      float dist=length(centreRay);
      if(dist<=29.){
        gl_FragColor=vec4(radiance*transmittance(length(centreRay+localPoint)),1.);
        return;
      }
      float pathLength=lampDistance(dist);
      if(pathLength>=fogLimit)discard;
      vec3 dir=centreRay/dist;
      vec3 lateral=normalize(vec3(-dir.z,0.,dir.x)),vertical=cross(lateral,dir);
      vec2 q=vec2(dot(localPoint,lateral),dot(localPoint,vertical))*
             (dist/(dist+dot(localPoint,dir)));
      // Project the original .21 m ellipsoid onto its local tangent plane.
      // Clip at the underside of the steel case, 5 mm below its centre.
      const vec3 radii=vec3(.3465,.1113,.1554);
      vec3 across=lateral*radii,above=vertical*radii;
      float invW2=1./dot(across,across),tilt=dot(across,above)*invW2;
      float height=length(above-across*tilt);
      float cap=sign(dir.y)*length((above-across*tilt).xz);
      vec2 px=max(vec2(.0001),fwidth(q)*smoothstep(29.,47.,dist));
      float coverage=0.;
      // Four columns, each integrated vertically over the whole pixel.
      for(int i=0;i<4;i++){
        float x=q.x+((float(i)+.5)*.25-.5)*px.x;
        float reach=sqrt(max(0.,1.-x*x*invW2));
        float low=tilt*x-height*reach;
        float high=tilt*x+cap*reach-.005*vertical.y;
        coverage+=clamp((min(q.y+.5*px.y,high)-max(q.y-.5*px.y,low))/px.y,0.,1.);
      }
      float visible=.25*coverage*(1.-smoothstep(.63*fogLimit,fogLimit,pathLength));
      if(visible<.00001)discard;
      float air=exp(-pathLength*(.014+.005*skyGlow+.000053*pathLength));
      gl_FragColor=vec4(radiance*air,visible);
    }