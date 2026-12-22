
      #include <common>
      #include <morphtarget_pars_vertex>
      uniform mat4 past;
      varying vec4 priorClip;
      void main(){
        #include <begin_vertex>
        #include <morphtarget_vertex>
        vec4 world=modelMatrix*vec4(transformed,1.);
        gl_Position=projectionMatrix*viewMatrix*world;
        priorClip=projectionMatrix*viewMatrix*past*world;
      }