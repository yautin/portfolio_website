varying vec3 tone, data, world, dir;
uniform vec3 haze,sunset;
uniform sampler2D signs;
uniform float clock,shade;
float rand(vec2 p){
  vec3 h=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  h+=dot(h,h.yzx+19.19);
  return fract((h.x+h.y)*h.z);
}
void main(){
  vec3 v=cameraPosition-world;
  float dist=length(v);
  vec3 n=normalize(dir);
  float top=abs(n.y);
  float pitch=abs(dot(n,normalize(vec3(-.61,.69,-.18))));
  vec3 c=tone;
  float fog=smoothstep(25.,324.,dist)*.955;
  if(data.z<.5){
    float rim=pow(1.-abs(dot(n,v/dist)),3.);
    c*=(.62+.29*pitch+.18*top);
    c+=vec3(.165,.124,.194)*(top*.5+rim*.23);
    c*=sunset;
  }else if(data.z<1.5){
    // Emissive strips.
    fog*=.74;
  }else if(data.z<2.5){
    // Staggered floors, unlit mullions and clusters of offices.
    vec2 grid=data.xy/vec2(1.51,2.27);
    vec2 pos=fract(grid);
    vec2 cell=floor(grid);
    float bulb=rand(cell+floor(tone.rb*220.));
    float unit=rand(floor(cell/vec2(4.,2.))+floor(tone.gb*180.));
    float lit=smoothstep(.671,.826,bulb*.67+unit*.51);
    float glass=step(.111,pos.x)*step(.24,pos.y)*step(pos.y,.841);
    float band=step(.035,fract(grid.x*.163));
    c*=.54+.42*pitch+pos.y*.097;
    c+=vec3(.055,.031,.062)*step(.94,pos.x);
    c+=vec3(.081,.048,.12)*pow(abs(dot(normalize(v),n)),2.7);
    c*=.81+.16*smoothstep(-8.,19.,world.y);
    c+=vec3(.032,.037,.092)*glass+.075*(1.-band);
    vec3 light=mix(vec3(.34,.541,1.),vec3(1.,.605,.291),step(.386,unit));
    c+=glass*band*lit*light*(.43+bulb*.43);
    c*=sunset;
    fog=smoothstep(37.,389.,dist)*.846;
  }else if(data.z<3.5){
    float band=smoothstep(.11,.115,fract(data.x*.75));
    float joint=step(.05,fract(data.y*.96));
    c*=.84+.15*joint*band;
    c+=vec3(.49,.198,.075)*exp(-.71*abs(world.y-cameraPosition.y-3.));
    c*=.74+.37*pitch;
    fog*=.61;
  }else if(data.z<4.5){
    float t=fract(data.x/2.05)-abs(data.y-.419)*.5;
    c=mix(vec3(.04,.038,.075),c,step(.09,t)*step(t,.31));
  }else if(data.z<5.5){
    c=mix(tone,vec3(1.,.91,.47),step(.43,fract(data.x*.84-data.y*.84)));
  }else if(data.z<6.5){
    float t=fract(data.x/2.05)+abs(data.y-.419)*.5;
    c=mix(vec3(.04,.038,.075),c,step(.57,t)*step(t,.79));
  }else if(data.z<7.5){
    c=tone*(.72+.25*top+.17*pitch);
  }else{
    vec2 cell=vec2(mod(data.z-8.,4.),3.-floor((data.z-8.+.01)/4.));
    vec2 uv=clamp(data.xy/vec2(6.,3.),vec2(.003),vec2(.997));
    c=texture2D(signs,(cell+uv)*.25).rgb;
    fog*=.84;
  }
  gl_FragColor=vec4(mix(c,haze,fog),1.);
}
