varying vec4 vRoad;
varying vec3 world;
uniform float distanceS,wetness,finish,low;
uniform vec3 car,right,cameraLocal;
uniform vec4 lights;
uniform vec2 signalGate;
uniform vec2 others[6];
uniform sampler2D noise;

float sq(float x){return x*x;}
float stripe(float x,float width,float antialias){
  return 1.-smoothstep(width-antialias,width+antialias,abs(x));
}
float drop(vec2 uv){
  return texture2D(noise,uv).x-.5;
}
void main(){
  float u=vRoad.x,s=vRoad.y,w=vRoad.z,t=vRoad.w;
  vec3 d=world-cameraPosition;
  float dist=length(d);
  d/=dist;
  float edge=w-abs(u);
  float smoothing=min(.31,max(.006,fwidth(u)*.72));
  float damp=wetness*(1.-.64*t);
  vec2 uv=vec2(u,s);
  float oil=drop(uv*.004)+.39*drop(uv*.013);
  float rough=drop(uv*vec2(.079,.015))+.53*drop(uv*.29);
  float wear=drop(uv*vec2(.2,.007));
  float streak=drop(uv*vec2(.051,.002));
  float dazzle=clamp(.76+oil*.46+rough*.43+wear*.25,.1,1.3);
  float scatter=(rough*.224+wear*.162+oil*.163)*damp;
  float puddle=smoothstep(-.24,.18,oil+rough*.22);
  vec3 ray=vec3(d.x+scatter*.13,abs(d.y)*.57+scatter*.31,d.z);
  vec3 reflection=panorama(ray);
  float horizon=1.-smoothstep(.03,.8,abs(d.y));
  vec3 ink=mix(vec3(.092,.077,.175),vec3(.174,.157,.274),damp);
  vec3 color=mix(ink,(vec3(.07,.054,.147)+reflection*.493)*dazzle,(.29+.64*horizon)*damp);
  color+=vec3(.019,.024,.044)*(rough+.68*wear+.7*streak);
  color*=.92+puddle*.22;
  color=mix(color,vec3(.132,.097,.187)*dazzle,.68*t);

  // Reflect the light at the height of the actual lamp head. A spread along
  // the road axis captures the long, rough highlights made by standing water.
  float factor=mix(7.74,5.9,t)/max(.7,cameraLocal.y);
  vec2 lit=uv+(uv-cameraLocal.xz)*factor;
  float lateral=abs(abs(lit.x)-mix(w-2.1,4.4,t)+scatter*4.9);
  float pitch=mix(32.,12.,t);
  float lengthwise=abs(mod(lit.y+pitch*.5+scatter*13.,pitch)-pitch*.5);
  float pool=1./(1.+.42*sq(lateral)+.024*sq(lengthwise));
  float light=1./(1.+6.*sq(lateral)+.3*sq(lengthwise));
  vec3 lamp=mix(vec3(1.,.526,.25),vec3(1.,.371,.14),t);
  color+=lamp*(.37*pool+.92*light)*dazzle*(.27+.87*damp);
  color+=lamp*.089*sq(.5+.5*cos(s*6.283/pitch))*smoothstep(2.,w,abs(u));
  color+=vec3(.46,.497,.85)*pow(max(0.,1.-abs(edge-.27)/.89),4.)*dazzle*.52;
  color*=.65+.35*smoothstep(.03,.87,edge);
  float lane=stripe(abs(u)-2.44,.078,smoothing)*(1.-smoothstep(4.08,4.24,mod(s,11.)));
  float shoulder=stripe(edge-.86,.079,smoothing);
  float edgePaint=stripe(edge-.43,.061,smoothing);
  float catseye=stripe(edge-.63,.067,smoothing)*stripe(mod(s+2.,4.)-2.,.104,.043);
  float checkers=step(0.,s-finish)*step(s,finish+2.7)*step(.5,mod(floor(s*1.5)+floor(u*1.5),2.));
  color=mix(color,vec3(.909,.861,.989)*(.776+.23*rough)+reflection*.073,clamp(lane+shoulder+checkers,0.,1.));
  color=mix(color,vec3(1.,.564,.19),max(edgePaint,catseye));
  vec2 toGate=vec2(u,s)-signalGate;
  float signalGlow=max(0.,1.-abs(toGate.x)/3.45);
  color+=vec3(1.,.548,.084)*(.34+.66*dazzle)*signalGlow*(.31*exp(-abs(toGate.y)*.32)+stripe(toGate.y,.19,.08));
  for(int i=0;i<6;i++){
    vec2 off=uv-others[i];
    color*=1.-.83*(1.-smoothstep(.7,1.5,abs(off.x)))*(1.-smoothstep(1.64,2.96,abs(off.y)));
    color+=vec3(.66,.016,.014)*max(0.,1.-abs(abs(off.x)-.61+scatter*.6)/.51)*max(0.,1.-abs(off.y+3.)/3.)*dazzle;
  }
  vec3 delta=world-car;
  vec2 carPos=vec2(dot(delta,right),dot(delta,cross(right,vec3(0.,1.,0.))));
  float rear=carPos.y-lights.w;
  vec2 box=abs(carPos)-vec2(.98,lights.w);
  float shadow=length(max(vec2(0.),box));
  color*=.087+.913*smoothstep(.02,.51,shadow);
  color+=vec3(.47,.4,.48)*(1.-smoothstep(-3.65,-1.7,carPos.y))*max(0.,1.+carPos.y/24.)*
      max(0.,1.-abs(abs(carPos.x)-1.1)/max(.1,.3-carPos.y*.21))*(.46+.42*rough);
  float away=abs(abs(carPos.x+scatter*.47)-(.57+max(0.,rear)*.063));
  float tail=1./(1.+21.*sq(away)+.68*sq(rear-.71+scatter*.84));
  float power=max(0.,1.-abs(rear-.51)/4.5);
  color+=smoothstep(-.17,.25,rear)*tail*power*(1.24+.81*lights.x)*dazzle*vec3(1.,.051,.015);
  color+=vec3(.68,.65,.99)*lights.y*exp(-sq(away)*3.-abs(rear)*.73);
  gl_FragColor=vec4(mix(color,haze,smoothstep(44.,345.,dist)*.935),1.);
}
