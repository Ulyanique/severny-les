,1.);
  vec4 tangent=sweepProjection*vec4(-rel.y,rel.x,0.,0.);
  vec4 radial=sweepProjection*vec4(rel,0.,0.);
  // Use the original ray as the centre sample to avoid subpixel phase drift.
  // The actual sample coordinates are perspective-divided after rotation.
  vec4 sum=vec4(0.);
  for(int j=-5;j<=5;j++){
    float a=angle*(float(j)/11.);
    vec4 delta=sin(a)*tangent+(cos(a)-1.)*radial;
    vec2 sampleUV=uv+(.5*delta.xy-(uv-.5)*delta.w)/max(.001,mid.w+delta.w);
    vec2 q=(sampleUV-rect.xy)/rect.zw;
    // The target has a clear transparent margin. The out-of-bounds test
    // also covers a blade cropped by the side of the current view.
    if(all(greaterThanEqual(q,vec2(0.)))&&all(lessThanEqual(q,vec2(1.))))
      sum+=texture2D(layer,q);
  }
  return sum*(1./11.);
}
vec4 exposeWipers(vec4 cabinPixel,vec2 uv,vec2 glass){
  if(abs(sweepExposure.x)<.000001||peek>.5||cabinPixel.a>=.999)return cabinPixel;
  vec4 l=integrateWiper(sweepLeft,sweepBoxL,vec2(