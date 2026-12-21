import {mix,smooth} from '../../platform/math'
import type {cast} from './fleet'

type Driver=typeof cast[number]
// Local +Y is forward, +Z is up. Gloves travel with the shoulders. A shoe
// belongs to the floor, so a shifting hip never pulls it off its mark.
type Body=[weight:number,rise:number,bank:number,turn:number,nod:number,tilt:number,forward:number,pitch:number,look:number]
export type Glove=[out:number,high:number,forward:number,pitch:number,spread:number]
export type Boot=[lift:number,forward:number,out:number]
const floor:Boot=[0,0,0]
const pose=(at:number,body:Body,left:Glove,right:Glove,footL=floor,footR=floor)=>
 ({at,body,left,right,footL,footR})
type Pose=ReturnType<typeof pose>
const channels=['body','left','right','footL','footR'] as const

const hip:Glove=[.411,.677,.222,-.91,-.17]
const down:Glove=[.504,.566,.087,-1.07,.44]
const hello:Glove=[.628,1.098,.162,1.09,1.16]
const wing:Glove=[.654,.947,.091,.128,1.32]
const high:Glove=[.586,1.159,.151,1.14,1.19]
const cheek:Glove=[.405,1.02,.392,1.16,-.31]
const heart:Glove=[.119,.864,.451,-.033,-.599]
const open:Glove=[.578,.832,.303,.191,.9]
const tuck:Glove=[.254,.745,.366,-.59,-.469]
const guard:Glove=[.241,.966,.462,.538,-.439]
const punch:Glove=[.475,.91,.421,.153,.287]
const flick:Glove=[.525,.754,.351,-.611,.513]
const flipper:Glove=[.636,1.028,.112,1.097,1.22]
const scoop:Glove=[.489,.776,.278,-.564,.51]
const bell:Glove=[.529,1.033,.352,.83,.395]
const clap:Glove=[.107,.933,.482,.356,-.682]
const oar:Glove=[.511,.718,.351,-.583,.31]
const curl:Glove=[.316,.933,.403,.59,-.18]
const skip:Boot=[.13,-.092,.087]
const march:Boot=[.13,.118,.05]
const jump:Boot=[.208,.037,.104]
const tuckUp:Boot=[.119,.127,.015]

