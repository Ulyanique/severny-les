
uniform sampler2D driverFlow;
uniform float driverExposure;
vec4 driverPixel(vec2 uv) {
  vec4 mid=sceneRead(inside,uv);
  if(driverExposure<.01)return mid;
  vec4 mainFlow=textureLod(driverFlow,uv,0.);
  vec4 field=textureLod(driverFlow,uv,1.42);
  if(mainFlow.a+field.a<.004)return mid;
  vec4 f=mix(field,mainFlow,smoothstep(.04,.40,mainFlow.a));
  vec2 du=f.xy*driverExposure/max(f.a,.001);
  float span=length(du*vec2(1920.,1080.));
  if(span<.7)return mid;
  du*=min(1.,32./span);
  // A motion silhouette can extend a few pixels past the glove. For a
  // stationary centre only gather samples actually covered by that mesh.
  float moving=smoothstep(.0,.56,mainFlow.a);
  vec4 sum=mid; float total=1.;
  for(int j=-5;j<=5;j++){
    if(j==0)continue;
    float t=float(j)/11.;
    vec2 sampleUV=uv+du*t;
    vec4 reach=textureLod(driverFlow,sampleUV,0.);
    float insideMoving=smoothstep(.07,.82,reach.a);
    float valid=mix(insideMoving,1.,moving);
    float w=1.-1.48*t*t;
    // At a solid pixel an empty tap beyond the windshield sill has no
    // cabin colour to contribute. Keep the opaque backing there. Motion
    // over the glass can still extend the glove silhouette outwards.
    vec4 tap=sceneRead(inside,sampleUV);
    tap+=mid*((1.-tap.a)*smoothstep(.97,.999,mid.a));
    sum+=mix(mid,tap,valid)*w;
    total+=w;
  }
  return mix(mid,sum/total,smoothstep(.7,2.4,span));
}
