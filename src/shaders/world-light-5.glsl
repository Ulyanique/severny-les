*1.34:mix(vec3(.86,.917,1.),vec3(1.54,.67,.193),lamp.w);
 return tint*(.155*density*integral*(hi-lo)/(b*float(taps))*(unshadowedMist?cachedRay[i].w:transmittance(lampDistance(dist))));
}
