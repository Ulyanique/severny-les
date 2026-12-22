
    float visibleThroughGlass(vec2 pos){
          vec4 shade=sceneRead(inside,pos);
          if(abs(sweepExposure.x)>.000001){
            const float C=