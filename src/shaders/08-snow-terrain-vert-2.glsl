
     float s=src+transport.y*wind+.42*(cos(wave*.74)-cos(eddy*.74));
     float extra=0.;
     if(widening!=0.){
       float delta=s-wideCentre;
       float w=clamp((halfSpan-abs(delta)-(delta<0.?26.:8.))/48.,0.,1.);
       extra=widening*w*w*w*(10.+w*(6.*w-15.));
       x*=1.+extra/4.86;
     }
     if(s<windOrigin-1.8||s>windOrigin+81.8||abs(x)>