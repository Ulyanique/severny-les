;
 float a=atan(p.y,p.x)-start;
 float along=smoothstep(-.004,.003,radius*a)*(1.-smoothstep(-.003,.004,radius*(a-sweep)));
 float mask=radialMask*along;
 float outward=asin(pow(clamp(a/sweep,0.,1.),.6666667))*(