// One flourish when a portrait is tapped. Give the silhouette a short
// hold for recognition. The continuous dance takes over on the recovery.
const greetings:Record<Driver,Pose[]>={
 Mochi:[
  pose(0,[0,0,0,.06,.06,.092,0,0,0],hello,hip),
  pose(.147,[.035,-.082,.032,.172,-.067,.018,-.034,-.104,-.07],curl,hip),
  pose(.355,[.105,.024,.091,-.171,.086,.092,.026,.069,.074],high,wing,skip),
  pose(.524,[.1,.009,.077,-.182,.056,.072,.023,.061,.073],hello,wing,skip),
  pose(.697,[.049,-.044,.029,-.132,.016,.031,.02,-.022,.051],open,flick),
  pose(1,[0,-.024,0,.056,.074,0,0,.028,0],wing,wing)
 ],
 Pip:[
  pose(0,[0,-.01,0,.131,.024,-.137,0,0,-.09],flick,hip),
  pose(.123,[-.058,-.092,-.047,-.184,-.113,-.081,-.047,-.093,.038],flick,scoop),
  pose(.35,[-.117,.011,-.083,.262,.091,-.119,.035,.067,-.117],hip,hello,floor,skip),
  pose(.528,[-.096,-.003,-.062,.249,.051,-.15,.033,.042,-.12],hip,wing,floor,skip),
  pose(.724,[-.041,-.061,-.036,.18,-.032,-.064,.016,-.06,-.052],hip,open),
  pose(1.05,[.025,-.029,.017,-.13,.037,.032,0,0,.052],flick,curl)
 ],
 Mallow:[
  pose(0,[0,0,0,-.025,.03,-.074,0,0,0],open,open),
  pose(.158,[0,-.104,0,.047,-.139,.045,-.036,-.101,-.023],tuck,tuck),
  pose(.341,[0,.146,.02,.011,.121,-.058,-.004,.066,-.018],high,high,jump,jump),
  pose(.535,[0,-.102,-.024,-.089,-.101,.001,.034,-.104,.041],down,down),
  pose(.695,[.021,.015,.032,-.122,.075,.071,.012,.046,.061],open,hello),
  pose(1.02,[0,-.013,0,.038,.051,.039,0,.017,0],wing,wing)
 ],
 Biscuit:[
  pose(0,[0,-.006,0,.091,.063,.083,0,0,-.046],bell,hip),
  pose(.145,[.018,.029,.021,.141,.076,.074,-.024,.071,-.056],open,hip),
  pose(.398,[.012,-.081,.021,-.171,-.216,.017,-.054,-.158,.052],curl,down),
  pose(.513,[.011,-.076,.018,-.164,-.199,.021,-.051,-.142,.053],curl,down),
  pose(.733,[-.082,.029,-.064,.135,.112,-.087,.039,.062,-.064],hello,hip,floor,march),
  pose(1.06,[0,-.033,0,.023,.037,0,0,0,0],flick,down)
 ],
 Sprout:[
  pose(0,[0,-.043,0,.136,.052,.021,0,-.031,-.089],guard,tuck),
  pose(.186,[.081,-.11,.067,-.32,-.094,.043,-.036,-.119,.123],hip,curl),
  pose(.385,[-.103,.012,-.088,.323,.055,-.075,.032,.057,-.174],guard,wing,floor,tuckUp),
  pose(.627,[-.109,.016,-.089,.303,.065,-.073,.031,.052,-.173],guard,wing,floor,tuckUp),
  pose(.816,[-.026,-.069,-.027,.178,-.054,-.042,-.019,-.049,-.064],guard,open),
  pose(1.1,[0,-.052,0,-.104,.031,0,0,-.032,.04],tuck,guard)
 ],
 Maple:[
  pose(0,[0,-.009,0,0,.047,-.104,0,0,0],heart,heart),
  pose(.199,[.036,-.082,.047,.175,-.058,.124,-.028,-.075,-.104],clap,clap),
  pose(.394,[.024,-.01,.035,.132,.019,.129,.028,.01,-.09],cheek,cheek),
  pose(.601,[-.096,.024,-.087,-.173,.108,-.073,.043,.073,.089],wing,high,floor,skip),
  pose(.755,[-.086,.006,-.074,-.171,.101,-.069,.031,.067,.092],wing,hello,floor,skip),
  pose(1.08,[0,-.012,0,.017,.058,.039,0,0,0],open,open)
 ],
 Bosun:[
  pose(0,[0,0,0,.026,.054,.079,0,0,0],hello,down),
  pose(.203,[-.047,-.091,-.043,-.262,-.079,.026,.048,-.129,.081],oar,oar),
  pose(.33,[.009,-.074,.014,-.168,-.017,.043,.031,-.079,.062],scoop,scoop),
  pose(.565,[.079,.023,.044,.173,.105,.083,-.03,.11,-.057],flipper,flipper,march),
  pose(.714,[.061,.009,.042,.164,.095,.077,-.027,.093,-.058],flipper,flipper,march),
  pose(.926,[0,-.046,0,.038,.027,.033,.032,-.048,-.014],open,open),
  pose(1.16,[0,-.017,0,.029,.065,.026,0,.02,0],oar,oar)
 ]
}

