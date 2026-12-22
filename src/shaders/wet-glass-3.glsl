-outward;
 float age=cycle>=back?cycle-back:(cycle>=outward?cycle-outward:ageBase+outward);
 // Controlled by time since contact at this particular point on the glass.
 float load=rubberWet(side,radius,cycle>=back?back:outward,cycle,rubber.xy);
 float fresh=mask*exp(-age*2.87);
 float older=mask*exp(-age*.39);
 float noise=valueNoise(vec2(a*3.5+side*13.,radius*156.));
 float r=radius+.00036*(noise-.5);
 float lines=.25+.75*valueNoise(vec2(r*625.,side*7.9));
 float groove=exp(-abs(r-(.285+side*.061))*970.)+.65*exp(-abs(r-(.382+side*.024))*1450.)
          +.55*exp(-abs(r-(.421-side*.104))*1030.);
 float edge=exp(-abs(radius-rubber.y)*369.)*along;
 float band=fresh*(.65*lines+noise*.65)+(.06*mask+older*.35)*(groove+.17*lines)+.12*edge;
 float sheen=mask*groove*(.035+.386*older)+.205*edge*(.21+older);
 float blade=sweep*pow(max(0.,sin(3.14159265*clamp(cycle/