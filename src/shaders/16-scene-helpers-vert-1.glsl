-cameraPosition;
      float farMix=smoothstep(29.,47.,length(centreRay));
      localPoint=mat3(modelMatrix)*position*(1.+farMix*2.35);
      // Conservative raster bounds only. The coverage below determines the
      // physical size and aperture. Keep foreground occluders in the depth test.
      vec3 rel=centreRay+localPoint;
      vec3 viewPoint=mat3(viewMatrix)*rel;
      gl_Position=projectionMatrix*vec4(viewPoint,1.);
    }