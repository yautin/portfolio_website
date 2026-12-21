import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {clamp,mix,smooth} from '../../platform/math'
import {cast,machines} from './fleet'
import {mascot} from './mascot'
import {decodeModel} from './model-codec'
import {fitSleeves} from './cuffs'
import {Glider} from './wing'
import {lacquer,tyreShade} from './light'
import {lane,lip,mod,rampRun,takeoff,type Kingdom} from './course'

const base='/arcade/long-dog-grand-prix/crown/'
const fleet=[...machines.map(m=>m.key),...cast.map(s=>s.toLowerCase()),'gliders']
const gripAxis=new T.Vector3(0,.472,.882).normalize()
const gripBone=new T.Vector3(0,-.882,.472).normalize()
const colombaTilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.3)

// Gain on the shoulder lean, airflow and ear follow-through. Biscuit's ears
// hang below their pivots so they trail the wind in the opposite direction.
const posture=[
 {lean:1,wind:.21,flex:1},      // Mochi
 {lean:1.1,wind:.1,flex:.61},   // Pip
 {lean:.85,wind:.36,flex:1.31}, // Mallow
 {lean:1,wind:-.63,flex:-1.65}, // Biscuit
 {lean:.76,wind:.09,flex:.72},  // Sprout
 {lean:.68,wind:.07,flex:.43},  // Maple
 {lean:.77,wind:.04,flex:.25}   // Bosun
]
const pulse=(t:number,start:number,peak:number,end:number)=>smooth(start,peak,t)*(1-smooth(peak,end,t))

/** Score the 2.4 second podium shot in seconds. Only move the spine and
 * above so the paws stay planted on the wheel. Each settles for the photo. */
function celebrate(bones:Record<string,T.Bone>,who:number,t:number,lids:T.Vector2){
 const {Head,Spine,EarL,EarR}=bones
 const face=smooth(.19,.83,t)
 const dip=pulse(t,0,.21,.39)
 const blink=(amount:number)=>lids.setScalar(1-amount)
 const spread=(angle:number)=>{EarL.rotation.y-=angle;EarR.rotation.y+=angle}
 switch(cast[who]){
  case 'Mochi':{
   // Two quick shoulder shimmies. The ears trail the change of direction.
   const bounce=pulse(t,.2,.46,.78)+.74*pulse(t,.76,1.05,1.4)
   const joy=smooth(.18,.39,t)*(1-smooth(1.29,1.99,t))
   const wag=joy*Math.sin((t-.2)*10.6)
   Spine.position.z+=.091*bounce-.012*dip
   Spine.rotation.y+=.18*wag
   Head.rotation.x+=.16*bounce-.095*dip+.088*face
   Head.rotation.y+=.17*face-.12*wag
   Head.rotation.z+=.58*face+.24*wag
   EarL.rotation.y+=.29*joy*Math.cos(t*10.6)
   EarR.rotation.y+=.29*joy*Math.cos(t*10.6-.36)
   blink(pulse(t,.13,.24,.34))
   break
  }
  case 'Pip':{
   // Turn back towards the camera, cock one ear and hold a wink.
   const glance=pulse(t,0,.36,.76),look=smooth(.44,.86,t)
   const wink=smooth(.89,.99,t)*(1-smooth(1.37,1.54,t))
   Spine.rotation.y-=.1*look
   Head.rotation.z+=.68*look-.35*glance
   Head.rotation.y-=.16*look+.12*wink
   Head.rotation.x+=.1*look-.11*glance
   EarR.rotation.y+=.31*wink
   lids.x=1-wink
   break
  }
  case 'Mallow':{
   const spring=pulse(t,.22,.48,.77)+.65*pulse(t,.84,1.06,1.33)
   const crouch=dip+.66*pulse(t,.64,.8,.93)
   const flutter=pulse(t,.47,.69,.98)+.56*pulse(t,1.07,1.29,1.6)
   Spine.position.z+=.127*spring-.042*crouch
   Head.rotation.x+=.19*spring-.11*crouch+.077*face
   Head.rotation.z+=.54*face
   Head.rotation.y+=.13*face-.27*flutter
   spread(.41*crouch+.29*flutter-.21*spring+.068*face)
   EarL.rotation.x+=.27*flutter
   EarR.rotation.x+=.39*flutter
   blink(crouch)
   break
  }
  case 'Biscuit':{
   const bow=smooth(.38,.79,t)*(1-smooth(.98,1.45,t))
   const toss=pulse(t,1.08,1.51,2.1)
   Spine.rotation.x-=.042*bow
   Spine.position.z+=.077*toss+.019*bow
   Head.rotation.x+=.138*face-.266*bow+.17*toss
   Head.rotation.z+=.48*face+.28*bow
   EarL.rotation.x+=.27*bow-.85*toss
   EarR.rotation.x+=.27*bow-.85*toss
   spread(-.42*toss-.11*face)
   blink(bow)
   break
  }
  case 'Sprout':{
   const nod=pulse(t,.36,.71,1.14)+.47*pulse(t,1.09,1.33,1.74)
   Spine.position.z+=.047*face-.026*nod
   Head.rotation.x+=.137*face-.373*nod
   Head.rotation.z+=.58*face+.26*pulse(t,.93,1.58,2.23)
   spread(.173*nod)
   blink(nod)
   break
  }
  case 'Bosun':{
   const bob=pulse(t,.23,.51,.858)+.81*pulse(t,.88,1.18,1.52)
   Spine.position.z+=.067*bob
   Head.rotation.z+=.595*face
   Head.rotation.x+=.085*face-.18*pulse(t,.071,.269,.536)
   Head.rotation.y+=.183*face-.15*bob
   blink(pulse(t,.627,.75,.918))
   break
  }
  case 'Maple':{
   const sigh=smooth(.17,.84,t)*(1-smooth(1.16,1.83,t))
   const rest=smooth(1.06,1.97,t)
   Spine.position.z+=.098*sigh
   Head.rotation.x+=.368*sigh-.161*pulse(t,1.31,1.77,2.18)+.079*rest
   Head.rotation.y-=.21*rest
   Head.rotation.z+=.42*face
   blink(smooth(.29,.51,t)*(1-smooth(1.35,1.54,t)))
  }
 }
}

