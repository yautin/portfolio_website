import * as T from 'three'
import {mix,smooth} from '../../platform/math'
import {fitSleeves} from './cuffs'
import {cast} from './fleet'
import {expression,portrait} from './expression'
import type {Rider} from './stable'

// A hand stays on the actual steering bone until the driver picks it up.
// Free hands use the shoulder's moving frame, Z up and Y towards the lens.
type Hand=readonly [out:number,up:number,ahead:number,pitch:number,spread:number]|null
const wheel=null
const wave:Hand=[.59,.714,.16,1.17,1.18]
const fly:Hand=[.659,.568,.117,.31,1.36]
const cheer:Hand=[.553,.819,.152,1.203,1.12]
const saluteCap:Hand=[.479,.754,.296,1.16,.482]
const headphones:Hand=[.551,.779,.244,1.21,.267]
const reach:Hand=[.536,.637,.229,.39,.754]
const ear:Hand=[.515,.746,.301,1.13,-.114]
const rewind:Hand=[.488,.568,.148,-.014,-.17]
// The inside mitten crosses the chest. Swap the pair between claps so
// they meet just beside the steering wheel instead of behind its rim.
const clapIn:Hand=[-.149,.622,.231,.428,-1.132]
const clapOut:Hand=[.353,.698,.329,.597,-.384]
const tuck:Hand=[.581,.486,.142,.381,-.559]
const guard:Hand=[.494,.718,.174,.643,-.281]
const strike:Hand=[.502,.715,.395,.492,.438]
const fist:Hand=[.527,.744,.288,.989,.297]
const haul:Hand=[.666,.647,.151,-.187,.411]

