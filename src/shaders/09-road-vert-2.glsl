
    attribute float roadData;
#ifdef WAVE_HORIZON
    varying vec3 rimPoint;
#endif
    uniform bool rearWindOff;
    uniform highp sampler2D roadProfile;
    void main() {
      vec4 p=vec4(position,1.);
      vSnowNormal=normal;
      int row=