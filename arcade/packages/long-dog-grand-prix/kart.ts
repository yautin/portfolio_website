import * as T from 'three'
import {type Batch,cream,ink,lemon,red,pi} from './vinyl'
import {driver} from './driver'
import {dogs} from './grid'
import {clamp} from '../platform/math'
const rubber='#252239',steel='#576080',alloy='#b9cce2',jets='#fff3ac'
const trims=['#00afec','#ff474e','#f59816','#8d54ec','#13ba82','#f66099']
const rotate=new T.Matrix4()
export interface Chassis{
 v:number;s:number;y:number;steer:number;lean:number;pass:number;land:number;boost:number;shield:boolean;stun:number;duck:number;chase:number
}
export function kart(b:Batch,d:Chassis,breed:number,index:number,t:number,hero=false,win=false,detail=true){
 const f=b.part.bind(b),body=b.basis.clone()
 const [,,fur,,paws,color]=dogs[breed]
 const paint=index?trims[index]:color
 const bob=.026*Math.sin(t*19+index)*clamp(d.v/23)
 const spring=bob-.115*d.land/14
 const airborne=clamp(d.y*.94)
 const lean=d.lean,turn=d.steer
 const rush=clamp(d.boost/45),wave=win?.5+.5*Math.sin(t*9):0
 const seat=.97+spring
 // Underslung frame, twin side pods, shark nose and padded coaming.
 b.blob(0,.05,3.72,4.91,.047)
 b.basis.multiply(rotate.makeTranslation(0,d.y,0))
 const axle=b.basis.clone()
 f('loaf',rubber,0,.263,0,1.57,.24,2.49)
 for(const m of [-1,1]){
  f('tin',steel,0,.358,m*.887,.145,1.94,.145,0,0,pi/2)
  for(const side of [-1,1]){
   const rear=m>0,rad=rear?.398:.346,x=side*(rear?.923:.871),z=.885*m
   b.basis.copy(axle).multiply(rotate.makeTranslation(x,rad,z)).multiply(rotate.makeRotationY(rear?0:-turn*.47))
   f('tin',rubber,0,0,0,2*rad,.42,2*rad,0,0,pi/2)
   f('ring',rubber,side*.178,0,0,rad*2,rad*2,.91,0,pi/2)
   f('tin',alloy,side*.21,0,0,rad*1.35,.11,rad*1.35,0,0,pi/2)
   f('tin',paint,side*.266,0,0,rad*1.12,.043,rad*1.12,0,0,pi/2)
   f('tin',lemon,side*.296,0,0,.178,.067,.178,0,0,pi/2)
   if(detail)for(let i=0;i<4;i++){
    const a=d.s/rad+i*pi/2
    f('small',cream,side*.29,.156*Math.sin(a),.156*Math.cos(a),.056)
    f('box','#443f50',0,.994*rad*Math.sin(a),.994*rad*Math.cos(a),.366,.071,.014,-a)
   }
  }
  b.basis.copy(axle)
 }
 b.basis.multiply(rotate.makeTranslation(0,spring,0)).multiply(rotate.makeRotationZ(lean*.089))
 f('loaf',paint,0,.547,.01,1.54,.535,2.45)
 f('loaf',cream,0,.563,.038,1.587,.132,2.49)
 f('pearl',paint,0,.67,-.96,1.41,.72,1.02)
 f('loaf',paint,0,.4,-1.373,1.98,.24,.412)
 f('loaf',cream,0,.446,-1.522,1.81,.109,.15)
 f('loaf',paint,0,.4,1.266,1.91,.27,.389)
 f('loaf',rubber,0,.55,1.336,1.33,.241,.214)
 f('pearl',cream,0,.737,-1.238,.562,.486,.495)
 f('pearl',paint,0,.748,-1.268,.461,.372,.471)
 f('pearl',cream,0,.762,-1.525,.09,.212,.025,0,0,-.15)
 f('loaf',ink,0,.744,.12,1.19,.3,1.488)
 f('loaf',rubber,0,seat,.591,1.21,.756,.48,-.23)
 const cockpit=b.basis.clone()
 for(const side of [-1,1]){
  f('loaf',paint,side*.819,.5,0,.455,.527,1.16)
  f('loaf',cream,side*1.044,.547,0,.066,.147,.91)
  f('loaf',paint,side*.836,.46,-1.347,.175,.392,.595)
  f('loaf',cream,side*.511,.682,-1.283,.323,.206,.231)
  f('tin',alloy,side*.503,.758,1.128,.269,.537,.269,pi/2)
  f('tin',rubber,side*.503,.757,1.41,.188,.06,.188,pi/2)
  if(d.boost)f('pearl',jets,side*.503,.758,1.42+.41*rush,.17,.17,(1.1+.25*Math.sin(t*60))*rush)
  f('loaf',steel,side*.49,.974,.978,.112,.625,.197,-.159)
  f('loaf',paint,side*.9,1.216,1.07,.148,.333,.575)
  f('loaf',red,side*.783,.558,1.32,.246,.168,.145)
 }
 f('loaf',paint,0,1.233,1.087,1.89,.139,.434,.174)
 f('loaf',cream,0,1.267,1.292,1.58,.056,.067)
 for(const m of [-1,0,1])f('box',cream,m*.13,1.297,1.09,.087,.037,.429,.15,-.29)
 f('ring',ink,.04*turn,1.126,-.584,.685,.685,.54,-.69,0,-turn*.52)
 f('pearl',paint,.113*lean,1.157,.025,1.016,1.073,.889,0,0,-lean*.34)
 f('tin',cream,.118*lean,1.247,.024,.993,.16,.87,0,0,-lean*.31)
 for(const side of [-1,1]){
  const lift=side===1?wave:0
  f('pearl',fur,.461*side+lean*.09,1.136+.35*lift,-.241,.367,.393,.685,.14+lift,-side*.3)
  f('pearl',paws,(.31+lift*.575)*side+lean*.08,1.177+side*turn*.139+.864*lift,-.493,.344,.312,.333)
 }
 const look=hero?.409+.13*Math.sin(t*2):turn*.285+lean*.243+(d.pass?.826:0)
 b.basis.copy(cockpit).multiply(rotate.makeTranslation(lean*.226,1.91+.038*Math.sin(t*4)+.108*wave,.064))
 b.basis.multiply(rotate.makeRotationY(-look)).multiply(rotate.makeRotationZ(-lean*.349-.077*turn+wave*.106))
 b.basis.multiply(rotate.makeRotationX(-.042-.112*airborne+.08*rush))
 driver(b,breed,index,paint,t,hero,d.pass,clamp(d.v/20),airborne)
 b.basis.copy(axle)
 if(d.shield)f('bubble',cream,0,1.268,0,3.92,4.23,4.42)
 if(d.chase)f('pearl','#c1ed3d',0,.87+.55*Math.abs(Math.sin(t*11)),-3.48,.712)
 if(d.duck)f('ring',lemon,0,.55,0,20*(1-d.duck/39),20*(1-d.duck/39),.6,pi/2)
 b.basis.copy(body)
}
