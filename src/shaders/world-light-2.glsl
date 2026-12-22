
 return light;
}
vec3 winterIncident(vec3 p,vec3 n,float beamThrough,float air) {
 float beam;
 return winterLightingParts(p,n,beamThrough,air,beam);
}
vec3 winterLight(vec3 p,vec3 n){return winterIncident(p,n,1.,0.);}
// Optical depth shared by the road, bulb and the scattered light.
// The short final fade lies inside the geometry streaming range.
uniform float fogLimit,airTime;
uniform int fogSamples;
uniform bool unshadowedMist;
uniform vec4 cachedRay[6];