/** Acknowledgement on selection, short enough for a quick flip through
 * the grid. Shoulders follow the look while both hands stay on the grips. */
function greeting(bones:Record<string,T.Bone>,who:number,t:number,lids:T.Vector2){
 const {Head,Spine,EarL,EarR}=bones
 const lift=pulse(t,.09,.368,.672),dip=pulse(t,0,.125,.299)
 const look=smooth(.052,.409,t)
 const cock=[.107,-.168,-.091,.119,.074,-.137,.121][who]
 const bob=[.048,.014,.072,.024,.017,.037,.052][who]
 Head.rotation.z+=.238+.304*look+.091*lift
 Head.rotation.y+=cock*look+.059*lift
 Head.rotation.x+=.024+.091*lift-.096*dip
 Spine.position.z+=bob*lift-.027*dip
 EarL.rotation.y+=.257*lift
 EarR.rotation.y-=.183*pulse(t,.173,.403,.654)
 if(who===1)lids.x=1-pulse(t,.303,.47,.679)
 if(who===3)EarL.rotation.x-=.321*pulse(t,.242,.434,.79)
 if(who===4)Head.rotation.x-=.186*pulse(t,.47,.646,.86)
 if(who===6)Spine.position.z+=.029*pulse(t,.673,.843,1.113)
}

export async function picture(file:string,signal:AbortSignal){
 const response=await fetch(base+file,{signal})
 if(!response.ok)throw new Error('Missing artwork '+file)
 const bitmap=await createImageBitmap(await response.blob(),{colorSpaceConversion:'none'})
 if(signal.aborted){bitmap.close();signal.throwIfAborted()}
 const map=new T.Texture(bitmap)
 map.colorSpace=T.SRGBColorSpace
 map.flipY=false
 map.anisotropy=4
 map.needsUpdate=true
 map.addEventListener('dispose',()=>bitmap.close())
 return map
}

async function model(file:string,signal:AbortSignal){
 const response=await fetch(base+file+'.glbz',{signal})
 if(!response.ok||!response.body)throw new Error('Missing model '+file)
 const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
 const bytes=await new Response(stream).arrayBuffer()
 signal.throwIfAborted()
 const gltf=await new GLTFLoader().parseAsync(decodeModel(bytes),'')
 return gltf.scene
}

