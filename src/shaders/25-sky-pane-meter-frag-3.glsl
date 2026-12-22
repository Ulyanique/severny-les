+S*(eyePos.y-.943)-C*(eyePos.z+1.077))/min(-.05,C*dir.z-S*dir.y);
            vec3 wp=eyePos+dir*reach;
            vec2 glass=vec2(wp.x,C*(wp.y-.943)+S*(wp.z+1.077));
            shade=exposeWipers(shade,pos,glass);
          }
          return 1.-shade.a*(1.-peek);
    }
    // With subpixel lamps, bilinear filtering of both radiance and the mask
    // squares the coverage and makes a steady light flicker. Integrate the
    // actual surviving emitter area once per texel, using its HDR intensity.
    vec3 distantPower(vec4 lamp,vec3 intensity){
      vec2 size=vec2(textureSize(tex,0).x,readRows.w),r=lamp.zw*size;
      vec2 p=lamp.xy*size;
      ivec2 lo=max(ivec2(0),ivec2(floor(p-r))-ivec2(2));
      ivec2 hi=min(ivec2(size),ivec2(ceil(p+r))+ivec2(2));
      float area=0.;
      for(int y=lo.y;y<hi.y;y++)for(int x=lo.x;x<hi.x;x++){
        int iy=y-int(readRows.z);
        if(iy<0||iy>=textureSize(tex,0).y)continue;
        float coverage=1.-texelFetch(tex,ivec2(x,iy),0).a;
        if(coverage>0.)area+=coverage*visibleThroughGlass((vec2(x,y)+.5)/size);
      }
      return intensity*(area/max(.001,4.*r.x*r.y));
    }
    void main(){
      vec4 lamp=glows[int(gl_FragCoord.x)];
      vec3 power=vec3(0.);
      vec4 distant=diffuser[int(gl_FragCoord.x)];
      if(lamp.w>0.&&distant.a<1.){
        // Integrate over the projected diffuser's width and thickness.
        for(int j=-4;j<=4;j++)for(int k=-7;k<=7;k++){
          vec2 offset=vec2(float(k)/7.,float(j)/4.);
          vec2 pos=lamp.xy+offset*lamp.zw;
          if(any(lessThan(pos,vec2(0.)))||any(greaterThan(pos,vec2(1.))))continue;
          vec2 at=readUV(pos);if(at.y<0.||at.y>1.)continue;vec4 tap=texture2D(tex,at);
          float open=visibleThroughGlass(pos);
          power+=max(tap.rgb,vec3(0.))*(1.-tap.a)*open;
        }
      }
      power/=135.;
      if(lamp.w>0.&&distant.a>0.)power=mix(power,distantPower(lamp,distant.rgb),distant.a);
      gl_FragColor=vec4(power/2.25,1.);
    }