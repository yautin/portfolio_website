import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {clamp,smooth} from '../../platform/math'
import {mod,type Kingdom} from './course'
import {breeze,crateLanes,ringHeight,ringLane,ringRange,type Race} from './race'
import {disposeTree} from './stable'
import {crystal,orbShadow} from './orb'
import {Cargo} from './cargo'
import {Splinters,floatAt} from './shatter'
import type {Frame} from './display'

const pi=Math.PI
const tau=pi*2
const enamel=()=>{
 const shapes:T.BufferGeometry[]=[]
 function add(g:T.BufferGeometry,col:number){
  const c=new T.Color(col)
  const rgb=new Float32Array(3*g.attributes.position.count)
  for(let j=0;j<rgb.length;j+=3)c.toArray(rgb,j)
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  shapes.push(g)
 }
 function bead(x:number,y:number,z:number,a:number,b:number,c:number,tint:number,spin=0){
  add(new T.SphereGeometry(1,10,7).scale(a,b,c).rotateZ(spin).translate(x,y,z),tint)
 }
 function finish(){
  const g=mergeGeometries(shapes)
  shapes.forEach(s=>s.dispose())
  return new T.Mesh(g,new T.ShaderMaterial({
   uniforms:{intensity:{value:1}},vertexColors:true,vertexShader:`
    varying vec3 n,eye,paint;
    void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*p;
     n=normalMatrix*normal;
     eye=-p.xyz;paint=color;
    }`,
   fragmentShader:`
    varying vec3 n,eye,paint;
    uniform float intensity;
    void main(){
     vec3 N=normalize(n),V=normalize(eye),L=normalize(vec3(-.42,.83,.42));
     float v=dot(N,L),f=1.-max(0.,dot(N,V));
     vec3 c=paint*mix(vec3(.57,.45,.67),vec3(1.58,1.48,1.36),smoothstep(-.41,.89,v));
     c+=vec3(1.,.93,.77)*(pow(max(0.,dot(N,normalize(V+L))),41.)*1.29+f*f*f*.59);
     gl_FragColor=vec4(c,min(1.,intensity));
     #include <colorspace_fragment>
    }`
  }))
 }
 return {add,bead,finish}
}

function hoop(){
 const {bead,add,finish}=enamel()
 add(new T.TorusGeometry(3.31,.236,9,67),0xffaa16)
 add(new T.TorusGeometry(3.31,.078,7,67).translate(0,0,.211),0xfff491)
 add(new T.TorusGeometry(3.02,.056,6,54),0xfffaaa)
 for(let i=0;i<12;i++){
  const a=i*tau/12
  bead(3.31*Math.sin(a),3.31*Math.cos(a),.204,.178,.25,.117,i%3?0xffd943:0xff6721,-a)
 }
 return finish()
}
function handbell(){
 const {bead,add,finish}=enamel()
 const gold=0xffa418,lemon=0xffe874,red=0xff303a,navy=0x4a2343
 const profile=[[.06,.43],[.8,.11],[1.186,-.554],[1.298,-1.65],[1.479,-2.065],[1.912,-2.251],
  [1.912,-2.522],[1.713,-2.609],[1.475,-2.39],[1.06,-1.578],[.295,-.716],[.012,-.64]]
 add(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),28),gold)
 for(const [y,r,c] of [[.025,.884,lemon],[-1.65,1.294,red],[-1.812,1.375,navy],[-2.366,1.908,lemon]]){
  add(new T.TorusGeometry(r,.094,6,28).rotateX(pi/2).translate(0,y,0),c)
 }
 add(new T.TorusGeometry(.554,.144,8,24).translate(0,.563,0),gold)
 bead(0,-2.615,0,.481,.518,.473,0xd44410)
 for(const side of [-1,1]){
  bead(.742*side,.338,.17,.879,.454,.431,red,side*.45)
  bead(1.482*side,-.081,.066,.921,.273,.232,0xe11b3d,-side*.28)
  bead(side*.421,-.546,1.1,.108,.153,.101,navy)
  bead(side*.773,-1.026,.947,.21,.108,.158,red)
 }
 bead(0,.412,.477,.363,.389,.33,red)
 bead(0,-.942,1.296,.212,.153,.136,navy)
 return finish()
}
function jam(){
 const {add,bead,finish}=enamel()
 bead(0,.042,0,1.013,.064,1.094,0x831647)
 add(new T.TorusGeometry(1.02,.065,5,36).rotateX(-pi/2).translate(0,.075,0),0xffbe37)
 for(let i=0;i<8;i++){
  const a=tau*i/8
  bead(.62*Math.cos(a),.128,.62*Math.sin(a),.336,.145+.11*Math.cos(a*3),.349,0xe30053)
 }
 bead(0,.19,0,.574,.371,.622,0xef0049)
 bead(.212,.41,0,.261,.29,.241,0xff235e)
 bead(.335,.82,.05,.08,.16,.08,0xff235e)
 return finish()
}
function bubble(){
 return new T.Mesh(new T.SphereGeometry(1,32,21),new T.ShaderMaterial({
  depthWrite:false,transparent:true,
  uniforms:{time:{value:0},strength:{value:1}},
  vertexShader:`
  varying vec3 norm,eye;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   norm=normalMatrix*normal;eye=-p.xyz;
   gl_Position=projectionMatrix*p;
  }`,
  fragmentShader:`
  varying vec3 norm,eye;
  uniform float time,strength;
  void main(){
   vec3 n=normalize(norm);
   float f=1.-max(0.,dot(normalize(eye),n));
   float wash=.5+.5*sin(time*1.25+f*7.+n.y*3.+2.*n.x);
   vec3 c=mix(vec3(.07,.56,1.),vec3(.186,1.,1.),wash);
   c=mix(c,vec3(.97,.481,1.),smoothstep(.64,1.,f)*.75);
   float glint=smoothstep(.981,.997,dot(n,normalize(vec3(-.431,.654,.558))));
   glint+=smoothstep(.997,.9995,dot(n,normalize(vec3(-.711,.617,.461))));
   float rim=smoothstep(.19,.235,f)*(1.-smoothstep(.235,.287,f))*smoothstep(.16,.59,n.y);
   c+=vec3(.8,.89,.85)*(glint+rim*.89+f*f);
   gl_FragColor=vec4(c,clamp((.032+1.34*f*f+glint*.867+rim*.75)*strength,0.,1.));
   #include <colorspace_fragment>
  }`
 }))
}