export function disposeTree(root:T.Object3D){
 const mats=new Set<T.Material>(),buffers=new Set<T.BufferGeometry>()
 root.traverse(o=>{
  if(o instanceof T.Mesh||o instanceof T.Points||o instanceof T.Line){
   if(o instanceof T.InstancedMesh)o.dispose()
   if(o instanceof T.SkinnedMesh)o.skeleton.dispose()
   for(const mat of Array.isArray(o.material)?o.material:[o.material])mats.add(mat)
   buffers.add(o.geometry)
  }
 })
 mats.forEach(m=>m.dispose())
 buffers.forEach(g=>g.dispose())
}

export class Stable{
 course?:Kingdom
 models:T.Group[]=[]
 coats!:T.Texture
 async load(signal:AbortSignal){
  // Wait for all owners so that one failed request can't strand a sibling's bitmap.
  const results=await Promise.allSettled([
   picture('crew.webp',signal).then(m=>{this.coats=m}),
   ...fleet.map(async(file,i)=>{this.models[i]=await model(file,signal)})
  ])
  const error=results.find(r=>r.status==='rejected')
  if(signal.aborted||error){
   this.dispose()
   signal.throwIfAborted()
   if(error?.status==='rejected')throw error.reason
  }
  return this
 }
 dispose(){this.coats?.dispose();this.models.forEach(disposeTree)}
}

export interface Motion {
 s?:number;route?:number
 x:number;y:number;z:number;yaw:number;tilt:number;bank:number;ground:number
 steer:number;lean:number;wobble:number;spin:number;speed:number;bounce:number
 thrust:number;slide:number;brake:number;shield:number;flight:number
}
export function atRest():Motion{
 return {x:0,y:0,z:0,yaw:0,tilt:0,bank:0,ground:0,steer:0,lean:0,wobble:0,
 spin:0,speed:0,bounce:0,thrust:0,slide:0,brake:0,shield:0,flight:0}
}