type Mark=readonly [at:number,rise:number,bank:number,turn:number,nod:number,tilt:number,left:Hand,right:Hand,joy:number,surprise:number]
const driving:Mark=[0,0,0,0,0,0,wheel,wheel,0,0]
// Each strip starts with a reaction to crossing the line, then plays to
// the camera as it comes around the front. End on an open-eyed photograph.
const strips:Record<typeof cast[number],readonly Mark[]>={
 Mochi:[
  // Tip the goggles and roll the wings through two steep banks.
  driving,
  [.58,.034,.057,-.12,.11,.046,wheel,wheel,.1,.74],
  [1.26,-.042,-.051,.107,-.129,-.093,wheel,saluteCap,.31,.04],
  [1.67,.06,-.127,.097,.114,-.119,fly,cheer,.94,.34],
  [2.13,.038,-.118,.022,.08,-.065,fly,wave,1,.06],
  [2.63,.015,.019,-.076,.029,-.03,fly,fly,.76,.07],
  [3.18,.054,.151,-.148,.104,.128,cheer,fly,.97,.26],
  [3.82,.01,.094,-.08,.054,.081,wave,fly,1,.04],
  [4.49,-.059,-.021,.107,-.133,-.114,wheel,wheel,.27,.57],
  [4.96,.062,-.128,.052,.127,-.126,wheel,cheer,.87,.51],
  [5.29,.028,-.096,.092,.068,-.122,wheel,saluteCap,.93,.2],
  [5.69,.048,-.139,.151,.091,-.127,wheel,wave,1,0],
  [6.11,.021,-.073,.122,.036,.023,wheel,saluteCap,.82,.081],
  [6.59,.042,-.13,.138,.103,-.07,wheel,cheer,.97,.32],
  [7.4,-.029,.034,.004,-.048,.096,wheel,reach,.51,.26],
  [8.05,.046,.13,-.172,.11,.103,fly,fly,.92,.15],
  [8.95,.06,-.156,.17,.119,-.124,fly,cheer,.98,.39],
  [9.78,-.026,.058,-.089,-.042,.08,fly,fly,.7,.07],
  [10.49,-.052,.012,.091,-.147,-.09,wheel,saluteCap,.42,.06],
  [10.94,.071,-.13,.11,.119,-.114,wheel,cheer,1,.36],
  [11.39,.039,-.094,.035,.068,-.096,wheel,wave,.92,.06]
 ],
 Pip:[
  // Cup a headphone, scratch the record, then trade ears on the drop.
  driving,
  [.61,-.036,.038,.06,-.13,.096,wheel,wheel,.12,.65],
  [1.19,.022,.089,-.195,.062,.089,rewind,headphones,.42,.38],
  [1.52,-.051,.073,.133,-.124,.169,reach,headphones,.34,.04],
  [1.82,.03,.134,-.182,.05,.163,rewind,headphones,.82,.15],
  [2.09,-.046,.104,.139,-.097,.038,reach,headphones,.63,.04],
  [2.47,.059,.067,-.137,.103,.127,cheer,headphones,.97,.51],
  [3.13,.012,.036,-.101,.041,.078,wave,headphones,.97,.07],
  [3.61,-.044,-.033,.123,-.122,-.029,reach,headphones,.61,.08],
  [4.05,.055,.063,-.152,.069,.11,cheer,wheel,1,.27],
  [4.77,.012,-.087,.119,.044,-.107,headphones,wheel,.83,.07],
  [5.18,-.052,-.112,-.157,-.134,-.116,headphones,rewind,.38,.12],
  [5.51,.018,-.136,.162,.068,-.18,headphones,reach,.55,.34],
  [5.79,-.03,-.072,-.131,-.086,-.087,headphones,rewind,.72,.04],
  [6.09,.031,-.126,.152,.043,-.16,headphones,reach,.87,.19],
  [6.54,.053,-.075,.104,.109,-.047,headphones,cheer,1,.32],
  [7.3,.005,-.079,.019,.063,-.142,headphones,fly,.91,.04],
  [8.07,-.041,.052,-.097,-.09,.144,wheel,headphones,.67,.05],
  [8.5,.043,.103,.121,.088,.114,reach,headphones,.6,.54],
  [8.89,-.031,.098,-.14,-.126,.083,rewind,headphones,.79,.02],
  [9.48,.046,.094,.082,.094,.126,wave,headphones,.98,.26],
  [10.24,-.052,-.03,.135,-.094,.007,wheel,wheel,.39,.16],
  [10.74,.052,-.085,.133,.092,-.125,headphones,cheer,.94,.38],
  [11.39,.024,-.097,.091,.046,-.136,headphones,fly,.97,.04]
 ],
 Mallow:[
  // Float out of a crouch, orbit the helmet and come in for a soft landing.
  driving,
  [.58,.021,.064,-.099,.102,-.094,wheel,wheel,.1,.73],
  [1.16,-.068,-.024,.063,-.147,.063,tuck,tuck,.21,.04],
  [1.76,.092,.033,.012,.167,-.029,cheer,cheer,.91,.59],
  [2.58,.061,-.082,.166,.106,-.116,fly,wave,.98,.16],
  [3.58,.037,.098,-.156,.079,.111,wave,fly,.94,.17],
  [4.56,-.052,.063,-.11,-.104,.104,ear,ear,.88,.02],
  [5.08,.036,-.114,.135,.079,-.149,ear,ear,.94,.13],
  [5.79,.013,-.014,.069,.094,-.067,tuck,tuck,.75,.04],
  [6.19,-.052,.116,-.138,-.11,.106,tuck,tuck,.53,.05],
  [6.81,.087,.083,-.14,.14,.031,cheer,wave,.81,.67],
  [7.68,.065,-.074,.108,.109,-.093,wave,cheer,.94,.25],
  [8.57,.021,.068,-.112,.043,.084,fly,fly,1,.05],
  [9.27,-.046,.021,.035,-.047,.119,wheel,wheel,.51,.16],
  [9.88,.016,-.078,.08,.065,-.144,ear,ear,.96,.07],
  [10.32,-.043,.042,.057,-.085,.011,tuck,tuck,.58,.08],
  [10.89,.091,.033,-.03,.139,.066,cheer,cheer,.97,.47],
  [11.4,.056,.048,-.047,.073,.08,wave,wave,.99,.08]
 ],
 Biscuit:[
  // Tug the overhead bell twice, doff the cap and bow to the passengers.
  driving,
  [.59,.052,-.032,-.148,.137,-.04,wheel,wheel,.11,.7],
  [1.36,.057,-.104,.012,.087,-.103,wheel,cheer,.75,.34],
  [1.63,-.051,-.043,.131,-.11,.052,wheel,fist,.54,.06],
  [1.95,.061,-.119,.016,.135,-.12,wheel,cheer,.67,.61],
  [2.21,-.046,-.057,.113,-.12,.04,wheel,fist,.95,.08],
  [2.75,.042,-.097,.139,.095,-.076,wheel,saluteCap,1,.04],
  [3.39,-.062,.07,-.151,-.214,.048,wheel,saluteCap,.68,.1],
  [3.98,.06,.097,-.107,.106,.161,wheel,fly,.94,.38],
  [4.72,.011,.027,-.026,.061,.061,wheel,wheel,.84,.04],
  [5.31,.061,.101,-.144,.115,.104,cheer,wheel,.68,.47],
  [5.64,-.046,.018,-.047,-.104,-.016,fist,wheel,.93,.05],
  [6.02,.062,.117,-.167,.114,.11,cheer,wheel,.73,.58],
  [6.39,-.04,.017,.032,-.104,-.063,fist,wheel,.91,.04],
  [7.01,.04,.124,-.138,.083,.107,wave,wheel,1,.09],
  [7.89,.014,.069,-.143,.037,.069,saluteCap,wheel,.72,.16],
  [8.52,-.059,-.06,.108,-.189,-.062,saluteCap,wheel,.6,.02],
  [9.11,.054,-.121,.167,.112,-.127,fly,wheel,.92,.42],
  [9.92,.003,.028,.062,.027,.053,wheel,wheel,.52,.08],
  [10.47,-.057,.044,-.069,-.184,.052,wheel,saluteCap,.69,.03],
  [10.92,.064,-.087,.129,.103,-.11,wheel,wave,1,.36],
  [11.38,.027,-.041,.058,.052,-.065,wheel,saluteCap,.94,.09]
 ],
 Sprout:[
  // Wind up a quick one-two, freeze in a crane block, then answer in reverse.
  driving,
  [.61,.021,.078,-.196,.094,.089,wheel,wheel,.11,.64],
  [1.17,-.057,-.097,.161,-.121,-.053,guard,wheel,.21,.06],
  [1.47,.018,-.1,.242,.026,-.083,strike,wheel,.73,.47],
  [1.74,-.057,.063,-.077,-.062,.027,guard,guard,.4,.03],
  [1.99,.018,.11,-.226,.037,.107,wheel,strike,.86,.39],
  [2.36,-.067,.077,.096,-.094,-.016,guard,guard,.52,.04],
  [2.72,.064,-.116,-.16,.081,-.112,guard,fly,.96,.26],
  [3.6,.048,-.103,-.146,.027,-.063,guard,fly,1,.01],
  [4.21,-.042,.046,.152,-.126,.052,wheel,wheel,.52,.04],
  [4.74,.05,.128,-.191,.072,.121,cheer,wheel,.95,.52],
  [5.39,.014,.078,-.113,.058,.028,fist,wheel,.73,.08],
  [5.87,-.051,.093,-.218,-.041,.107,guard,strike,.46,.16],
  [6.15,-.064,-.041,.022,-.111,-.053,guard,guard,.71,.03],
  [6.41,.026,-.084,.235,.047,-.102,strike,wheel,.84,.46],
  [6.84,-.071,-.123,.101,-.102,-.045,guard,guard,.54,.08],
  [7.18,.063,.129,.164,.074,.098,fly,guard,.97,.32],
  [8.21,.034,.093,.155,.029,.051,fly,guard,.92,.03],
  [8.96,-.034,.032,-.081,-.107,.053,wheel,wheel,.51,.01],
  [9.48,.045,-.104,.168,.108,-.131,wheel,wave,.92,.26],
  [10.26,-.059,.034,-.079,-.096,-.02,guard,guard,.46,.12],
  [10.79,.062,-.09,-.116,.088,-.121,guard,cheer,.97,.28],
  [11.34,.03,-.094,-.129,.039,-.084,guard,fly,.95,.02]
 ],
 Maple:[
  // Two little claps, a kiss to each grandstand and a hug for the camera.
  driving,
  [.64,.046,.047,-.103,.127,.106,wheel,wheel,.09,.77],
  [1.28,.003,.083,-.132,.058,.167,ear,ear,.61,.09],
  [1.61,-.037,.027,-.148,-.074,.045,clapIn,clapOut,.94,.01],
  [1.81,.028,-.021,.054,.087,-.082,guard,guard,.78,.31],
  [2.06,-.036,-.043,.104,-.064,-.142,clapOut,clapIn,.96,.02],
  [2.54,.038,-.121,.126,.083,-.156,ear,ear,.93,.08],
  [2.97,-.022,.04,.066,.008,.04,tuck,fist,.49,.26],
  [3.52,.055,.123,-.124,.111,.146,cheer,fly,1,.42],
  [4.33,.031,.089,-.171,.058,.103,wave,reach,.94,.03],
  [5.01,-.044,-.076,.14,-.113,-.135,tuck,tuck,.83,.02],
  [5.55,.034,-.107,.128,.057,-.146,ear,ear,1,.04],
  [6.02,-.023,.031,-.082,.026,.033,fist,tuck,.57,.21],
  [6.52,.05,-.125,.147,.1,-.153,fly,cheer,1,.43],
  [7.34,.034,-.066,.141,.066,-.11,reach,wave,.94,.04],
  [8.02,-.023,.041,-.069,-.09,.112,wheel,wheel,.51,.13],
  [8.59,.032,.103,-.114,.069,.145,ear,ear,.97,.09],
  [9.01,-.035,.054,-.109,-.087,.042,clapIn,clapOut,.92,.02],
  [9.26,.022,-.034,.074,.097,-.064,guard,guard,.8,.26],
  [9.53,-.038,-.078,.128,-.059,-.134,clapOut,clapIn,.96,.03],
  [10.11,.021,-.087,.064,.076,-.138,ear,ear,.87,.06],
  [10.66,.054,.093,-.068,.106,.143,wave,wave,.98,.29],
  [11.37,.027,.067,-.084,.064,.144,wave,ear,.96,.04]
 ],
 Bosun:[
  // Haul in the anchor, rock port to starboard with a belly laugh, salute.
  driving,
  [.7,.046,-.057,-.091,.116,-.072,wheel,wheel,.09,.71],
  [1.27,-.072,-.144,.176,-.157,-.09,haul,haul,.27,.05],
  [1.84,.061,.144,-.216,.124,.137,cheer,fist,.97,.47],
  [2.49,-.064,.117,-.149,-.115,.056,haul,haul,.55,.09],
  [3.03,.063,-.14,.173,.131,-.138,fist,cheer,1,.43],
  [3.66,.035,-.108,.138,.074,-.113,reach,wave,.92,.11],
  [4.29,-.023,.113,-.124,.022,.124,wheel,wheel,.82,.07],
  [4.74,.062,.037,-.095,.142,.106,wheel,wheel,1,.51],
  [5.08,-.017,-.056,.027,.041,-.041,wheel,wheel,.94,.1],
  [5.42,.054,-.13,.157,.148,-.122,wheel,wheel,1,.36],
  [6.21,.029,-.048,.066,.073,-.02,wheel,saluteCap,.92,.03],
  [7.08,.036,.125,-.162,.108,.132,wheel,wave,.94,.14],
  [7.96,.029,-.121,.189,.077,-.143,wheel,fly,.99,.05],
  [8.68,-.069,-.134,.172,-.123,-.098,haul,haul,.61,.12],
  [9.26,.067,.132,-.178,.137,.133,cheer,cheer,.98,.48],
  [9.94,.018,.056,-.082,.064,.088,reach,reach,.96,.06],
  [10.54,-.038,-.091,.123,-.117,-.07,wheel,saluteCap,.6,.14],
  [10.96,.058,.096,-.142,.108,.144,wheel,cheer,.99,.23],
  [11.4,.034,.069,-.097,.077,.083,wheel,saluteCap,.97,.04]
 ]
}

