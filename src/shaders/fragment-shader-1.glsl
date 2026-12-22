
#ifdef WAVE_HORIZON
    varying vec3 rimPoint;
#endif
    uniform sampler2D snowGrain;
    varying vec3 vSnowPosition, vSnowNormal;
    varying vec4 vRoadData;
    varying vec2 vWear;
    varying float vGlade;
    varying float beamTransmission;
    