const {sin,cos,PI}=Math
// A continuous weight transfer carries one gesture. The arms can finish
// an arc after the knees have already started to rise. Works at any frame
// rate, and there is no global ease that stops every joint on a key.
function sweep(paw:Glove,a:Glove,b:Glove,t:number,arc=0){
 for(let j=0;j<5;j++)paw[j]=mix(a[j],b[j],t)
 paw[1]+=arc*4*t*(1-t)
}
function step(boot:Boot,t:number,height:number,lead:number,side:number){
 const lift=smooth(.48,1,t)
 boot[0]=lift*height
 boot[1]=lift*lead
 boot[2]=lift*side
}
function groove({body,left,right,footL,footR}:Pose,driver:Driver,b:number){
 const q=b*PI,downbeat=2*q
 const half=q*.5
 // Settle just after the downbeat. The rise happens sooner than the fall.
 const bend=.5+.5*cos(downbeat-.49+.19*sin(downbeat-.49))
 const clapBeat=.5+.5*cos(q-.218)
 const s=sin(half-.17),follow=sin(half-.57),front=sin(q-.16)
 const lift=sin(downbeat-1.43)
 const accent=sin(half*.5-.38)
 // Most of the cast stay planted. The entrance can include a step or a hop.
 for(let j=0;j<3;j++)footL[j]=footR[j]=0
 switch(driver){
  case 'Mochi':{
   // Bank like an airmail plane. Tuck on the dip, spread on the up-beat.
   const bank=sin(half-.25),wings=sin(half-.69)
   body[0]=.105*bank
   body[1]=.018-.111*bend
   body[2]=.095*follow
   body[3]=-.211*s
   body[4]=.045+.071*lift
   body[5]=.031*wings
   body[6]=.033*front
   body[7]=.024-.054*bend+.018*front
   body[8]=.073*follow
   const tuckIn=.191*(1+cos(downbeat-1.18))
   sweep(left,open,wing,1-tuckIn,.034)
   sweep(right,open,wing,1-tuckIn,.034)
   left[1]+=.143*wings;right[1]-=.143*wings
   left[3]+=.28*wings;right[3]-=.28*wings
   break
  }
  case 'Pip':{
   // The near paw slides across an imaginary record. The opposite paw
   // marks half-time at the waist. A short, late nod sells the backbeat.
   const cross=sin(q-.68),scratch=.5+.5*sin(q-.76+.32*sin(q-.48))
   body[0]=.086*s+.02*front
   body[1]=.009-.107*bend
   body[2]=.07*follow
   body[3]=.073+.16*front+.084*s
   body[4]=.044-.117*cos(downbeat-1.18)+.028*accent
   body[5]=-.068+.066*cross
   body[6]=.028*cross
   body[7]=-.052-.054*bend
   body[8]=-.092-.051*cross
   sweep(left,hip,down,.43+.38*follow,.012)
   sweep(right,tuck,punch,scratch,.047)
   right[1]+=.029*lift
   right[3]-=.14+.21*cross
   break
  }
  case 'Mallow':{
   // Slow lunar arcs. The tips of the ears and hands trail the landing.
   const float=.5-.5*cos(q-.52),sail=sin(half-.94)
   body[0]=.072*s
   body[1]=-.079+.108*float-.015*bend
   body[2]=.092*follow
   body[3]=.218*s
   body[4]=.041-.09*cos(q-1.07)
   body[5]=.069*sail
   body[6]=.032*front
   body[7]=.021-.074*(1-float)
   body[8]=-.036*follow
   const arc=.5-.5*cos(q-1.239)
   sweep(left,down,wing,arc,.061)
   sweep(right,down,wing,arc,.061)
   left[1]-=.079*sail;right[1]+=.079*sail
   break
  }
  case 'Biscuit':{
   // Two little marching steps. The ears land a fraction after the feet.
   const march=sin(q-.19),swing=sin(q-.64)
   body[0]=.092*march
   body[1]=.025-.104*bend
   body[2]=.049*swing
   body[3]=.257*march
   body[4]=.051+.059*lift
   body[5]=-.041*swing+.031*accent
   body[6]=.031*lift
   body[7]=-.022-.032*bend
   body[8]=-.119*swing
   sweep(left,down,curl,.5-.5*swing,.018)
   sweep(right,down,curl,.5+.5*swing,.018)
   step(footL,swing,.097,.101,.012)
   step(footR,-swing,.097,.101,.012)
   break
  }
  case 'Sprout':{
   // Side to side in a low guard. Turn the shoulder, then sweep the arm.
   const shift=Math.tanh(1.49*sin(half))*.99
   const block=Math.tanh(1.45*sin(half-.34))
   body[0]=.128*shift
   body[1]=-.059-.04*cos(q-.41)-.011*bend
   body[2]=.06*block
   body[3]=-.353*shift
   body[4]=.067+.043*front
   body[5]=-.027*follow
   body[6]=.047*front
   body[7]=-.093-.04*cos(q-.37)
   body[8]=.167*block-.041
   sweep(left,guard,wing,.5+.5*block,.133)
   sweep(right,guard,wing,.5-.5*block,.133)
   break
  }
  case 'Maple':{
   // Open the arms, then pat the mittens together. The brief contact
   // repeats on every second downbeat while the chef rocks independently.
   const pat=smooth(.08,.98,.5+.5*cos(q-.218+.26*sin(q-.218)))
   body[0]=.091*s
   body[1]=.017-.056*bend-.041*clapBeat
   body[2]=.082*follow
   body[3]=.186*follow
   body[4]=.062-.096*cos(q-.91)
   body[5]=.076*sin(half-.93)
   body[6]=.027*front
   body[7]=.051-.083*clapBeat
   body[8]=-.064*s
   sweep(left,open,clap,pat,.12)
   sweep(right,open,clap,pat,.12)
   left[1]-=.049*follow*(1-pat);right[1]+=.049*follow*(1-pat)
   break
  }
  case 'Bosun':{
   // The deck rolls slowly beneath a broad, grounded rowing stroke.
   const roll=sin(half-.28),pull=.5+.5*sin(q-.92)
   body[0]=.114*roll
   body[1]=.011-.091*clapBeat-.023*bend
   body[2]=.079*follow
   body[3]=-.254*roll
   body[4]=.024+.073*sin(q-1.15)
   body[5]=-.064*sin(half-.82)
   body[6]=.061*cos(q+.04)
   body[7]=-.111*cos(q-.05)
   body[8]=.079*follow
   sweep(left,scoop,flipper,pull,.05)
   sweep(right,scoop,flipper,pull,.05)
   left[1]+=.069*roll;right[1]-=.069*roll
   break
  }
 }
}