function controls(rig:Rider){
 const grip=(paw:T.Bone)=>({paw,home:paw.position.clone(),rest:paw.quaternion.clone(),size:paw.scale.clone()})
 return {lids:portrait(rig).uniforms.lids.value as T.Vector2,
  left:grip(rig.bones.PawL),right:grip(rig.bones.PawR)}
}
type Controls=ReturnType<typeof controls>
const drivers=new WeakMap<Rider,Controls>()
const inverse=new T.Quaternion(),rotation=new T.Quaternion(),position=new T.Vector3(),wrist=new T.Euler()
function target(rig:Rider,hand:Controls['left'],sign:number,pose:Hand){
 if(!pose){
  position.copy(hand.home)
  rotation.copy(hand.rest)
  return
 }
 const {Saddle,Spine,Grip}=rig.bones
 const [out,up,ahead,pitch,spread]=pose
 position.set(sign*out,ahead,up).applyQuaternion(Spine.quaternion).add(Spine.position)
  .add(Saddle.position).sub(Grip.position).applyQuaternion(inverse)
 rotation.setFromEuler(wrist.set(pitch,0,-sign*spread,'ZXY')).premultiply(Spine.quaternion).premultiply(inverse)
}
function lead(rig:Rider,hand:Controls['left'],sign:number,a:Hand,b:Hand,f:number){
 const {paw}=hand
 paw.scale.copy(hand.size).multiplyScalar(mix(a?1.104:1,b?1.104:1,f))
 target(rig,hand,sign,a)
 paw.position.copy(position)
 paw.quaternion.copy(rotation)
 if(a===b)return
 target(rig,hand,sign,b)
 paw.position.lerp(position,f)
 paw.quaternion.slerp(rotation,f)
}

