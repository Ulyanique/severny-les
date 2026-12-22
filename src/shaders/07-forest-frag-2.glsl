
          vec3 albedo=base*base;
          vec3 col=albedo * vShade * winterLight(vSurface,n);
          // Pass the last rows of treetops into the same mist as the sky.
          vec3 ray=vSurface-cameraPosition;
          float d=length(ray);
          float dissolve=clearing*smoothstep(19.,76.,d)*smoothstep(.0,.21,ray.y/max(d,.01));
          gl_FragColor=vec4(winterFog(col*(1.-dissolve),vSurface),1.);
          #include <colorspace_fragment>
        }
      