// Cubic Hermite slopes limited at a reversal. Besides preventing overshoot,
// this keeps hand arcs continuous at the shoulders and soles above the deck.
function tangent(u:number,v:number){
 return u*v<=0?0:2*u*v/(u+v)
}
function enter(out:Pose,keys:Pose[],age:number,blend:number,steps:number){
 let i=1
 while(i<keys.length-1&&keys[i].at<age)i++
 const a=keys[i-1],b=keys[i],prev=keys[i-2],next=keys[i+1]
 const span=b.at-a.at,t=Math.min(1,Math.max(0,(age-a.at)/span)),u=t*t*(3-2*t)
 for(const key of channels){
  const dst=out[key]
  for(let j=0;j<dst.length;j++){
   const x=a[key][j],y=b[key][j],v=(y-x)/span
   const before=prev?tangent((x-prev[key][j])/(a.at-prev.at),v):0
   const after=next?tangent(v,(next[key][j]-y)/(next.at-b.at)):0
   let n=x+(y-x)*u+span*t*(1-t)*(before*(1-t)-after*t)
   // A jump has speed at take-off and impact, not at the apex.
   if((key==='body'?j===1:(key==='footL'||key==='footR')&&j===0)){
    if(b.footL===jump)n=mix(x,y,1-(1-t)**2)
    if(a.footL===jump)n=mix(x,y,t*t)
   }
   dst[j]=mix(n,dst[j],key==='footL'||key==='footR'?steps:blend)
  }
 }
}

export class Dance{
 blend=0
 private from?:Pose
 readonly frame=pose(0,[0,0,0,0,0,0,0,0,0],[...hip],[...hip],[...floor],[...floor])
 settle(){this.from=undefined}
 restart(){
  const {body,left,right,footL,footR}=this.frame
  this.from=pose(0,[...body],[...left],[...right],[...footL],[...footR])
 }
 at(driver:Driver,age:number,beat:number){
  const f=this.frame,keys=greetings[driver]
  const blend=this.blend=smooth(keys[keys.length-3].at,keys.at(-1)!.at,age)
  groove(f,driver,beat%8)
  // The conductor can have the other knee raised on the music clock.
  // Land the greeting before handing either foot back to the march.
  const resume=driver==='Biscuit'?smooth(1.06,1.254,age):blend
  if(resume<1)enter(f,keys,age,blend,resume)
  const extra=driver==='Bosun'?.029:driver==='Maple'?.018:0
  if(extra){
   f.left[0]+=extra*smooth(.17,.46,f.left[0])
   f.right[0]+=extra*smooth(.17,.46,f.right[0])
  }
  if(this.from){
   // Approach the anticipation from the exact last onscreen pose. Blend
   // local wrist targets, so even a large change of heading keeps the cuffs.
   if(age>=.178)this.from=undefined
   else for(const key of channels){
    const track=f[key]
    for(let j=0;j<track.length;j++)track[j]=mix(this.from[key][j],track[j],smooth(0,.178,age))
   }
  }
  return f
 }
}
