import type {Vector2} from 'three'
import {smooth} from '../../platform/math'
import {expression} from './expression'
import type {Rider} from './stable'

const tilt=[.038,-.056,-.025,.031,.014,-.047,.033]

// Two slightly different gaps between blinks. Lids close together quickly,
// pause for a frame, then take a little longer to open.
function openness(time:number,i:number){
 const phase=time%(8.71+.09*i)-1.54-.187*i
 const t=phase<2?phase:phase-(3.81-.072*i)
 return t<0?smooth(0,-.068,t):smooth(.038,.158,t)
}

// Retain the old bike pose for a cached GLB with the unswept bars.
function cockpit({vehicle,wheel,bones:{Grip}}:Rider){
 if(wheel.userData.grip)return
 if(vehicle===1)wheel.position.z=-.427
 else if(vehicle===5){
  // Drop the bars behind Kage's swept fairing about the steering axis.
  wheel.position.set(0,.901,-.369)
  wheel.rotation.set(.69,wheel.rotation.y,0,'YXZ')
  Grip.rotation.set(.69,0,Grip.rotation.z,'ZXY')
 }else return
 Grip.position.set(wheel.position.x,-wheel.position.z,wheel.position.y)
}

/** Keep the hands on the steering rig. The head faces the lens in the
 * three-quarter view and turns forward as the glider comes into view. */
export function seated(rig:Rider,time:number,reduce:boolean,lift:number,lids:Vector2){
 cockpit(rig)
 const {Spine,Head,EarL,EarR}=rig.bones
 const i=rig.character
 Spine.position.z=.42+(reduce?0:.0018*Math.sin(time*1.47+i))
 Spine.rotation.set(0,0,0)
 Head.rotation.set(.068,tilt[i],.44-.36*lift,'ZXY')
 EarL.rotation.set(0,0,0)
 EarR.rotation.set(0,0,0)
 lids.setScalar(reduce?1:openness(time,i))
 expression(rig,.4,0)
}
