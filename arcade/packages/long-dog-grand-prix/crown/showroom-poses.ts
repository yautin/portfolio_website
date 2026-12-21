import * as T from 'three'
import {fitSleeves} from './cuffs'
import {seated} from './showroom-seat'
import {mix,smooth} from '../../platform/math'
import {atRest,type Rider} from './stable'
import {cast} from './fleet'
import {expression,portrait} from './expression'
import {fitKnees,standUp} from './showroom-fit'
import {Dance,type Glove,type Boot} from './showroom-dances'

const {sin}=Math
const beat=(v:number,on:number,peak:number,end:number)=>smooth(on,peak,v)*smooth(end,peak,v)
const widths=[.205,.19,.19,.212,.247,.182,.229]
const strides=[.061,-.049,.023,.047,.092,-.018,.04]

// Reserve the wide-eyed reaction for a tap. A smaller smile rises and
// settles during the loop. The driver doesn't mouth every note of the song.
const accents=[.25,.204,.265,.116,.306,.497,.445]
function face(rig:Rider,age:number,b:number,blend:number,reduce:boolean){
 if(reduce){expression(rig,.54,0);return}
 const click=accents[rig.character]
 const pop=beat(age,click-.113,click,click+.171)
 const grin=beat(age,click-.011,click+.227,click+.687)
 const smile=.31+.21*sin(b*Math.PI*.5+rig.character)+.089*sin(b*Math.PI-1)
 expression(rig,mix(.39+.61*grin,smile,blend),.86*pop*(1-blend))
}

function glove(paw:T.Bone,spine:T.Bone,side:number,[out,high,forward,pitch,spread]:Glove){
 paw.position.set(side*out,forward,high-.357).applyQuaternion(spine.quaternion).add(spine.position)
 paw.rotation.set(pitch,0,-side*spread,'ZXY')
 paw.quaternion.premultiply(spine.quaternion)
}
function shoe(boot:T.Bone,i:number,side:number,[lift,forward,out]:Boot){
 // Let the sole clear the stand before the shoe moves sideways.
 const free=smooth(.004,.035,lift)
 out*=free
 forward*=free
 boot.position.set(side*(widths[i]+out),-.157-side*strides[i]+forward,.079+lift)
 // Turn the sole out on a side kick so the blended leg keeps its volume.
 const ankle=.025+.58*out+.619*smooth(.135,.232,out)
 boot.rotation.set(-.093+1.38*forward,-side*ankle,-side*(.058+1.2*out))
}

// A small blue edge light lifts dark silhouettes. Roll off bright enamel and
// pale fur before the framebuffer clips the highlights at portrait scale.
function soften(material:T.ShaderMaterial){
 const output='#include <colorspace_fragment>'
 material.fragmentShader=material.fragmentShader.replace(output,`
   vec3 c=gl_FragColor.rgb+vec3(.043,.146,.215)*smoothstep(.16,.9,-n.x+.29*n.y)*edge*edge;
   vec3 high=max(vec3(0.),c-.56);
   gl_FragColor.rgb=c-high+high/(1.+1.84*high);
   ${output}`)
}

/** A selection has its own costume clone. Leave the original driving rig,
 * inverse bind matrices, shared uniforms and all race geometry untouched. */
