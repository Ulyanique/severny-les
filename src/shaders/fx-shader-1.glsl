
uniform sampler2D tex,inside,depth;
uniform vec2 sensorCrop;
uniform float noiseOrigin;
uniform vec4 readRows;
vec2 readUV(vec2 p){return vec2(p.x,p.y*readRows.x+readRows.y);}
vec4 sceneRead(sampler2D t,vec2 p){return texture2D(t,readUV(p));}

uniform float tick,view,peek,actionLens,directFinish,rallyFlash,eyelids;
uniform vec2 spray,sideWet;
uniform sampler2D slushMap;
uniform vec3 slushTint;
uniform float slushOn;
uniform vec4 glows[6];
uniform mat4 previous,localBeam;
uniform vec3 eyePos;
varying vec2 v;
