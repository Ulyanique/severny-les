
          vec4 p=vec4(position,1.);
          #ifdef USE_INSTANCING
            p=instanceMatrix*p;
          #endif
          gl_Position=projectionMatrix*modelViewMatrix*p;
        }