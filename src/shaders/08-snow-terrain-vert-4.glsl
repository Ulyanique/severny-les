,abs(x)-extra));
     layers=1.94*feed*exp(-delta*delta)/(1.+.82*phase);
     gl_Position=vec4((pos.x-windCentre)/27.2,(pos.y-windOrigin)*.025-1.,0.,1.);
   }