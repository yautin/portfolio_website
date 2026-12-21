import {portrait} from './expression'
import {articulation} from './lines'
import {dancePulse} from './menu-track'
import * as T from 'three'
import {clamp,mix,smooth} from '../../platform/math'
import {Stable,Rider} from './stable'
import {Poses} from './showroom-poses'
import {stage} from './showroom-stage'
import {lookAtCamera} from './showroom-gaze'

const {sin,cos}=Math
const tops=[2.473,2.31,2.68,2.197,2.245,2.434,2.278]
// Projected widths include the turning arc of each articulated tip.
const flyingWidth=[8.02,7.94,8.26,8.55,9.184,8.852,9.056]
const key=new T.Vector3(.722,.899,-.576).normalize()

/** Local stage for the two selectors. No course, film, timers or input
 * listeners. The menu supplies its own clock, drag angle and lifetime. */
export class Showroom{
 private readonly scene=new T.Scene()
 private readonly camera=new T.PerspectiveCamera(17,1,.1,90)
 private readonly pivot=new T.Group()
 private readonly sun=new T.DirectionalLight()
 private readonly plate=stage(key)
 private current?:Poses
 private start=0
 private take=0
 private beat=0
 private last=0
 private unfold=0
 private closed=false
 private close=()=>this.destroy()

