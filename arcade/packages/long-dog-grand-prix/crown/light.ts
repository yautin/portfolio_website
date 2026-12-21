import * as T from 'three'

export const sunbeam=new T.Vector3(-.655,.89,.26).normalize()
export function lightScene(scene:T.Scene,renderer:T.WebGLRenderer){
 const sun=new T.DirectionalLight(0xfff4da,2)
 sun.castShadow=true
 const shadow=sun.shadow
 shadow.mapSize.set(1536,1536)
 shadow.bias=-.00021
 shadow.normalBias=.032
 shadow.radius=1.55
 const cam=shadow.camera
 Object.assign(cam,{near:1,far:196,top:44,left:-44,right:44,bottom:-44})
 cam.updateProjectionMatrix()
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 // Lock the shadow camera to its own texel grid. Small turns through
 // the market used to slide the roof-edge shadows by a fraction of a pixel.
 const across=new T.Vector3(sunbeam.z,0,-sunbeam.x).normalize()
 const up=new T.Vector3().crossVectors(sunbeam,across)
 const pitch=(cam.right-cam.left)/shadow.mapSize.x
 const lock=(axis:T.Vector3)=>{
  const q=sun.target.position.dot(axis)/pitch
  sun.target.position.addScaledVector(axis,(Math.round(q)-q)*pitch)
 }
 scene.add(sun,sun.target,new T.HemisphereLight(0xfffaff,0xfce3e4,1.94))
 return {
  move(x:number,y:number,z:number){
   sun.target.position.set(x,y,z)
   lock(across);lock(up)
   sun.position.copy(sun.target.position).addScaledVector(sunbeam,108)
  },
  detail(low:boolean){renderer.shadowMap.enabled=!low},
  dispose(){sun.dispose()}
 }
}

// All painted surfaces use the same sun, sky fill and pastel bounced light.
// Per vertex tint on the buildings also carries hand placed contact shadows.
export const vertexHead=`
#include <common>
#include <shadowmap_pars_vertex>
varying vec3 vPos, vN, vInk;
varying vec2 vUv;
varying float depth;
`
export const vertexTail=`
  vec4 worldPosition=modelMatrix*vec4(transformed,1.);
  vPos=worldPosition.xyz;
  vec3 transformedNormal=normalize(normalMatrix*objectNormal);
  vN=inverseTransformDirection(transformedNormal,viewMatrix);
  vec4 pos=viewMatrix*worldPosition;
  depth=-pos.z;
  gl_Position=projectionMatrix*pos;
  #ifdef CROWN_RELIEF
    // Receiver bias follows the slope, particularly on the harbour coil.
    // Offset only the lookup. Neither the painted surface nor the shadow
    // caster moves, and the kart keeps its tight contact with the ground.
    float alignment=dot(vN,key);
    float skip=.018+.059*(1.-smoothstep(.31,.86,abs(alignment)));
    worldPosition.xyz+=vN*sign(alignment)*skip;
  #endif
  #include <shadowmap_vertex>
}
`
// Reuse the same sun projection on the ceramic relief and the sea.
export const sunProjection=`
  uniform sampler2D daylight;
  float visibilityAt(vec3 p,vec3 n){
   // Reconstruct the height nearest the sun at this world point. Four
   // comparisons keep the baked shadow edge soft and stable in motion.
   vec2 xy=p.xz-vec2(106.,-36.)-(p.y-19.)*key.xz/key.y;
   vec2 grid=(xy+n.xz*.132)/638.+.5;
   if(any(greaterThan(abs(grid-.5),vec2(.499))))return 1.;
   vec2 at=grid*2048.;
   vec2 f=fract(at);
   ivec2 i=ivec2(floor(at));
   vec4 occluders=vec4(texelFetch(daylight,i,0).r,texelFetch(daylight,i+ivec2(1,0),0).r,
    texelFetch(daylight,i+ivec2(0,1),0).r,texelFetch(daylight,i+ivec2(1,1),0).r)*102.-2.;
   vec4 lit=1.-smoothstep(vec4(.32),vec4(.93),occluders-p.y);
   return mix(mix(lit.x,lit.y,f.x),mix(lit.z,lit.w,f.x),f.y);
  }
`
export const fragmentHead=`
#include <common>
uniform bool receiveShadow;
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform vec3 key;
varying vec3 vPos,vN,vInk;
varying vec2 vUv;
varying float depth;

vec3 aerial(vec3 c){
 // Blue occlusion builds up quickly below the cliffs and clears above tree level.
 float v=clamp((depth-4.)*.00273,0.,2.);
 vec3 fog=mix(vec3(.43,.696,.964),vec3(.86,.95,1.),smoothstep(-16.,110.,vPos.y));
 return mix(c,fog,1.-exp(-v*v*(.38+.54*smoothstep(.36,1.32,v))-v*.033));
}
vec3 matte(vec3 albedo,vec3 n,float visibility){
 float nl=dot(n,key);
 float facing=mix(.126,1.,smoothstep(-.34,.91,nl));
 float sun=visibility*facing;
 vec3 bounce=mix(vec3(.599,.307,.411),vec3(.377,.56,.865),n.y*.5+.5);
 return albedo*(.774*bounce+vec3(.936,.784,.481)*sun)
       +vec3(.008,.007,.025)*max(.0,1.-sun);
}
`