export function releaseSalute(rig:Rider){
 const driver=drivers.get(rig)
 if(!driver)return
 for(const {paw,home,rest,size} of [driver.left,driver.right]){
  paw.position.copy(home)
  paw.quaternion.copy(rest)
  paw.scale.copy(size)
 }
 driver.lids.setScalar(1)
 expression(rig,0,0)
 drivers.delete(rig)
}

// Close just ahead of a tug, landing or clap. The lid opens more
// slowly than it shuts. Reserve the longer wink for a held gesture.
type Look={blinks:number[];wink:number;side:-1|0|1}
const looks:Record<typeof cast[number],Look>={
 Mochi:  {blinks:[1.21,4.43,7.35,10.43],wink:1.93,side:1},
 Pip:    {blinks:[1.47,3.56,5.74,8.84,10.19],wink:2.66,side:-1},
 Mallow: {blinks:[1.11,4.49,6.14,9.22],wink:3.38,side:1},
 Biscuit:{blinks:[1.59,3.34,5.6,8.47,10.42],wink:2.79,side:-1},
 Sprout: {blinks:[1.69,4.17,6.79,10.21],wink:3.13,side:1},
 Maple:  {blinks:[1.55,4.97,7.97,9.49],wink:3.84,side:-1},
 Bosun:  {blinks:[1.24,2.44,5.04,8.63,10.49],wink:3.47,side:0}
}
const blink=(dt:number)=>smooth(-.067,0,dt)*smooth(.147,.03,dt)
const breath=(t:number,at:number,width:number)=>smooth(width,.017,Math.abs(t-at))

