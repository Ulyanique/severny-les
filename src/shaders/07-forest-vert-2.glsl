
        void main(){
          mat4 tree = modelMatrix * instanceMatrix;
          vec4 p = tree * vec4(position,1.);
          vSurface=p.xyz;
          vTreeNormal=normalize(mat3(tree)*normal);
          vTreeUv=uv;
          vShade=shade*instanceColor.r;
          gl_Position=projectionMatrix*viewMatrix*p;
#ifdef LANTERN_CURVE
          