// The material tag and ambient occlusion share the second UV attribute.
// Paint, rubber and metal stay in one draw. Only the little windscreen blends.
export function lacquer(ghost=false){
 return new T.ShaderMaterial({
  vertexColors:true,lights:true,transparent:ghost,depthWrite:!ghost,
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),key:{value:sunbeam},
   ghost:{value:ghost},turbo:{value:0},brake:{value:0},armor:{value:0},shade:{value:0}},
  vertexShader:vertexHead+`
  #ifndef USE_UV1
   attribute vec2 uv1;
  #endif
  varying vec2 finish;
  void main(){
    vInk=color.rgb;
    finish=uv1;
    vUv=uv;
    vec3 objectNormal=normal;
    vec3 transformed=position;
  `+vertexTail,
  fragmentShader:fragmentHead+`
  varying vec2 finish;
  uniform bool ghost;
  uniform float turbo,brake,armor,shade;
  void main(){
    int kind=int(floor(finish.x*64.+.5));
    vec3 n=normalize(vN),eye=normalize(cameraPosition-vPos);
    float edge=1.-max(0.,dot(eye,n));
    float fres=edge*edge*edge;
    float metal=kind==26?1.:0.;
    float clear=kind==27||kind==29||kind==30||kind==31||kind==32?1.:0.;
    float lit=mix(getShadowMask(),.94,smoothstep(29.,48.,depth))*(1.-shade*.93);
    vec3 base=vInk;
    vec3 ref=reflect(-eye,n);
    // A soft ground bounce, a blue sky and long softbox streaks glide over the
    // bonnet and hubcaps when the driver enters a banked turn.
    float sky=smoothstep(-.085,.135,ref.y);
    vec3 env=mix(vec3(.175,.098,.151),mix(vec3(1.263,1.24,1.05),vec3(.28,.67,1.03),smoothstep(.09,.66,ref.y)),sky);
    env+=vec3(.46,.32,.206)*smoothstep(.62,.96,-ref.y);
    env+=vec3(.821,.79,.68)*smoothstep(.96,.994,abs(ref.x));
    env+=vec3(.34,.461,.65)*smoothstep(.963,.995,abs(ref.z));
    float shine=pow(max(0.,dot(n,normalize(eye+key))),mix(25.,104.,clear))*(lit*.87+.13);
    float nl=smoothstep(-.43,.89,dot(n,key))*(.145+.855*lit);
    vec3 bounce=mix(vec3(.57,.288,.353),vec3(.36,.499,.738),n.y*.5+.5);
    vec3 film=base*(.86*bounce+vec3(1.,.81,.642)*nl+.084)+vec3(.004,.003,.009);
    vec3 color=mix(film,base*(env*1.19+.17),metal*.82);
    color+=shine*vec3(1.35,1.26,.99)*(metal+.62*clear+.078);
    color+=env*(.012+.037*clear)*sky+edge*edge*(.036+.191*clear)*env;
    if(kind==28)color*=vec3(.728,.823,.841);
    if(kind==30)color=base*1.14+shine*.29+env*.083;
    if(kind==31)color+=base*(.72+brake*1.872);
    float alpha=1.;
    if(kind==32){
      color=mix(vec3(.029,.55,.735),env,.27+fres*.4)+shine;
      alpha=.31+.57*fres+shine;
    }
    color*=mix(vec3(.262,.128,.16),vec3(1.),1.-finish.y);
    color+=vec3(.62,.89,1.)*fres*(.058+turbo*.15)+vec3(.28,.47,.66)*turbo*.054;
    if(armor>0.)color+=vec3(.12,.68,.92)*armor*(.28+edge);
    if(ghost)color=mix(color,vec3(.16,.89,1.),.558);
    gl_FragColor=vec4(aerial(color),alpha*(ghost?.54:1.));
    #include <colorspace_fragment>
  }`
 })
}

/** The two axles and a softer pool under the chassis share a single quad.
 * Keep these independent of the directional shadow map on the low tier. */
export function tyreShade(chassis:number,front:T.Vector3,rear:T.Vector3){
 const bike=chassis===1,quad=chassis===2
 const width=bike?.98:quad?1.76:1.55
 const length=quad?2.04:1.89
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{
   axles:{value:new T.Vector4(Math.abs(front.x),front.z,Math.abs(rear.x),rear.z)},
   tread:{value:new T.Vector2(bike?.365:quad?.578:.485,quad?.652:.572)},
   weight:{value:1},contact:{value:1},lean:{value:0}
  },
  vertexShader:`varying vec2 point,st;
   void main(){
    point=position.xz;
    st=uv*2.-1.;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec2 point,st;
   uniform vec4 axles;
   uniform vec2 tread;
   uniform float weight,contact,lean;
   void main(){
    vec2 p=vec2(abs(point.x),point.y);
    vec2 a=(p-axles.xy)/tread,b=(p-axles.zw)/tread;
    float r=min(dot(a,a),dot(b,b));
    float tyre=contact*(.42*(1.-smoothstep(.04,1.,r))+.56*(1.-smoothstep(.025,.32,r)));
    vec2 q=abs(st-vec2(lean,0.));
    float shape=mix(length(q),max(q.x,q.y),.21);
    float body=weight*(1.-smoothstep(.13,1.,shape));
    gl_FragColor=vec4(.004,.0015,.013,body+tyre*(1.-body));
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(2*width,2*length).rotateX(-Math.PI/2),mat)
 mesh.renderOrder=1
 return mesh
}

