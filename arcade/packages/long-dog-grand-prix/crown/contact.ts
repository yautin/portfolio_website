import {clamp,smooth} from '../../platform/math'
import {cars} from './drive'
import {canopy,courtLedges,lane,ledges,mod,ribbon,spillway,type Kingdom} from './course'
import type {Frame} from './display'

/**
 * The collision radius describes the wheels. The rounded bodywork, a
 * leaning rider and a turned fork extend farther than that. Square up
 * along a parapet and take up that overhang on the road side of the tyre.
 * Return a render pose so the camera, tyre marks and body stay together.
 * Never adjust the recorded trajectory, checkpoint sensor or item hits.
 */
export function railPose(c:Kingdom,p:Frame,family:number):Frame{
 if(p.plunge>0||p.flight>=.25||Math.abs(p.y-p.ground)>=1.2)return p
 const s=mod(p.s,c.length),point=c.at(s),d=lane(point,p.x,p.z)
 const via=p.route?c.fork(s):undefined
 const {lo,hi}=c.bounds(point,via)
 const side=hi-d<d-lo?1:-1
 let gap=(side>0?hi-d:d-lo)+(via?.41:.78)-cars[family].width
 if(gap>=2.28)return p
 // Where the wall opens out, the hedge is the contact surface. Blend
 // the two collision margins over the first metre of grass.
 const verge=via?0:c.grass(s,side)
 gap+=verge-.2*smooth(0,1,verge)
 if(gap<=-.86)return p
 const reach=1.56+.72*Math.abs(Math.sin(p.heading-point.yaw))
 if(gap>=reach)return p
 // Taper out the last post at open ledges and the spillway.
 const edge=c.edge(s,side,via)
 let runoff=0
 if(edge!=='grass'&&edge!=='rail'){
  const range=via?(via===canopy?spillway:courtLedges):ledges.find(([a,b,k])=>k===side&&s>=a&&s<b)
  if(!range)return p
  runoff=Math.min(s-range[0],range[1]-s)
 }
 if(runoff>=4)return p
 const near=smooth(reach,.015,gap)*smooth(-.86,-.16,gap)*smooth(4,0,runoff)
  *smooth(.25,0,p.flight)*smooth(1.2,.18,p.y-p.ground)
 const bike=family===1
 let tangent=point.yaw
 if(via){
  const a=c.at(s-.4),b=c.at(s+.4)
  const slope=(ribbon(b,via).d-ribbon(a,via).d)/.8
  tangent+=Math.atan2(slope,Math.max(.32,1-point.curve*d))
 }
 // Align with the direction of travel first. A hard drift can point
 // the fork across 90 degrees even as the chassis is moving forward.
 // The wall can redirect the heading one tick before the body. Ease
 // that larger angle too, with no discontinuity during a full item spin.
 const aim=p.heading-tangent,slip=p.yaw-p.heading
 const align=.93*Math.sin(aim)*clamp(4*Math.cos(aim),-1,1)
 const drift=Math.sin(slip)*(1.27-.35*Math.cos(slip))
 const yaw=p.yaw-(align+drift)*near
 const lean=bike?p.lean-side*Math.max(0,p.lean*side+.315)*near:p.lean
 // Metres of bodywork beyond the handling envelope, measured at the
 // post caps with all seven riders. A skew wheel needs more room.
 const inset=(bike?.605:family===2?.46:.64)+.67*Math.abs(Math.sin(yaw-tangent))
 const move=-side*clamp(inset*near,0,.9)
 const rise=c.surface(point,d+move,via)-c.surface(point,d,via)
 return {...p,x:p.x+Math.cos(point.yaw)*move,z:p.z+Math.sin(point.yaw)*move,
  y:p.y+rise,ground:p.ground+rise,yaw,lean}
}
