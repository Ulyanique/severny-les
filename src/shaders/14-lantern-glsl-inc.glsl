
uniform vec4 lanternArc;
vec3 lanternProject(vec3 p){
 float d=-p.z-lanternArc.x;
 if(d<=0.||lanternArc.w<=0.)return p;
 float along=min(d,lanternArc.z);
 float a=along*lanternArc.w;
 float sn=sin(a),cs=cos(a);
 float h=p.y-lanternArc.y;
 float over=d-along;
 // Centreline arc followed by a tangent. Bound the depth of the moving
 // canopy so the top of a tall tree cannot cross through the curve axis.
 float localHeight=min(h,10.)+max(0.,h-10.)*.18;
 float lift=2.*sin(.5*a)*sin(.5*a)/lanternArc.w;
 p.y+=lift+over*sn+localHeight*(cs-1.);
 p.z+=d-sn/lanternArc.w-over*cs+localHeight*sn;
 return p;
}
