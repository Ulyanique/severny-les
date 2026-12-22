
  varying vec3 cloud;
  // No painted skyline. The sky is the same column of air as a
  // distant tree, evaluated just beyond the fog cutoff.
  void main(){
   vec3 d=normalize(cloud);
   gl_FragColor=vec4(winterFog(vec3(0.),cameraPosition+d*(fogLimit>100.?