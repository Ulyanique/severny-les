
    uniform sampler2D tex,inside;
uniform vec4 readRows;
vec2 readUV(vec2 p){return vec2(p.x,p.y*readRows.x+readRows.y);}
vec4 sceneRead(sampler2D t,vec2 p){return texture2D(t,readUV(p));}

    uniform vec4 glows[6],diffuser[6];
    uniform float peek;
    uniform mat4 localBeam;
    uniform vec3 eyePos;
    