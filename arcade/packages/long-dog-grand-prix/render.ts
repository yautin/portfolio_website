import * as T from 'three'
import {Studio,Batch,lemon,cream} from './vinyl'
import {kart} from './kart'
import {mix} from '../platform/math'
import type {View} from '../platform/types'
import {World,pose} from './world'
import {mod} from './track'
import type {Race,Pose} from './race'
import {nocturne} from './biomes'
export type Shot='menu'|'play'|'portrait'|'photo'
export class Display{
 kit=new Studio()
 scene=new T.Scene()
 camera=new T.PerspectiveCamera(56,1,.14,1650)
 canvas=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 sun=new T.DirectionalLight('#fff1ce',2.5)
 batch=new Batch(this.kit,true)
 world:World
 target=new T.Vector3()
 last=-100
 reduce=false
 low=false
 ghost?:Batch
 ghostBreed=0
 constructor(host:HTMLElement,r:Race){
  this.world=new World(this.scene,r.course,this.kit)
  const night=nocturne(r.course.id)
  const fill=new T.HemisphereLight(night?'#ccd7ff':'#fffaff',night?'#ffabca':'#ffdbd1',night?1.21:1.67)
  if(night){this.sun.color.set('#ffe4db');this.sun.intensity=1.78}
  this.scene.add(this.batch,this.sun,this.sun.target,fill)
  this.sun.castShadow=true;this.sun.shadow.mapSize.set(1280,1280)
  Object.assign(this.sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:.1,far:130})
  this.sun.shadow.camera.updateProjectionMatrix()
  this.sun.shadow.bias=-.00039;this.sun.shadow.normalBias=.037
  this.canvas.shadowMap.type=T.PCFShadowMap
  this.canvas.domElement.style.cssText='width:100%;height:100%;display:block'
  host.appendChild(this.canvas.domElement)
 }
 resize(v:View){
  this.camera.aspect=v.width/v.height
  this.reduce=v.reduce;this.low=v.low
  this.canvas.setPixelRatio(Math.min(1.6,v.ratio))
  this.canvas.setSize(v.width,v.height,false)
  this.canvas.shadowMap.enabled=!v.low
  this.last=-100
 }
 render(r:Race,field:Pose[],t:number,shot:Shot='play',breed=r.me.breed,ghost?:Pose){
  const c=r.course,d=field[0],b=this.batch,cam=this.camera,menu=shot==='menu'||shot==='portrait'
  const dt=t-this.last,k=this.last<0||dt>.15||dt<0||shot!=='play'?1:1-Math.exp(-dt*11)
  this.last=t;b.reset()
  const phone=cam.aspect<=1
  const front=c.at(d.s,d.x)
  const angle=front.angle+d.slipAngle*.56
  const length=(phone?17.4:16.57)+(this.reduce?0:d.boost?1.28:0)
  const ground=c.at(d.s-length).y
  const camY=Math.max(ground+6.9,front.y+8.27)+d.y*.62
  const eye=new T.Vector3(front.x-Math.sin(angle)*length,camY,front.z+Math.cos(angle)*length)
  // Keep the eye over the drivable ribbon during counter-steer.
  const rail=c.at(d.s-length)
  const nx=Math.cos(rail.angle),nz=Math.sin(rail.angle)
  const outside=(eye.x-rail.x)*nx+(eye.z-rail.z)*nz
  const excess=Math.sign(outside)*Math.max(0,Math.abs(outside)-c.width(d.s-length)+3.1)
  eye.x-=excess*nx;eye.z-=excess*nz
  const focal=c.at(d.s+13,d.x*.87)
  const aim=new T.Vector3(focal.x+Math.cos(angle)*d.slipAngle*5,front.y*.38+focal.y*.62+2.46+d.y*.48,focal.z+Math.sin(angle)*d.slipAngle*5)
  let fov=(phone?70:54)+(!this.reduce&&d.boost?4:0)
  if(menu){
   const cover=shot==='portrait',a=front.angle+.71+(this.reduce?0:.066*Math.sin(t*.72))
   const compact=phone&&this.canvas.domElement.clientHeight<685
   const z=cover?5.56:compact?12.5:phone?9.8:6.82
   const x=phone||cover?0:1.33
   eye.set(front.x+z*Math.sin(a),front.y+(cover?2.68:3.05),front.z-z*Math.cos(a))
   aim.set(front.x+x*Math.cos(a),front.y+(cover?.55:compact?-.87:phone?.41:1.22),front.z+x*Math.sin(a))
   fov=cover?56:phone?58:40
  }else if(shot==='photo'){
   const v=c.at(0,(r.me.x>0?1:-1)*17)
   eye.set(v.x,v.y+7.8,v.z)
   const p=c.at(0,r.me.x*.57)
   aim.set(p.x,p.y+1.15,p.z);fov=phone?46:28
  }
  cam.position.lerp(eye,k);this.target.lerp(aim,k)
  cam.fov=mix(cam.fov,fov,k);cam.near=shot==='photo'?7.2:menu?.14:9.25
  cam.lookAt(this.target);cam.updateProjectionMatrix()
  this.sun.target.position.copy(this.target)
  this.sun.position.copy(this.target).add(new T.Vector3(36,52,17))
  this.world.update(b,r,d.s,t,cam,this.low,this.reduce)
  const draw=(pool:Batch,p:Pose,i:number,id:number)=>{
   const local=mod(p.s,c.length)
   const ramp=c.ramps.find(([s,x,w])=>local>=s-10&&local<=s+6&&Math.abs(p.x-x)<w)
   const y=p.y+(ramp?Math.max(0,Math.min(1.47+(local-ramp[0])*.15,1.47-(local-ramp[0])*.25)):0)
   const pitch=Math.atan2(c.at(p.s+1).y-c.at(p.s-1).y,2)
   pose(pool,c,p.s,p.x,0,p.heading+.38*p.lean,pitch+(p.y?.115:0))
   kart(pool,{...p,y},id,i,t,menu,menu&&r.me.finish>0&&r.place===1,Math.abs(p.s-d.s)<39)
   if(i!==0||this.reduce||pool!==this.batch||shot!=='play')return
   if(p.carving||p.boost||p.skid||p.land){
    const power=p.boost?1:p.banked
    for(const m of [-1,1])for(let j=0;j<(this.low?6:12);j++){
     const u=(t*2.55+j*.087)%1
     pose(pool,c,p.s,p.x,.19+y,p.slipAngle,pitch)
     const hot=p.boost||power>.72
     const color=p.skid?'#ff6950':hot?lemon:'#57ecff'
     pool.part('round',j%4?color:cream,m*(.9+u*.64)+u*u*p.steer,u*.26*(j%3),1+u*(3.4+power*3.25),.129*(1-u*.6),.108,p.boost?1.36:.19+u*.3)
    }
   }
  }
  for(const [i,p] of field.entries()){
   if(i&&(menu||Math.abs(p.s-d.s)>164||shot==='play'&&(p.s<d.s-3.5||p.s<d.s-1.1&&Math.abs(p.x-d.x)<3.25)))continue
   draw(b,p,i,i?r.field[i].breed:breed)
  }
  if(ghost&&!this.ghost){
   const kit=new Studio()
   kit.gloss.transparent=true;kit.gloss.depthWrite=false;kit.gloss.opacity=.24;kit.gloss.color.set('#85e9ff')
   this.ghost=new Batch(kit,true);this.scene.add(this.ghost)
  }
  if(this.ghost){
   const g=this.ghost;g.visible=!!ghost&&Math.abs(ghost.s-d.s)<70
   if(ghost&&g.visible){g.reset();draw(g,ghost,0,this.ghostBreed);g.flush()}
  }
  b.flush();this.canvas.render(this.scene,cam)
 }
 dispose(){
  this.ghost?.dispose();this.ghost?.kit.dispose()
  this.world.dispose();this.sun.shadow.dispose()
  this.batch.dispose();this.kit.dispose();this.scene.clear()
  this.canvas.dispose();this.canvas.forceContextLoss();this.canvas.domElement.remove()
 }
}