/** Apply once on top of the ordinary driving pose, before camera gaze.
 * Time belongs to the finish shot and can be sampled in any order. */
export function salute(rig:Rider,t:number,place:number,reduce:boolean){
 let driver=drivers.get(rig)
 if(!driver){
  driver=controls(rig)
  drivers.set(rig,driver)
 }
 const {Spine,Head,EarL,EarR,Grip}=rig.bones
 const {character:i}=rig,name=cast[i]
 const medal=place>=1&&place<=3
 const delay=medal?(place-1)*.14:.26
 const time=reduce?12:Math.max(0,t-delay*(1-smooth(7,11,t)))
 const active=smooth(0,.59,time)*smooth(11.4,10.7,time)
 // Silver and bronze answer a little later, but follow the same lens.
 const shot=reduce?12:t
 const focus=smooth(0,.72,shot)*(.108+.178*smooth(2.74,1.19,shot)+.274*smooth(3.13,6.19,shot)*smooth(10.88,7.93,shot))
 const energy=medal?1-.136*(place-1):.52
 const swing=Math.sin(time*4.7+i*1.6)*active*energy
 const lag=Math.sin(time*4.7+i*1.6-.89)*active*energy
 const {left,right,lids}=driver
 const look=looks[name]
 let open=1
 for(const at of look.blinks)open*=1-blink(time-at)
 lids.setScalar(open)
 inverse.copy(Grip.quaternion).invert()
 if(medal){
  const strip=strips[name]
  let k=1
  while(k<strip.length-1&&time>strip[k][0])k++
  const a=strip[k-1],b=strip[k]
  const f=smooth(a[0],b[0],time)
  const rise=mix(a[1],b[1],f)*energy
  const bank=mix(a[2],b[2],f)*energy
  const turn=mix(a[3],b[3],f)*energy
  const nod=mix(a[4],b[4],f)*energy
  const tilt=mix(a[5],b[5],f)*energy
  Spine.position.z+=rise+.009*swing
  Spine.rotation.x+=Math.min(nod,0)*.37
  Spine.rotation.y+=bank
  Spine.rotation.z+=turn
  Head.rotation.x+=nod+.024*lag
  Head.rotation.y+=tilt+.027*swing
  Head.rotation.z+=-.72*turn-focus+.023*lag
  lead(rig,left,-1,a[6],b[6],f)
  lead(rig,right,1,a[7],b[7],f)
  if(i===0||i===4){
   rig.bones.Silk.rotation.z-=.223*smooth(0,.93,time)
   rig.bones.Tip.rotation.z-=.136*smooth(0,.93,time)
  }
  expression(rig,mix(a[8],b[8],f)*(.48+.52*energy),mix(a[9],b[9],f)*energy)
  const wink=1-blink((time-look.wink)*.53)
  if(look.side<=0)lids.x*=wink
  if(look.side>=0)lids.y*=wink
  // The rabbit's ears fan out at apogee. The dachshund's carry on
  // swinging after the tug, even after the wrist has stopped.
  const fan=(i===2?3.8:1.1)*Math.max(0,rise)+.058*lag
  const flop=i===3?.213*lag-.087*swing:.049*lag
  EarL.rotation.y+=-.57*bank-fan
  EarR.rotation.y+=-.57*bank+fan
  EarL.rotation.x+=flop+.042*swing
  EarR.rotation.x+=flop-.041*swing
 }else{
  const thanks=breath(time,2.27,.64)+breath(time,6.91,.63)
  const lift=smooth(1.18,1.81,time)
  expression(rig,.43*lift+.29*thanks,.21*breath(time,1.39,.58))
  Head.rotation.x+=.056*lift-.206*thanks+.044*lag
  Head.rotation.y+=.071*lift+.092*swing
  Head.rotation.z+=-.84*focus+.136*lag
  Spine.rotation.x-=.045*thanks
  Spine.rotation.y+=.061*swing
  lead(rig,left,-1,wheel,wheel,0)
  lead(rig,right,1,wheel,wheel,0)
 }
 fitSleeves(rig.bones)
}