export class Rider{
 root=new T.Group()
 body=new T.Group()
 kite:Glider
 wheelFrame=new T.Group()
 pilot:T.Object3D
 wheels:{hub:T.Object3D;front:boolean;radius:number;side:number}[]=[]
 private shade?:ReturnType<typeof tyreShade>
 private road=new T.Euler(0,0,0,'YXZ')
 private inverse=new T.Quaternion()
 private get longTail(){return this.character===1||this.character===3||this.character===4}
 private course?:Kingdom
 mat:T.ShaderMaterial
 private suit:T.ShaderMaterial
 private glass?:T.ShaderMaterial
 bones:Record<string,T.Bone>={}
 wheel:T.Object3D
 readonly rearAxle:T.Vector3
 readonly family:number
 constructor(stable:Stable,readonly vehicle:number,readonly id=0,ghost=false,readonly character:number=machines[vehicle].owner){
  this.course=stable.course
  this.family=machines[vehicle].family
  this.mat=lacquer(ghost)
  this.kite=new Glider(stable.models[fleet.length-1],vehicle,this.mat,ghost)
  const car=clone(stable.models[vehicle])
  this.pilot=clone(stable.models[machines.length+character])
  this.body.add(this.pilot)
  this.wheel=car.getObjectByName('Steering')!
  this.body.add(car)
  this.root.add(this.body,this.wheelFrame,this.kite.group)
  this.suit=mascot(this.mat,stable.coats,character)
  this.body.traverse(node=>{
   if(node instanceof T.Mesh){
    if(node.name==='Visor'){
     this.glass=this.mat.clone()
     this.glass.uniforms=this.mat.uniforms
     this.glass.transparent=true
     this.glass.depthWrite=false
     node.material=this.glass
    }else node.material=node instanceof T.SkinnedMesh?this.suit:this.mat
    node.castShadow=!ghost&&node.name!=='Visor'
    node.receiveShadow=true
    if(node instanceof T.SkinnedMesh)node.frustumCulled=false
    if(/^(Rear|Front)/.test(node.name)){
     this.wheels.push({hub:node,front:node.name.startsWith('Front'),radius:node.position.y,side:node.position.x})
    }
   }else if(node instanceof T.Bone)this.bones[node.name]=node
  })
  // The pilot shares a rest pose across chassis. Gloves move with the
  // handlebars, the seat with the suspension and boots with the footrests.
  const bike=this.family===1,quad=this.family===2
  const {Saddle,Grip}=this.bones
  // Leave clearance for Pip's headphones, Maple's apron and Bosun's vest.
  // The pedal offsets below compensate for both seat rails.
  let back=vehicle===3?.012:0
  if(character===1)back=bike?.014:.037
  if(character===5)back=vehicle===3?.023:.012
  if(character===6)back=vehicle===3?.105:vehicle===5?.08:.068
  Saddle.position.set(0,(bike?-.058:0)-back,bike?.174:quad?.202:character===6?.044:0)
  // The roadsters have different screen profiles even though the steering
  // columns share a mount. Keep the rim and the glove root together.
  if(vehicle===0)this.wheel.position.set(0,.975,-.29)
  if(vehicle===3){
   this.wheel.position.set(0,.992,-.272)
   this.bones.PawL.rotation.x=this.bones.PawR.rotation.x=character===6?-.4:-.3
  }
  // The sweep of each handlebar is baked into its mesh. Its exported grip
  // centre is in wheel space. Older cached GLBs have the original fit.
  const hand=this.wheel.userData.grip as number[]|undefined
  Grip.position.set(this.wheel.position.x,-this.wheel.position.z,this.wheel.position.y)
  // Tuck the short curls just inside the raised seat backs.
  if(!quad&&!this.longTail){
   this.bones.Tail.position.y+=bike?.093:.077
   if(character===0){
    this.bones.Tail.position.y+=.058
    this.bones.Tail.position.z+=.027
   }
  }
  for(const s of [-1,1]){
   const side=s<0?'L':'R'
   if(hand)this.bones['Paw'+side].position.set(s*hand[0],-hand[2],hand[1])
   else this.bones['Paw'+side].position.set(s*(bike?.36:quad?.485:.24),bike?-.093:quad?-.1:0,bike?.096:quad?.065:0)
   this.bones['Foot'+side].position.set(s*(bike?.315:quad?.415:.188),
    (bike?.045:quad?.135:.114)-Saddle.position.y,(bike?.343:quad?.478:.408)-Saddle.position.z)
  }
  for(const {hub} of this.wheels)this.wheelFrame.add(hub)
  // The guards are bolted to the axles. They stay over the tyres as the
  // driver leans and the body rides its suspension.
  const guards=car.getObjectByName('Guards')
  if(guards)this.wheelFrame.add(guards)
  this.rearAxle=this.wheels.find(w=>!w.front)!.hub.position
  if(!ghost){
   const front=this.wheels.find(w=>w.front)!.hub.position
   this.shade=tyreShade(this.family,front,this.rearAxle)
   this.root.add(this.shade)
  }
 }
 /** Derive the local tangent from the same surface as the simulation. Account
  * for the shorter inside lane and rotate the camber into the drifting kart. */
 private plant(p:Motion,air:number,roll:number){
  const c=this.course,s=p.s,shadow=this.shade
  let pitch=p.tilt,bank=p.bank,trim=0
  if(c&&s!==undefined&&air<12){
   const centre=c.at(s),d=lane(centre,p.x,p.z)
   const u=c.sky(s),ramp=u>-16&&u<=0
   const upper=c.deck(s)>0&&p.ground>c.floor(centre,d)+.5*c.deck(s)
   const a=c.at(s-.8),b=c.at(s+.8)
   const widthScale=clamp(1-centre.curve*d,.32,1.8)
   const via=p.route?c.fork(s):undefined
   const local=via||Math.abs(d)>centre.width&&c.grass(s,Math.sign(d))?c.grade(centre,d,via):undefined
   let rise=local?.rise??(c.floor(b,d,upper)-c.floor(a,d,upper))/(1.6*widthScale)
   const cross=local?.cross??c.floor(centre,d+1,upper)-c.floor(centre,d,upper)
   // Avoid sampling across either lip of the waterfall gap.
   if(ramp){
    rise=2.95*1.65/16*((u+16)/16)**.65
    trim=.081
   }else if(u>=78&&u<79)rise=0
   else if(via)trim=.034
   else if(c.site(s)==='castle')trim=.038
   const distance=mod(s,c.length)
   if(!via)for(const pad of c.pads){
    const left=takeoff(pad)-distance
    if(left < -1.6||left>rampRun(pad)+1.6||Math.abs(d-pad.d)>pad.span*.5+1.2)continue
    trim=.124
    if(p.ground>c.floor(centre,d,upper)+.001){
     const run=rampRun(pad)
     rise+=2*lip(pad)*clamp(1-left/run)/run/widthScale
    }
   }
   const sin=Math.sin(p.yaw-centre.yaw),cos=Math.cos(p.yaw-centre.yaw)
   pitch=Math.atan(cos*rise+sin*cross)
   bank=Math.atan((cos*cross-sin*rise)*Math.cos(pitch))
  }
  const free=smooth(0,.86,air)
  this.root.position.set(p.x,p.y,p.z)
  this.root.rotation.set(mix(pitch,p.tilt,free),-p.yaw,mix(bank,p.bank,free),'YXZ')
  if(!shadow)return
  shadow.visible=air<12
  if(!shadow.visible)return
  // Keep the projection under the centre of gravity as the chassis pitches
  // and banks during a jump. Lose the tyre cores first, then the penumbra.
  this.inverse.copy(this.root.quaternion).invert()
  shadow.position.set(0,trim+.034-air,0).applyQuaternion(this.inverse)
  shadow.quaternion.setFromEuler(this.road.set(pitch,-p.yaw,bank)).premultiply(this.inverse)
  shadow.scale.setScalar(1+.35*smooth(.38,9,air))
  const {weight,contact,lean}=shadow.material.uniforms
  weight.value=.48*(1-smooth(.02,2.57,air))+.25*(1-smooth(2,12,air))
  contact.value=1-smooth(0,.38,air)
  lean.value=-.143*roll
 }
 pose(p:Motion,t:number,quiet=false,victory=0,hello?:number){
  const {bones,body,mat}=this
  const bike=this.family===1,atv=this.family===2
  const motion=quiet?.28:1
  const still=quiet&&p.s===undefined
  const steer=still?.32:clamp(p.steer,-1,1)
  const air=Math.max(0,p.y-p.ground)
  const bend=still?.15:clamp(p.lean,-1.28,1.28)
  const f=clamp(p.speed/24),wave=t*8+p.spin*.171+this.id*13
  const breath=quiet?0:.009*Math.sin(t*4.64)
  const lift=p.bounce,wind=quiet?0:Math.sin(wave)
  // Air bank already rolls the whole chassis. Ease the rider upright
  // as both feet leave the road and let the tail clear the unfolding spars.
  const sail=smooth(.04,.413,p.flight)
  const roll=(bike?-.4:.081)*bend*motion*(1-.74*sail)
  this.plant(p,air,roll)
  body.rotation.set(.045*p.thrust-.066*p.brake+.06*lift,0,roll+.11*motion*p.wobble)
  body.position.y=.013*wind*f+.081*lift+.055*Math.abs(roll)
  body.position.x=bike?-.06*roll:0
  this.wheelFrame.rotation.z=bike?roll:0
  for(const {hub,radius,front,side} of this.wheels){
   hub.rotation.set(-p.spin/radius,front?-.435*steer:0,(front?.022:.011)*side,'YXZ')
   hub.position.y=radius-.07*clamp(air*1.4)+.013*wind*f*side
  }
  if(bike||atv){
   // The visible bars turn less than the fork to keep the outside grip
   // within reach, including on a fully banked turn.
   this.wheel.rotation.y=bones.Grip.rotation.z=-steer*(bike?.126:.105)
  }else{
   const turn=-steer*(this.vehicle===6?.22:.155)
   this.wheel.quaternion.setFromAxisAngle(gripAxis,turn)
   bones.Grip.quaternion.setFromAxisAngle(gripBone,turn)
   // Keep Colomba's wheel upright behind the screen as it spins on its
   // original axle. Tuck Bosun's broad paws into Orbit's smaller cockpit.
   if(this.vehicle===0){
    this.wheel.quaternion.premultiply(colombaTilt)
    bones.Grip.quaternion.premultiply(colombaTilt)
   }else if(this.vehicle===3&&this.character===6){
    bones.PawL.scale.setScalar(.945)
    bones.PawR.scale.setScalar(.945)
   }
  }
  const style=posture[this.character]
  const lean=motion*bend*(bike?.69:1)*style.lean*(1-.493*sail)
  const gust=motion*(f+.4*p.thrust+.17*p.flight)
  const glance=quiet?0:(1-f)*(hello===undefined?.135:.041)*Math.sin(t*1.8+this.character)
  // Rise slightly out of the saddle at speed. Counter the suspension with
  // the neck to keep the muzzle clear of the bars on a hard landing.
  bones.Spine.rotation.set(motion*(.024*lift-.041*f-.021*p.thrust)+breath,.154*lean,-lean*.09)
  bones.Spine.position.z=.416+breath+.017*lift+.052*f+.013*p.thrust
  bones.Head.rotation.set(motion*(.038*f+.077*p.thrust+.016*wind*f+.012*lift)+breath*1.6,.1*lean,-.381*lean+glance)
  this.suit.uniforms.gaze.value.set(quiet?0:-.116*lean,quiet?0:.044*p.flight)
  this.suit.uniforms.acting?.value.set(0,0,0)
  const lids:T.Vector2=this.suit.uniforms.lids.value
  const blink=quiet||victory||hello!==undefined&&hello<1.83?1:smooth(0,.109,Math.abs(((t+this.id*.6+.7)%3.87)-1.69))
  lids.setScalar(blink)
  for(const s of [-1,1]){
   const flap=quiet?0:.099*Math.sin(wave+s*.7)*f+.043*Math.sin(4.4*t+s*2.1)
   const spread=this.character===3?-.263*gust:this.character===2?.147*gust:0
   const ear=bones[s<0?'EarL':'EarR']
   ear.rotation.set(style.wind*gust+style.flex*(flap+.27*lift*motion),-.177*lean+s*(spread+.14*lift*motion),0)
   // Tuck Biscuit's trailing ear inside the high rear fins on tight turns.
   if(this.character===3&&(this.vehicle===2||this.vehicle===3||this.vehicle===6)){
    ear.rotation.y+=s*.34*smooth(.18,.705,s*lean)
   }
  }
  if(victory)celebrate(bones,this.character,quiet?2.4:t,lids)
  if(hello!==undefined)greeting(bones,this.character,quiet?2:hello,lids)
  // Streamer on the right, long tails on the left. Keep a clear arc in
  // front of the roadster's fins and the ATV's twin funnels. The open
  // saddle on the bike allows a wider swing on either side.
  const pods=this.vehicle===3||this.vehicle===6
  const stream=-.286*lean+.086*wind
  const silk=bike?stream:pods?clamp(.291+.259*stream,.234,.382):clamp(.067+stream,-.081,.238)
  bones.Silk.rotation.set(-.113+.072*wind+.047*f-.089*p.thrust-.14*sail,pods?-.138+.041*lean:.105*lean,
   mix(silk,(this.character===4?.641:.405)+.102*stream,sail))
  bones.Tip.rotation.set(quiet?0:.29*Math.sin(wave-.79)-.05,.141*wind,quiet?0:.18*Math.sin(t*8+.145)+lean*.177)
  const wag=motion*(.08+.132*f+.079*p.thrust)
  const swing=Math.sin(5.4*t+this.id)*wag-.168*lean
  const skirt=this.longTail&&!bike
  const plume=skirt?.112:wag*.75
  const tail=pods&&skirt?clamp(-.561+.279*swing,-.671,-.463):skirt?clamp((this.character===4?-.52:-.38)+.56*swing,-.736,-.296):swing
  bones.Tail.rotation.set(.06*motion*wind+lift*.105,.037*lean+(pods&&skirt?.128:0),
   this.longTail?mix(tail,-.642+.236*swing,sail):tail)
  bones.Plume.rotation.set(.082*motion*Math.sin(5.4*t-.98+this.id),.095*lean,
   Math.sin(5.4*t-.693+this.id)*plume)
  this.kite.fly(p.flight,bend,t,body,quiet)
  mat.uniforms.turbo.value=p.thrust
  mat.uniforms.brake.value=p.brake
  mat.uniforms.armor.value=Math.min(1,p.shield*2)*.076
  fitSleeves(bones)
 }
 dispose(){
  this.glass?.dispose();this.suit.dispose();this.mat.dispose()
  this.pilot.traverse(o=>{if(o instanceof T.SkinnedMesh)o.skeleton.dispose()})
  this.shade?.geometry.dispose();this.shade?.material.dispose()
 }
}

