import {Vector3} from 'three'
import {clamp,mix,smooth} from '../../platform/math'
import {mod} from './course'
import type {Display,Frame} from './display'
import {Brush,type Pen} from './effects'
import {lookAtCamera} from './showroom-gaze'
import {salute} from './salute'

const {sin,cos,abs,PI}=Math
const foil=[0xff2057,0xffda2e,0x28d8ff,0xfff8ef,0xffac17]
const scrap=new Vector3()

// Confetti cannons on both verges. Let the foil fall behind the pack,
// with an open corridor for the front camera and the driver's face.
function streamers(pen:Pen,d:Frame,t:number,low:boolean){
 const dx=cos(d.heading),dz=sin(d.heading)
 for(let i=0;i<(low?74:148);i++){
  const side=i%2?1:-1,a=i*1.719
  const age=t-mod(i*.797,4.46)+.87
  if(age<0||age>2.58)continue
  const high=4.813+1.35*sin(a)
  const y=1.31+age*(high-2.67*age)
  if(y<0)continue
  const back=1.6+mod(.65*i,9)+age*1.41
  const sideway=side*(5.83-(3.13+.8*cos(a))*age+.41*cos(a+age*3.14))
  scrap.z=d.z+back*dx+sideway*dz
  scrap.x=d.x+sideway*dx-back*dz
  scrap.y=d.ground+y-back*d.tilt
  const opacity=clamp(y*1.48)*smooth(2.54,1.63,age)
  const glint=i%11===1
  pen.mark(scrap,foil[i%foil.length],opacity,glint?.18:.049+.034*sin(a+t),
   glint?.24:.13*abs(cos(a+t*5)),glint?Brush.Star:Brush.Dash,a+age*3.7)
 }
}

// A cut to a second tracking camera avoids a fast 180° spin over the
// kart. The actual autopilot animation continues through both shots.
export function victory(stage:Display,frames:Frame[],t:number,origin:number,place:number){
 const {camera:cam,cars,reduce,low,effects}=stage
 const me=frames[0],hero=cars[0],time=origin+t
 const portrait=cam.aspect<1.08
 const pack=t<.72&&!reduce
 const enter=reduce?1:smooth(.013,.553,t)
 const h=stage.renderer.domElement.clientHeight
 const x=portrait?.5:cam.aspect<1.32?.749:.729
 const y=portrait?h<686?.179:.203:h<452?.426:.503
 stage.tokens.group.visible=false
 if(stage.phantom)stage.phantom.root.visible=false
 if(pack){
  stage.chase(me,time)
  stage.compose(cam.fov,mix(.5,x,enter),mix(.548,y,enter))
 }else{
  // Make room for the first reaction, then follow the front wheel into
  // the bend. Keep the driver on the same side of the classification.
  const close=reduce?0:smooth(3.67,1.88,t)
  const wide=reduce?0:smooth(3.08,6.44,t)*smooth(11.08,7.85,t)
  const approach=reduce?.24:.215+.51*wide+.102*sin(t*1.16)
  const angle=me.heading+approach
  const tall=hero.character===2,bike=hero.family===1
  const level=(tall?1.391:1.236)+(hero.family?.097:0)+close*.263
  const span=(tall?4.79:4.27)+(hero.family?.142:0)-1.31*close+.271*wide
  const room=portrait?Math.max((span+.51*close)/(y*1.92),(bike?3.87:4.42)/cam.aspect):
   Math.max(span*(h<452?1.17:1),(bike?4.58:4.91)/cam.aspect)
  const dist=6.61+.54*wide-.49*close
  const pitch=reduce?.17:.148-.049*close+.024*sin(t*1.37)
  cam.position.set(me.x+sin(angle)*dist,me.y+level+dist*(pitch+.38*me.tilt),me.z-cos(angle)*dist)
  cam.lookAt(me.x,me.y+level,me.z)
  stage.angle=angle+PI
  stage.compose(360/PI*Math.atan(room/(2*dist)),x,y)
 }
 cam.updateWorldMatrix(true,false)
 for(let i=0;i<cars.length;i++){
  const car=cars[i],f=frames[i]
  // A following driver should never pass through the tracking lens.
  const gap=f.s-me.s
  car.root.visible=!i||abs(gap)<59&&(pack?gap>-.8:gap<-.93||gap>10)&&Math.hypot(f.x-me.x,f.z-me.z)>2.59
  if(car.root.visible)car.pose(f,time,reduce)
 }
 if(!pack){
  salute(hero,t,place,reduce)
  hero.bones.Head.updateWorldMatrix(true,false)
  lookAtCamera(hero,cam)
 }
 if(pack)effects.draw(frames,time,low,false,cars)
 else{
  if(place<=3&&!reduce)streamers(effects.pen,me,t-.73,low)
  effects.pen.send()
 }
 stage.paint(time,me.s,false,-mod(me.s,stage.course.length))
}
