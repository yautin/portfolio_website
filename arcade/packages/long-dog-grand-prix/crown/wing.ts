import * as T from 'three'
import {clamp,smooth} from '../../platform/math'
import {machines} from './fleet'

// A record rotates around the inclined spindle on Firefly's deck.
const spindle=new T.Vector3(-Math.sin(.351)*Math.cos(.381),Math.cos(.351)*Math.cos(.381),Math.sin(.381)).normalize()

type Wing={
 wing:T.Object3D
 leaf:T.Object3D
 charm:T.Object3D
 tip:T.Object3D
 socket:T.Vector3
 side:number
}

/** One authored half in the compressed hangar. Both halves share the original
 * geometry and the vehicle's material. Each gets its own hinge and wingtip
 * so the outside wing can stay open beside a wall or another driver. */
export class Glider{
 readonly group=new T.Group()
 readonly wings:Wing[]
 readonly clearance=[0,0]
 private readonly key:typeof machines[number]['key']
 constructor(source:T.Group,vehicle:number,paint:T.Material,ghost=false){
  const key=this.key=machines[vehicle].key
  const master=source.getObjectByName(key+'Wing')
  if(!master)throw Error('Missing glider for '+key)
  this.group.visible=false
  this.wings=[-1,1].map(side=>{
   const wing=master.clone()
   const child=(suffix:string)=>{
    const obj=wing.getObjectByName(key+suffix)
    if(!obj)throw Error('Missing '+key+suffix)
    return obj
   }
   const socket=wing.position.clone()
   socket.x*=side
   wing.traverse(part=>{
    if(part instanceof T.Mesh){
     part.material=paint
     part.castShadow=!ghost
     part.receiveShadow=true
    }
   })
   this.group.add(wing)
   return {wing,side,socket,leaf:child('Leaf'),charm:child('Charm'),tip:child('Trail')}
  })
 }
 fly(open:number,lean:number,time:number,body:T.Group,quiet=false){
  this.group.visible=open>.02
  if(!this.group.visible)return
  // Sample the 60 Hz deployment channel, including when the film is scrubbed
  // backwards. No animation state or free-running timers survive a restart.
  const pull=1-clamp(open)
  const travel=1-pull*pull*pull
  const stowed=1-smooth(.125,.944,open)
  const t=quiet?0:time
  const lift=quiet?0:Math.sin(t*5.3)
  for(let i=0;i<2;i++){
   const {wing,leaf,charm,socket,side}=this.wings[i]
   const fold=clamp(this.clearance[i],0,1.41)
   const bank=side*lean
   // The pivot follows the kart's actual suspension. Airflow, rather than
   // the full motorcycle lean, determines the orientation of the wing.
   wing.position.copy(socket).applyQuaternion(body.quaternion).add(body.position)
   wing.scale.set(side*travel*(1-.545*fold),travel,travel)
   let sweep=.86*pull,dihedral=.022*lift
   switch(this.key){
    case 'colomba':
     // The second wing drops out from under the first, then the props bite.
     leaf.rotation.z=.122*stowed
     charm.rotation.z=side*t*22
     dihedral-=.38*pull
     sweep+=.224*fold
     break
    case 'firefly':
     // Unfold the turntable at the break in the lightning bolt.
     leaf.rotation.y=-1.2*stowed
     charm.quaternion.setFromAxisAngle(spindle,t*4.5)
     sweep+=.292*stowed+.162*travel
     break
    case 'bramble':
     // The jib swings out after the mainsail fills. The pennant lags it.
     leaf.rotation.y=-.712*stowed
     charm.rotation.y=.22*Math.sin(t*9.3)-.22*bank
     charm.rotation.z=.126*Math.sin(t*12.1)
     dihedral-=.461*pull+.131*fold
     break
    case 'orbit':
     // Drop the stabiliser and let the little moon orbit the nacelle.
     leaf.rotation.z=.491*stowed
     charm.rotation.z=t*2.56
     sweep=1.34*pull
     dihedral-=.098*stowed
     break
    case 'dingding':
     // An awning unrolls beneath the glazed roof. The lantern stays upright.
     leaf.scale.y=1-.857*stowed
     charm.rotation.z=.396*bank+.096*lift
     charm.rotation.x=.145*Math.sin(t*3.68)+.541*stowed
     dihedral+=.201*stowed
     break
    case 'kage':
     // Spread the pleats around the fan pin. The tassel rides the last rib.
     leaf.rotation.y=.508*stowed
     leaf.rotation.z=.413*stowed
     charm.rotation.z=.358*bank+.141*lift-.354*stowed
     charm.rotation.x=.163*Math.sin(t*6.74)
     sweep=.697*pull
     dihedral+=.26*stowed
     break
    case 'shortcake':
     // The heart wafers beat in counterpoint, with a separate candy tip.
     leaf.rotation.z=.473*stowed-.092*lift
     charm.rotation.z=.107*Math.sin(t*5.3-.49)
     dihedral+=.43*stowed+.047*lift
     sweep=.514*pull
     break
   }
   wing.rotation.set(-.049*bank,-side*(sweep+.297*fold),side*(dihedral-.084*bank+.182*fold),'XZY')
  }
 }
}
