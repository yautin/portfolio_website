import * as T from 'three'
import {firmamentGLSL} from './firmament'
import {sunbeam,sunProjection} from './light'
import {ripples} from './ripples'
import type {LookingGlass} from './reflection'

// Densest where a driver can reach the harbour. The outer rings continue to
// the horizon without a seam. Movements are functions of world metres.
const n=160
function axis(origin:number){
 return Float32Array.from({length:n+1},(_,i)=>{
  const a=Math.fround(i*2/n-1)
  return origin+a*172+198*a**3+648*a**19
 })
}
export const shelfX=axis(0),shelfZ=axis(168)

function shelf(){
 const g=new T.PlaneGeometry(2,2,n,n)
 const pos=g.getAttribute('position')
 for(let j=0,i=0;j<=n;j++)for(let k=0;k<=n;k++){
  pos.setXYZ(i++,shelfX[k],0,shelfZ[j])
 }
 g.deleteAttribute('uv')
 g.deleteAttribute('normal')
 return g
}

// The water and hull wakes need identical triangles and identical displacement
// at every corner, including the coarse grid away from the racing line.
export const waterVertex=`
 vec3 tideAt(vec2 p,out vec2 swell){
  vec3 k=vec3(.31*p.x+.19*p.y,.361*p.y-.153*p.x,.103*p.x-.57*p.y);
  k+=clock*vec3(.86,-1.57,1.49);
  vec3 v=vec3(.119,.087,.047);
  vec3 slope=v*cos(k);
  swell=vec2(dot(slope,vec3(.31,-.153,.103)),dot(slope,vec3(.19,.361,-.57)));
  return vec3(p.x,dot(v,sin(k)),p.y);
 }
`

