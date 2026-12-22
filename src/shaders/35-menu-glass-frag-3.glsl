         color=mix(color,beadColor,coverage*(1.-interior)*amount);
       }
     }
   }
   gl_FragColor=vec4(color,1.);
 }