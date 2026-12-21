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
    // Small ripples scatter the pin lights more than the broad painted
    // reflections. Ease them out before they can break a sail into dots.
    vec2 fine=(a.rg-.5)*.244+(b.gr-.5)*vec2(.213,-.162);
    vec2 tilt=swell+fine*middle+(c.rg-.5)*.099*detail;
    vec3 normal=normalize(vec3(-tilt.x,1.,-tilt.y));
    float slant=clamp(dot(eye,normal),0.,1.);
    float fres=pow(1.-slant,4.);
    vec2 flow=p+.52*(b.gb-.5)+.29*(c.rg-.5)+swell*3.3;
    float beach=texture2D(coast,(flow-region.xy)/region.zw).r*15.9375;
    float shoal=(1.-smoothstep(.6,15.,beach+.82*w.y))*middle;
    float deep=smoothstep(37.,218.,d+16.*(a.b+b.b-1.));
    float reach=visibilityAt(w,vec3(0.,1.,0.));
    // The calcium shelf gives the lagoon its milky mint edge. Through the
    // sloping surface you can see refracted light moving over the sand.
    float slopes=dot(tilt,vec2(-.81,.58));
    float face=.67*a.b+.33*b.b-.5;
    vec3 water=mix(vec3(.002,.358,.471),vec3(.002,.138,.411),deep);
    water=mix(water,vec3(.018,.721,.571),.938*shoal);
    water+=vec3(.008,.171,.183)*(face+.76*slopes)*middle;
    float refractLight=texture2D(ripples,p*.043+tilt*.168+vec2(.007,.011)*t).a;
    float rays=smoothstep(.34,.93,.58*refractLight+.42*b.a);
    water+=vec3(.188,.317,.208)*rays*(.083+.86*shoal)*detail;
    water*=mix(vec3(.303,.453,.689),vec3(1.),reach);
    // Reflect the same sky, trawlers, masonry and cliffs that the driver
    // sees. Distortion shortens at a piling so that its foot stays attached.
    vec3 ray=reflect(-eye,normal);
    ray.y=abs(ray.y);
    vec3 skyLight=readSky(sky,ray,key,t);
    vec2 uv=screen.xy/screen.w*.5+.5;
    vec2 offset=mat2(viewMatrix)*vec2(tilt.x,0.)+viewMatrix[2].xy*tilt.y;
    offset.y+=dot(tilt,eye.xz)*.96;
    offset*=vec2(.18,.272)*(.18+.82*smoothstep(.1,4.3,beach))*middle;
    vec2 coord=uv+offset;
    vec2 margin=smoothstep(vec2(0.),vec2(.033),min(coord,1.-coord));
    vec4 land=texture2D(mirror,coord)*strength*margin.x*margin.y;
    water=mix(water,skyLight*vec3(.697,.95,1.),(.103+.664*fres+.14*slopes)*(1.-land.a));
    vec3 shade=water*vec3(.202,.566,.839)+vec3(.003,.032,.064);
    water=mix(water,shade,land.a*.69)+land.rgb*vec3(.832,.944,1.)*(.255+.417*fres);
    // Recess the foot of a quay. Even in shadow, leave a moving band
    // of turquoise between its reflection and the contact foam.
    float foot=(1.-smoothstep(.32,3.38,beach))*middle;
    water=mix(water,vec3(.012,.439,.51),foot*(.317+.256*reach));
    water*=1.-.224*foot*foot;
    // Broad sun path, sharp leeward facets and pin lights. Derivative
    // filtering suppresses subpixel glints on distant water.
    float path=pow(max(0.,dot(key,ray)),14.);
    vec3 halfLight=normalize(key+eye);
    float facet=dot(normal,halfLight);
    vec2 ripple=tilt*3.4+.29*(c.rg-.5)*detail;
    float pin=dot(normalize(vec3(-ripple.x,1.,-ripple.y)),halfLight);
    float shine=c.b+b.b*.54+a.b*.29+dot(tilt,eye.xz);
    float aa=min(.26,fwidth(shine)*.75);
    float sparkle=smoothstep(1.5-aa,1.65+aa,shine)*(1.-aa*3.41);
    float sun=pow(max(0.,facet),314.)+.43*smoothstep(.988,.999,pin)*(1.-aa*2.89);
    float glint=sun*.576*middle+.069*path+sparkle*.967*detail;
    water+=reach*vec3(1.,.938,.791)*glint/(1.+.372*glint);
    // Advancing lace along every real waterline.
    float dist=beach+.24*(a.g+b.g-1.)+.29*(c.b-.5);
    float tide=sin(2.21*t-.79*dist+3.6*a.b+1.28*b.b);
    float leading=.69+.33*tide+.41*(a.b+b.b-1.);
    float spread=min(.54,.53*fwidth(dist));
    float seam=1.-smoothstep(-.073-spread,.29+spread,dist-leading);
    float wash=1.-smoothstep(.069,.416+spread,abs(dist-leading-1.34+c.a*.662));
    float bubbles=smoothstep(.385,.797,.5*b.a+.32*c.a+.37*c.b);
    float foam=seam*(.43+.461*bubbles+.092*tide)+wash*(.114+.863*bubbles)+.426*bubbles*shoal;
    vec2 basin=flow-vec2(158.,92.);
    float channel=(1.-smoothstep(27.,36.,abs(basin.x)))*(1.-smoothstep(28.,33.,abs(basin.y)));
    float surge=smoothstep(6.,25.,abs(basin.y)+a.b*3.)*channel;
    float crest=.5+.5*cos(1.43*abs(basin.y)+3.77*t+5.17*a.b+1.49*c.r);
    water=mix(water,vec3(.036,.656,.678),.573*surge);
    foam+=smoothstep(.824,1.56,crest+.365*b.b+.462*a.a+.38*c.a)*surge;
    water=mix(water,vec3(.744,.997,.962)*mix(vec3(.439,.698,.89),vec3(1.),reach),min(1.,foam)*middle);
    gl_FragColor=vec4(mix(water,vec3(.59,.855,.99),smoothstep(166.,576.,d)),1.);
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(shelf(),mat)
 mesh.renderOrder=3
 return mesh
}