export function harbourWater(paint:T.Texture,glass:LookingGlass){
 const mat=new T.ShaderMaterial({
  uniforms:{clock:{value:0},key:{value:sunbeam},daylight:{value:null as T.DataTexture|null},
   coast:{value:null as T.DataTexture|null},region:{value:new T.Vector4()},
   sky:{value:paint},ripples:{value:ripples()},mirror:glass.mirror,strength:glass.strength},
  vertexShader:`
   uniform float clock;
   varying vec3 w;
   varying vec4 screen;
   varying vec2 swell;
   ${waterVertex}
   void main(){
    w=tideAt(position.xz,swell);
    screen=projectionMatrix*viewMatrix*vec4(w,1.);
    gl_Position=screen;
   }`,
  fragmentShader:`
   varying vec3 w;
   varying vec4 screen;
   varying vec2 swell;
   uniform sampler2D sky,ripples,coast,mirror;
   uniform float strength,clock;
   uniform vec3 key;
   uniform vec4 region;
   ${sunProjection}
   ${firmamentGLSL}

   void main(){
    vec2 p=w.xz;
    float d=length(cameraPosition-w);
    vec3 eye=(cameraPosition-w)/d;
    float t=clock;
    float detail=1.-smoothstep(36.,174.,d);
    float middle=1.-smoothstep(121.,366.,d);
    vec4 a=texture2D(ripples,p*.0207+t*vec2(-.013,.010));
    vec2 bUV=mat2(.8,.6,-.6,.8)*p*.0426+t*vec2(.009,.022);
    vec4 b=texture2D(ripples,bUV+.021*a.gr);
    vec4 c=texture2D(ripples,p*vec2(.092,.132)+t*vec2(.031,-.043)+.023*b.rg);
    vec2 fine=(a.rg-.5)*.27+(b.gr-.5)*vec2(.25,-.19)+(c.rg-.5)*.156*detail;
    vec2 tilt=mix(swell,swell+fine,middle);
    vec3 normal=normalize(vec3(-tilt.x,1.,-tilt.y));
    float slant=clamp(dot(eye,normal),0.,1.);
    float fres=pow(1.-slant,4.);
    vec2 flow=p+.47*(b.gb-.5)+.53*(c.rg-.5)+swell*3.3;
    float beach=texture2D(coast,(flow-region.xy)/region.zw).r*15.9375;
    float shoal=(1.-smoothstep(.3,15.,beach+.82*w.y))*middle;
    float deep=smoothstep(49.,243.,d+12.*(a.b+b.b-1.));
    float reach=visibilityAt(w,vec3(0.,1.,0.));
    // The calcium shelf gives the lagoon its milky mint edge. Through the
    // sloping surface you can see refracted light moving over the sand.
    float slopes=dot(tilt,vec2(-.81,.58));
    float face=.67*a.b+.33*b.b-.5;
    vec3 water=mix(vec3(.001,.393,.479),vec3(.002,.139,.419),deep);
    water=mix(water,vec3(.029,.722,.617),.909*shoal);
    water+=vec3(.012,.218,.217)*(face+.83*slopes)*middle;
    float refractLight=texture2D(ripples,p*.043+tilt*.293+vec2(.007,.011)*t).a;
    float rays=smoothstep(.30,.91,.57*refractLight+.43*b.a);
    water+=vec3(.221,.336,.222)*rays*(.13+.87*shoal)*detail;
    water*=mix(vec3(.383,.485,.697),vec3(1.),reach);
    // Reflect the same sky, trawlers, masonry and cliffs that the driver
    // sees. Distortion shortens at a piling so that its foot stays attached.
    vec3 ray=reflect(-eye,normal);
    ray.y=abs(ray.y);
    vec3 skyLight=readSky(sky,ray,key,t);
    vec2 uv=screen.xy/screen.w*.5+.5;
    vec2 offset=mat2(viewMatrix)*vec2(tilt.x,0.)+viewMatrix[2].xy*tilt.y;
    offset.y+=dot(tilt,eye.xz)*.96;
    offset*=vec2(.206,.285)*(.19+.81*smoothstep(.1,3.7,beach))*middle;
    vec2 coord=uv+offset;
    vec2 margin=smoothstep(vec2(0.),vec2(.033),min(coord,1.-coord));
    vec4 land=texture2D(mirror,coord)*strength*margin.x*margin.y;
    water=mix(water,skyLight*vec3(.723,.943,1.),(.105+.63*fres+.18*slopes)*(1.-land.a));
    vec3 shade=water*vec3(.218,.617,.852)+vec3(.003,.029,.056);
    water=mix(water,shade,land.a*.69)+land.rgb*(.274+.396*fres);
    // Broad sun path, sharp leeward facets and pin lights. Derivative
    // filtering suppresses subpixel glints on distant water.
    float path=pow(max(0.,dot(key,ray)),14.);
    float facet=dot(normal,normalize(key+eye));
    float pin=dot(normalize(vec3(-tilt.x*3.7,1.,-tilt.y*3.7)),normalize(key+eye));
    float sun=pow(max(0.,facet),291.)+smoothstep(.982,.998,pin)*.72;
    float lobe=dot(tilt,normalize(eye.xz+vec2(.163,.041)));
    float shine=c.b+b.b*.54+a.b*.29+lobe;
    float aa=min(.26,fwidth(shine)*.61);
    float sparkle=smoothstep(1.54-aa,1.652+aa,shine)*(1.-aa*2.8);
    water+=reach*vec3(1.,.944,.804)*(sun*.528*middle+.087*path+sparkle*1.054*detail);
    // Advancing lace along every real waterline.
    float dist=beach+.23*(a.g+b.g-1.)+.31*(c.b-.5);
    float tide=sin(2.21*t-.79*dist+3.6*a.b+1.28*b.b);
    float leading=.69+.44*tide+.36*(a.b+b.b-1.);
    float seam=1.-smoothstep(-.16,.26,dist-leading);
    float wash=1.-smoothstep(.12,.47,abs(dist-leading-1.27+c.a*.7));
    float bubbles=smoothstep(.35,.83,.48*b.a+.25*c.a+.42*c.b);
    float foam=clamp(seam*.86+wash*(.089+.71*bubbles)+.64*bubbles*shoal,0.,1.);
    vec2 basin=flow-vec2(158.,92.);
    float channel=(1.-smoothstep(27.,36.,abs(basin.x)))*(1.-smoothstep(28.,33.,abs(basin.y)));
    float surge=smoothstep(5.,27.,abs(basin.y)+a.b*3.)*channel;
    float crest=.5+.5*cos(1.71*abs(basin.y)+4.1*t+6.23*a.b+1.93*c.r);
    water=mix(water,vec3(.059,.768,.811),.63*surge);
    foam+=smoothstep(.783,1.55,crest+.39*b.b+.56*a.a+.4*c.a)*surge;
    water=mix(water,vec3(.743,.992,.961)*mix(vec3(.53,.73,.91),vec3(1.),reach),min(1.,foam)*middle);
    gl_FragColor=vec4(mix(water,vec3(.59,.855,.99),smoothstep(166.,576.,d)),1.);
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(shelf(),mat)
 mesh.renderOrder=3
 return mesh
}

