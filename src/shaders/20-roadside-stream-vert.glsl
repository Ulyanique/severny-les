attribute vec3 albedo;
 varying vec3 P,C,N;void main(){P=position;N=normal;C=albedo;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}