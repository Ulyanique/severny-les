
 // Converge to a single, almost black air colour on the trees, snow
 // and sky dome. The low mist dies away above the horizon. Keep the
 // lamp integral intact, including partial occlusion on nearby boughs.
 float through=transmittance(len);
 float low=1.-smoothstep(-.035,.225,r.y);
 vec3 air=vec3(.00020,.00029,.00044)+clearing*low*vec3(.00155,.00185,.00215);
 return c*through+haze+air*(1.-through);
}