export type Props=Pick<Race,'trial'|'tick'|'crates'|'hazards'|'shots'|'casts'|'breaks'>
export function propsSnapshot(r:Race):Props{
 // Only projectiles and spills continue to move or decay after recording.
 // The three event lists are append-only until culled by the simulation.
 return {trial:r.trial,tick:r.tick,crates:[...r.crates],hazards:r.hazards.map(h=>({...h})),
  shots:r.shots.map(q=>({...q})),casts:r.casts.slice(),breaks:r.breaks.slice()}
}

export class Tokens{
 group=new T.Group()
 orb=crystal();shadow=orbShadow(this.orb);ring=hoop();drop=jam()
 splinters=new Splinters(this.orb.geometry)
 cargo=new Cargo()
 prizes:{s:number;y:number;token:ReturnType<typeof crystal>;shade:ReturnType<typeof orbShadow>}[]=[]
 lights=[-1,0,1].map(i=>{
  const lens=new T.Mesh(new T.SphereGeometry(.47,16,8),new T.MeshBasicMaterial())
  lens.scale.z=.34
  lens.position.set(i*1.67,6.762+16,.634)
  this.group.add(lens);return lens
 })
 wind=this.ring.clone()
 crown=this.ring.clone()
 bell=handbell()
 hoops=ringRange.map(()=>this.ring.clone())
 spills=Array.from({length:18},()=>this.drop.clone())
 screens=Array.from({length:6},bubble)
 constructor(readonly course:Kingdom){
  for(const s of course.crates)for(const d of crateLanes){
   const p=course.level(s,d)
   const line=course.at(s)
   const token=this.orb.clone(),shade=this.shadow.clone()
   token.position.set(p.x,p.y+1,p.z)
   shade.position.set(p.x,p.y+.046,p.z)
   shade.rotation.set(line.tilt,-line.yaw,line.bank,'YXZ')
   this.group.add(token,shade)
   this.prizes.push({s,y:p.y,token,shade})
  }
  this.hoops.forEach((e,i)=>{
   // Preserve the perspective cue of all three rings, while lighting
   // just the next one. No depth writes for the distant, translucent rims.
   e.material=this.ring.material.clone()
   e.material.transparent=true;e.material.depthWrite=false
   e.renderOrder=4-i
   const p=course.level(course.launch+ringRange[i],ringLane[i])
   e.position.set(p.x,ringHeight[i],p.z)
   e.rotation.set(0,-course.at(course.launch+ringRange[i]).yaw,0,'YXZ')
  })
  const gate=course.windmill+breeze.after
  const position=course.level(gate,breeze.lane)
  this.wind.position.set(position.x,breeze.height,position.z)
  this.wind.rotation.set(0,-course.at(gate).yaw,0,'YXZ')
  const {s,d,y}=course.chime,crest=course.level(s,d)
  this.crown.position.set(crest.x,y,crest.z)
  this.crown.rotation.set(0,-course.at(s).yaw,0,'YXZ')
  this.crown.material=this.ring.material.clone()
  this.crown.material.transparent=true
  this.crown.material.depthWrite=false
  this.bell.position.set(crest.x,y+5.973,crest.z)
  this.bell.rotation.set(0,-course.at(s).yaw,0,'YXZ')
  this.group.add(this.cargo.group,this.splinters.group,this.crown,this.bell,this.wind,...this.hoops,...this.spills,...this.screens)
 }
 show(r:Props,frames:Frame[],t:number,reduce:boolean){
  const s=mod(frames[0].s,this.course.length)
  const a=reduce?0:t
  this.orb.material.uniforms.clock.value=a
  this.splinters.show(r,this.prizes,t,reduce)
  this.cargo.show(r,frames,t,reduce)
  for(let j=0;j<this.lights.length;j++){
   const light=this.lights[j]
   light.visible=s<8||s>this.course.length-137
   light.material.color.setHex(r.tick>0?0x13fb86:r.tick>=-129+43*j?0xff1725:0x3f2841)
  }
  const delta=(x:number)=>mod(x-s+8,this.course.length)-8
  for(let i=0;i<this.prizes.length;i++){
   const {s:pos,y,token,shade}=this.prizes[i]
   const distance=delta(pos)
   // Return at full size on the very first collectible tick. The
   // glint and gem grow together during the end of the cooldown.
   const growth=r.crates[i]>0?clamp(1+(r.tick-r.crates[i])/14):1
   shade.visible=token.visible=!r.trial&&distance<118&&growth>0
   if(!token.visible)continue
   floatAt(token,y,i,a)
   const size=(1-smooth(97,118,distance))*growth
   token.scale.setScalar(size)
   shade.scale.set(2.46*size,1,1.77*size)
  }
  const approach=this.course.chime.s-s
  this.crown.visible=this.bell.visible=approach<143&&approach>-6
  if(this.crown.visible){
   const reveal=smooth(143,96,approach)
   const hit=frames.some(f=>f.badge>0&&Math.abs(mod(f.s,this.course.length)-this.course.chime.s)<38)
   this.crown.rotation.z=a*.7
   this.crown.material.uniforms.intensity.value=smooth(-5,2,approach)
   this.bell.rotation.z=reduce?0:Math.sin(a*2.49)*.131+(hit?.63*smooth(0,-6,approach):0)
   this.crown.scale.setScalar(reveal)
   this.bell.scale.setScalar(reveal)
  }
  const along=s-this.course.windmill
  this.wind.visible=along>-118&&along<breeze.after
  this.wind.rotation.z=a*.786
  this.wind.scale.setScalar(.91*smooth(-118,-76,along))
  for(let j=0;j<this.hoops.length;j++){
   const hoop=this.hoops[j]
   const u=this.course.sky(s),d=ringRange[j]-u
   hoop.visible=u>-128&&d>-4.55
   if(!hoop.visible)continue
   hoop.rotation.z=(j%2?1:-1)*a*.739
   const active=j===0?1:smooth(-5,2.3,u-ringRange[j-1])
   hoop.material.uniforms.intensity.value=(.33+.67*active)*smooth(-4.55,1.96,d)
   hoop.scale.setScalar(smooth(-128,-80,u)*(.999+.017*active*Math.cos(4*a+j)))
  }
  for(let i=0;i<this.spills.length;i++){
   const mesh=this.spills[i],h=r.hazards[i]
   mesh.visible=!!h&&delta(h.s)<94
   if(!mesh.visible)continue
   const p=this.course.at(h.s)
   mesh.position.set(h.x,h.y+.042,h.z)
   mesh.rotation.set(p.tilt,-p.yaw,p.bank,'YXZ')
   mesh.scale.set(1,1+.16*Math.sin(a*8),1).multiplyScalar(clamp(h.time*4))
  }
  for(let i=0;i<this.screens.length;i++){
   const e=this.screens[i],d=frames[i]
   e.visible=!!d&&d.shield>0&&d.s>frames[0].s-2.2&&Math.abs(frames[0].s-d.s)<71&&!r.trial
   if(!e.visible)continue
   e.scale.setScalar(1.92+.034*Math.sin(a*7))
   e.position.set(d.x,d.y+1.02,d.z)
   e.material.uniforms.strength.value=clamp(d.shield*2)*(d.flight>.3?.27:1)
   e.material.uniforms.time.value=a
  }
 }
 dispose(){disposeTree(this.group);this.group.clear()}
}
