
      varying vec4 priorClip;
      void main(){
        vec2 uv=gl_FragCoord.xy/vec2(640.,360.);
        vec2 offset=uv-(.5*priorClip.xy/max(.017,priorClip.w)+.5);
        gl_FragColor=vec4(clamp(offset,vec2(-.08),vec2(.08)),0.,1.);
      }