 static async open(host:HTMLElement,signal:AbortSignal):Promise<Showroom>{
  signal.throwIfAborted()
  const assets=await new Stable().load(signal)
  let renderer:T.WebGLRenderer|undefined
  try{
   signal.throwIfAborted()
   renderer=new T.WebGLRenderer({alpha:true,antialias:true})
   const showroom=new Showroom(assets,renderer,signal)
   host.appendChild(renderer.domElement)
   signal.addEventListener('abort',showroom.close,{once:true})
   return showroom
  }catch(error){
   renderer?.dispose()
   renderer?.forceContextLoss()
   assets.dispose()
   throw error
  }
 }
 private constructor(private assets:Stable,private renderer:T.WebGLRenderer,private signal:AbortSignal){
  renderer.domElement.style.cssText='width:100%;height:100%;display:block'
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const {sun}=this
  sun.target.position.y=1
  sun.position.copy(sun.target.position).addScaledVector(key,9)
  sun.castShadow=true
  sun.shadow.mapSize.set(512,512)
  sun.shadow.normalBias=.008
  sun.shadow.bias=-.00037
  sun.shadow.radius=3
  Object.assign(sun.shadow.camera,{left:-3.4,right:3.4,top:3.4,bottom:-3.4,near:1,far:16})
  sun.shadow.camera.updateProjectionMatrix()
  this.scene.add(sun,sun.target,this.plate,this.pivot)
 }
 resize(width:number,height:number,ratio:number,low:boolean){
  if(this.closed||width<1||height<1)return
  this.renderer.shadowMap.enabled=!low
  this.renderer.setDrawingBufferSize(width,height,ratio)
  this.camera.aspect=width/height
  this.camera.updateProjectionMatrix()
 }
 draw(rider:number,model:number,kind:'driver'|'kart',wings:boolean,t:number,turn:number,reduce:boolean,take=0,beatTime?:number,speech?:number){
  if(this.closed)return
  const solo=kind==='driver',old=this.current
  const selected=!old||old.solo!==solo||old.rig.character!==rider||old.rig.vehicle!==model
  const {camera,pivot,plate}=this
  const uniforms=plate.material.uniforms
  if(selected){
   const rig=new Rider(this.assets,model,0,false,rider)
   rig.mat.uniforms.key.value=key
   this.current=new Poses(rig,solo)
   pivot.clear()
   pivot.add(solo?rig.pilot:rig.root)
   uniforms.driver.value=solo
   this.unfold=0
  }
  if(selected||this.take!==take){
   if(!selected&&solo&&!reduce)old?.repeat()
   this.take=take
   this.start=t
  }
  const current=this.current!
  const age=t-this.start,dt=Math.max(0,t-this.last)
  this.last=t
  const target=Number(!solo&&wings)
  this.unfold=reduce||!old?target:clamp(this.unfold+dt*(target?1.367:-1.63))
  const zoom=smooth(0,.726,this.unfold),lift=smooth(.074,.898,this.unfold)
  const spread=smooth(.268,1,this.unfold)
  const heading=turn-(solo?.463:mix(.826,2.979,smooth(.021,.987,this.unfold)))
  const x=-1.372*sin(heading)*zoom
  pivot.rotation.y=heading
  pivot.position.x=plate.position.x=x
  uniforms.heading.value.set(cos(heading),sin(heading))
  uniforms.lift.value=lift

  // Size the lens and the deck separately. Boots never slide with a resize,
  // and the camera leads the hinges out before the wings reach full span.
  const aspect=camera.aspect
  let level:number,angle:number,span:number,rx:number,rz:number
  if(solo){
   // Audio may unlock halfway through browsing, or resume after a hidden
   // tab. Ease into the nearest beat without ever jumping to a new pose.
   if(selected||t===0)this.beat=beatTime??age
   else{
    this.beat+=dt
    if(beatTime!==undefined){
     const lag=beatTime-this.beat
     const error=lag-dancePulse*Math.round(lag/dancePulse)
     this.beat+=clamp(error,-.14*dt,.14*dt)
    }
   }
   current.stand(age,reduce,this.beat/(2*dancePulse))
   const {FootL,FootR,Spine}=current.rig.bones
   uniforms.ankle.value.set(Math.max(0,FootL.position.z-.079),Math.max(0,FootR.position.z-.079))
   uniforms.hip.value.set(Spine.position.x,Spine.position.z-.357)
   rx=clamp(aspect*.992,1.006,1.352)
   rz=1.028
   level=tops[rider]*.5-.165
   angle=.105
   const reach=rider===4?2.915:rider===0?2.692:rider===1?2.576:0
   span=Math.max(tops[rider]+.594,Math.max(reach,rx*2+.112)/aspect)
  }else{
   current.ride(age,reduce,spread,lift)
   rx=clamp(aspect*1.48,1.738,2.064)
   rz=1.75
   const top=tops[rider]+(current.rig.family===1?.174:current.rig.family===2?.202:0)
   level=mix(top*.5-.282,1.426,zoom)
   angle=mix(.194,.306,zoom)
   span=mix(Math.max(top+1.102,(2*rx+.18)/aspect),Math.max(5.64,flyingWidth[model]/aspect),zoom)
  }
  // Follow the actual recorded response through the switch into the kart.
  // No audio, paused playback or reduced motion leaves the resting smile.
  portrait(current.rig).uniforms.speech.value=reduce?0:articulation(rider,speech)
  uniforms.shoes.value.copy(current.shoes)
  plate.scale.set(rx,solo?1:1.17,rz)
  uniforms.size.value.set(rx,rz)
  const distance=span*.5/Math.tan(camera.fov*Math.PI/360)
  camera.position.set(0,level+distance*sin(angle),-distance*cos(angle))
  camera.lookAt(0,level,0)
  camera.updateWorldMatrix(true,false)
  current.rig.bones.Head.updateWorldMatrix(true,false)
  lookAtCamera(current.rig,camera)
  try{this.renderer.render(this.scene,camera)}
  finally{if(selected)old?.dispose()}
 }
 destroy(){
  if(this.closed)return
  this.closed=true
  this.signal.removeEventListener('abort',this.close)
  this.renderer.domElement.remove()
  this.current?.dispose()
  this.plate.material.dispose()
  this.plate.geometry.dispose()
  this.sun.dispose()
  this.assets.dispose()
  this.renderer.dispose()
  if(!this.renderer.getContext().isContextLost())this.renderer.forceContextLoss()
 }
}