export class Poses{
 private readonly dance=new Dance()
 private reprise?:{lids:T.Vector2;acting:T.Vector3;angles:[T.Bone,T.Quaternion][]}
 private legs?:T.BufferGeometry
 private lids!:T.Vector2
 private gaze!:T.Vector2
 private motion=atRest()
 readonly shoes=new T.Vector4()
 constructor(readonly rig:Rider,readonly solo:boolean){
  soften(rig.mat)
  rig.pilot.traverse(node=>{
   if(node instanceof T.SkinnedMesh){
    if(solo)this.legs=standUp(node)
    soften(node.material)
    this.lids=node.material.uniforms.lids.value
    this.gaze=node.material.uniforms.gaze.value
   }
  })
  if(solo){
   // The rig's local axes are forward +Y, up +Z. Grip and Saddle are
   // independent roots, so a planted boot stays on its mark through a lean.
   const {Saddle,Grip,FootL,FootR,Tail}=rig.bones
   rig.pilot.position.z=-.157
   Saddle.position.set(0,0,0)
   Grip.position.set(0,0,0)
   FootL.scale.set(1.146,1.103,1)
   FootR.scale.copy(FootL.scale)
   // Drop the long tails below the raised gloves. Their roots sit farther
   // forward on a standing body than when curled around the bucket seat.
   const drop=[0,.197,0,.224,.152,0,0][rig.character]
   Tail.position.set(.87*drop,-.218,.414-drop)
   rig.bones.Silk.scale.setScalar(.857)
   rig.bones.Tip.scale.setScalar(.721)
  }else{
   if(rig.character===4&&rig.family===1)rig.bones.Tip.scale.setScalar(.792)
   const front=rig.wheels.find(w=>w.front)!.hub.position
   const rear=rig.rearAxle
   this.shoes.set(Math.abs(front.x),front.z,Math.abs(rear.x),rear.z)
   // The display deck has its own tyre contact with a clean cutoff at the rim.
   for(const child of rig.root.children)if(child instanceof T.Mesh)child.material.visible=false
  }
 }
 dispose(){this.legs?.dispose();this.rig.dispose()}
 repeat(){
  this.dance.restart()
  const {Head,EarL,EarR,Tail,Plume,Silk,Tip}=this.rig.bones
  this.reprise={lids:this.lids.clone(),acting:portrait(this.rig).uniforms.acting.value.clone(),
   angles:[Head,EarL,EarR,Tail,Plume,Silk,Tip].map(b=>[b,b.quaternion.clone()])}
 }
 stand(time:number,reduce:boolean,beatTime=time){
  const i=this.rig.character,name=cast[i]
  if(reduce&&this.reprise){this.reprise=undefined;this.dance.settle()}
  const age=reduce?0:time,b=reduce?0:beatTime*2
  const {Spine,Head,EarL,EarR,PawL,PawR,FootL,FootR,Tail,Plume,Silk,Tip}=this.rig.bones
  const {body,left,right,footL,footR}=this.dance.at(name,age,b)
  const [weight,rise,bank,turn,nod,tilt,forward,pitch,look]=body
  // A reaction belongs to the click. Crossfade the follow-through into
  // the music without restarting the bar as the player browses the cast.
  const blend=this.dance.blend
  const ripple=(rate:number,delay:number)=>reduce?0:
   mix(sin(age*2*rate-delay),sin(b*rate-delay),blend)
  const pulse=ripple(Math.PI*2,.94)
  const sway=ripple(Math.PI,.36)
  const lag=ripple(Math.PI*2,1.67)
  Spine.position.set(weight,-.17+forward,.357+rise)
  Spine.rotation.set(pitch,bank,turn)
  Head.rotation.set(nod+.012*lag,tilt+.008*sway,.193+look)
  // The riding rig normally puts gloves on a steering wheel. In a dance
  // they follow the shoulder through a twist, independently of the boots.
  glove(PawL,Spine,-1,left)
  glove(PawR,Spine,1,right)
  fitSleeves(this.rig.bones)
  shoe(FootL,i,-1,footL)
  shoe(FootR,i,1,footR)
  fitKnees(this.rig)
  this.shoes.set(FootL.position.x,-.223-FootL.position.y,FootR.position.x,-.223-FootR.position.y)

  const curl=i===1||i===3?.537:i===4?.413:0
  Tail.rotation.set(-.077+.071*lag+.295*curl,-curl+.35*bank,-.238+.135*sway-.33*turn)
  Plume.rotation.set(.091*lag-.295*curl,.331*curl,.17*ripple(Math.PI,1.23))
  Silk.rotation.set(.081+.087*lag,.124+.055*sway,.404-.43*turn)
  Tip.rotation.set(.373+.156*lag,.267-.051*pulse,.157*ripple(Math.PI,1.7))
  EarL.rotation.set(.065*lag,-.04*sway,0)
  EarR.rotation.set(.076*ripple(Math.PI*2,2.04),.04*sway,0)
  this.gaze.set(.023*sway+.029,.036+.023*pulse)
  face(this.rig,age,b,blend,reduce)
  const phase=(b+.57*i)%16
  const blink=beat(phase,3.92,4.077,4.294)+beat(phase,12.01,12.17,12.409)
  this.lids.setScalar(1-blend*blink)
  switch(name){
   case 'Mochi':
    this.lids.y*=1-beat(age,.188,.291,.461)
    EarR.rotation.y+=.103+.079*pulse
    EarL.rotation.y-=.049+.085*lag
    Tail.rotation.z+=.313*ripple(Math.PI*4,.75)
    break
   case 'Pip':
    this.lids.x*=1-beat(age,.213,.39,.62)
    EarR.rotation.y+=.15*beat(age,.075,.338,.79)+.092*lag
    Head.rotation.x+=.012*pulse
    break
   case 'Mallow':{
    const flare=1.98*Math.max(0,rise)+.042*lag
    EarL.rotation.y-=flare
    EarR.rotation.y+=flare
    EarL.rotation.x+=.128*sway
    EarR.rotation.x-=.117*sway
    this.lids.multiplyScalar(1-beat(age,.398,.491,.595))
    break
   }
   case 'Biscuit':
    this.lids.multiplyScalar(1-beat(age,.273,.432,.569))
    EarL.rotation.x-=.26*lag+.104*sway
    EarR.rotation.x-=.26*lag-.104*sway
    EarL.rotation.y+=.17*pulse
    EarR.rotation.y-=.17*pulse
    break
   case 'Sprout':
    this.lids.y*=1-beat(age,.39,.534,.692)
    Tip.rotation.z+=.37*turn
    EarL.rotation.y+=.29*turn
    EarR.rotation.y+=.29*turn
    break
   case 'Maple':
    this.lids.multiplyScalar(1-beat(age,.164,.319,.486))
    EarL.rotation.y+=.08*lag
    EarR.rotation.y-=.08*lag
    break
   case 'Bosun':
    this.lids.multiplyScalar(1-beat(age,.079,.193,.302))
    Head.rotation.x+=.027*sway
    break
  }
  if(this.reprise){
   const t=smooth(.178,0,age)
   this.lids.lerp(this.reprise.lids,t)
   portrait(this.rig).uniforms.acting.value.lerp(this.reprise.acting,t)
   for(const [bone,q] of this.reprise.angles)bone.quaternion.slerp(q,t)
   if(age>=.178)this.reprise=undefined
  }
 }
 ride(time:number,reduce:boolean,travel:number,lift:number){
  const t=reduce?0:time,p=this.motion
  p.flight=travel
  p.steer=.27*(1-lift)
  p.lean=.042*(1-lift)
  p.y=.472*lift
  p.tilt=.089*lift
  p.bank=-.064*lift
  // Wind animates a deployed glider without moving the parked driver.
  this.rig.pose(p,0,reduce)
  if(travel>.02&&!reduce)this.rig.kite.fly(travel,p.lean,t,this.rig.body)
  seated(this.rig,t,reduce,lift,this.lids)
  fitSleeves(this.rig.bones)
 }
}
