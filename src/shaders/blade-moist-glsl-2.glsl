.;
  vec4 loads=texture2D(bladeWater,uv);
  vec2 wet=mix(loads.rg,loads.ba,pair);
  return .25+.95*mix(wet.x,wet.y,step(.5,side));
}
