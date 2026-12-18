varying vec3 world, nrm, localPos;
varying float kind;
uniform vec3 car, paint;
uniform float distanceS, shade;
uniform vec4 lights;
void main(){
  vec3 view=normalize(cameraPosition-world);
  vec3 n=normalize(nrm);
  if(dot(view,n)<0.) n=-n;
  vec3 r=reflect(-view,n);
  float f=pow(1.-clamp(dot(n,view),0.,1.),3.);
  vec3 env=panorama(r);
  float h=world.y-car.y;
  float source=distanceS-localPos.z;
  float passing=pow(.5+.5*cos(source*.1963495+1.42),9.);
  float ribbon=smoothstep(.947,.983,abs(sin(r.y*3.8+1.57+source*.018)));
  float bands=pow(abs(sin(r.y*7.4+source*.39+r.x)),14.);
  vec3 sun=normalize(vec3(-.29,.245,-.86));
  float spec=pow(max(0.,dot(sun,r)),34.);
  float wash=max(0.,dot(n,sun));
  float ambient=smoothstep(.075,.62,h);
  float lid=smoothstep(.36,.83,n.y);
  vec3 soft=mix(vec3(.43,.42,.64),vec3(.98,.87,.86),.9*lid+.45*wash);
  soft=mix(soft,vec3(.51,.42,.62)+vec3(.51,.32,.18)*passing,shade);
  vec3 accents=mix(vec3(.68,.73,1.),vec3(1.,.61,.33),shade+.43*passing);
  vec3 shine=env*.6+accents*(.3*ribbon+.69*bands*passing+.23*lid)+vec3(1.,.63,.31)*spec;
  float ao=mix(.50,1.,ambient);
  float rim=max(0.,1.-abs(dot(n,view)));
  vec3 c;
  if(kind<.5){
    c=paint*(soft*.88+.11+passing*vec3(.145,.105,.065));
    c+=accents*pow(rim,4.)*.34;
    c+=vec3(.19,.133,.069)*smoothstep(.958,.998,abs(cos(r.y*3.+source*.068)));
    c+=vec3(.114,.151,.223)*pow(abs(sin(r.x*3.8-source*.038)),16.);
    c+=shine*(.25+f*.52)+spec*.32;
    c+=.104*vec3(1.,.071,.042)*smoothstep(.52,.89,abs(localPos.x))*smoothstep(1.7,2.1,localPos.z);
  }else if(kind<1.5){
    c=vec3(.043,.044,.087)+shine*(.2+f*.39);
  }else if(kind<2.5){
    c=vec3(.12,.12,.18)+shine*.47+lid*.13;
  }else if(kind<3.5){
    c=vec3(.2,.2,.26)+shine*.97+lid*.23+f*.25;
  }else if(kind<4.5){
    c=vec3(.037,.032,.056)+shine*.07+lid*.046+f*.044;
  }else if(kind<5.5){
    c=vec3(.029,.047,.122)+env*.37+shine*(.17+f*.31);
    c+=smoothstep(.46,.493,n.y)*vec3(.051,.023,.045);
  }else if(kind<6.5){
    c=vec3(1.,.115,.038)+vec3(.45,.241,.055)*lights.x+vec3(.0,.071,.025)*cos(localPos.y*100.);
  }else if(kind<7.5){
    c=vec3(.37,.009,.048)+shine*.065;
  }else if(kind<8.5){
    c=vec3(.85,.073,.037)*soft+shine*.1;
  }else if(kind<9.5){
    c=vec3(1.,.942,.83);
  }else if(kind<10.5){
    c=vec3(1.,.39,.071);
  }else {
    c=vec3(1.2,.857,.24)+shine*.12;
  }
  c*=ao;
  gl_FragColor=vec4(c,1.);
}
