
  uniform sampler2D capture;
  uniform vec2 sensorCrop;
  uniform float fringe,softEdge,tick;
  varying vec2 v;
  float noise(vec2 a){vec3 p=fract(a.xyx*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  vec3 splitSample(vec2 uv,vec2 offset){
    if(fringe<.001)return texture2D(capture,uv).rgb;
    return vec3(texture2D(capture,uv+offset).r,texture2D(capture,uv).g,texture2D(capture,uv-offset*.89).b);
  }
  void main(){
    vec2 d=v-.5;
    vec2 optical=d*sensorCrop*vec2(1.7777778,1.);
    float r=length(optical)/.5;
    float edge=smoothstep(.70,2.09,r);
    vec2 shift=d*(.00835*fringe*edge);
    vec3 rgb;
    if(edge<.003||max(fringe,softEdge)<.001){
      rgb=texture2D(capture,v).rgb;
    }else{
      rgb=splitSample(v,shift);
      if(softEdge*edge>.003){
        vec2 radial=normalize(optical);
        vec2 radius=vec2(1./1920.,1./1080.)*softEdge*edge*5.8/sensorCrop;
        vec2 major=radius*radial,minor=radius*.69*vec2(-radial.y,radial.x);
        rgb*=.22;
        for(int i=0;i<8;i++){
          float theta=float(i)*2.39996323;
          vec2 b=(cos(theta)*major+sin(theta)*minor)*sqrt((float(i)+.5)*.125);
          rgb+=splitSample(v+b,shift)*.0975;
        }
      }
    }
    gl_FragColor=vec4(rgb,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(noise(gl_FragCoord.xy+floor(tick*24.)*71.)-.5)*.028;
  }