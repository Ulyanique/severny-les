
   vec3 p=surfaceP;
   vec3 w=abs(normalize(surfaceN)); w*=w;w*=w;w/=max(.001,w.x+w.y+w.z);
   vec2 microFinish,patina;
   vec3 fine=surfaceDetail(hideMap,p/finish.x,w,microFinish);
   vec3 aging=surfaceDetail(wearMap,p/.756+vec3(.143,.079,.32),w,patina);
   float hand=0.,damp=0.;
   vec3 compression=vec3(0.);
   #ifdef MOVING_TRIM
     float rimBand=smoothstep(.115,.155,length(p.xy));
     hand=touch.x*rimBand*exp(-pow(abs((abs(p.y)-.046)/.087),2.));
   #else
     // The pull, elbow rest and sill have contact polish. The upper
     // crash pad has a few shallow, oblique thumb-size impressions.
     hand=touch.x*(rub(p-vec3(-.386,.734,-.344),vec3(.055,.122,.114))+
          .68*rub(p-vec3(-.444,.906,-.183),vec3(.036,.054,.143))+
          .87*rub(p-vec3(-.412,.656,-.109),vec3(.058,.046,.179))+
          .72*rub(p-vec3(.324,.79,-.67),vec3(.14,.08,.063)));
     damp=touch.y*patina.y*(1.-smoothstep(.76,.889,p.y));
     compression=touch.z*(
       pinch(p-vec3(.399,.917,-.724),vec3(.016,.03,.014),.00073)+
       pinch(p-vec3(.423,.912,-.719),vec3(.008,.025,.013),.00031)+
       pinch(p-vec3(.696,.93,-.824),vec3(.043,.048,.024),.00086)+
       pinch(p-vec3(.561,.921,-.728),vec3(.026,.034,.011),.00032)+
       pinch(p-vec3(-.446,.916,-.377),vec3(.019,.013,.022),.00077)+
       pinch(p-vec3(-.444,.923,-.532),vec3(.017,.018,.009),.00052));
   #endif
   float polished=clamp(hand*(.88+.84*patina.x),0.,1.);
   vec3 g=finish.y*fine*(1.-.52*polished)+finish.z*aging+compression;
   roughnessFactor=clamp(roughnessFactor+
         finish.w*(1.34*(patina.x-.5)+.78*(microFinish.x-.5))-
         .105*polished-.24*damp,.235,.96);
   // Surface gradient in view space. The diffuse normal stays intact.
   vec3 dr=dFdx(-vViewPosition),ds=dFdy(-vViewPosition);
   vec3 ar=cross(ds,normal),as=cross(normal,dr);
   float area=dot(dr,ar);
   vec3 grad=(dot(dFdx(surfaceP),g)*ar+dot(dFdy(surfaceP),g)*as)*sign(area)/max(abs(area),1.e-10);
   specNormal=normalize(normal-grad);
   // Suppress the uniform sheen of a perfectly clean dielectric. The mask
   // describes the specular intensity of the grain and contact surfaces.
   float grainMask=clamp(1.0+.45*(.5-microFinish.x)+.9*(.5-patina.x),.55,1.45);
   specStrength=clamp(specBase*grainMask+.102*polished+.31*damp,.066,1.);
 