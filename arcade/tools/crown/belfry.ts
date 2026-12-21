import {type Clay,type Diorama,navy,red,cream,gold,white,pi,turn,rise,tint} from './clay'
import {lathe} from './foliage'

// The admiral's music box. Each of the three decks is composed for a
// different height of the climb. The outer limit is a 26 m circle.
const copper=0x9d4318,honey=0xe88012,gilt=0xffd04a,glint=0xffed9c
const deep=0x144e69,lagoon=0x008e9d,mint=0x46ddc5,biscuit=0xffac39
const woodwork=0xbe5826
const mahogany=0x712436,cherry=0xeb1837,snow=0xfffae9,indigo=0x182444
const flat:[number,number,number]=[pi/2,0,0]
type Profile=[height:number,radius:number,colour:number][]

// Hand-painted lathe. Alternating warm and cool vertical reflections keep
// the spun brass readable even in the shade beneath the carousel.
function turnery(b:Clay,rows:Profile,n=32,polish=false){
 lathe(b,n,rows.length-1,(a,v)=>{
  const [y,r]=rows[Math.round(v*(rows.length-1))]
  return [Math.sin(a)*r,y,Math.cos(a)*r]
 },(a,v)=>{
  const c=rows[Math.round(v*(rows.length-1))][2]
  if(!polish)return c
  const band=Math.sin(a*3+.36)
  return band>.35?tint(c,0xfff9ce,.51*band**6):tint(c,0xba4619,.32*band**4)
 })
}

function anchor(b:Clay,x:number,y:number,z:number,k:number){
 b.at(x,y,z,0,()=>{
  b.ring(0,1.32,0,.41,.145,gilt,12)
  b.box(0,.06,0,.32,2.28,.29,gilt)
  b.box(0,.58,0,2.04,.28,.31,gilt)
  b.polygon([[-1.59,.04],[-.75,-.34],[-1.08,-.47],[-.66,-.8],[0,-.94],[.66,-.8],
   [1.08,-.47],[.75,-.34],[1.59,.04],[1.52,-.89],[1.32,-.72],[.93,-1.14],
   [.3,-1.31],[0,-1.63],[-.3,-1.31],[-.93,-1.14],[-1.32,-.72],[-1.52,-.89]],-.12,.24,gilt)
 },[k,k,k])
}

function breakwater(b:Clay){
 // Capstones and small breakers, repeated in eight different orientations.
 b.drum(-3.9,.6,19.47,3.72,5.1,rise(0xbe7c5c,.41),7,.81,.2,16)
 b.drum(.34,.34,21.61,3.06,3.27,rise(0xce8962,.44),6,.747,-.3,16)
 b.drum(3.97,.21,20.06,3.77,4.56,rise(0xaa6650,.41),8,.684,.86,16)
 b.bulb(-3.85,3.16,19.63,3.16,.67,3.21,rise(0x70bd4a,.42),9,5)
 b.wind=216
 for(let i=0;i<5;i++){
  const a=(i-2)*.159
  b.bulb(23.44*Math.sin(a),.06+.12*(i%2),23.44*Math.cos(a),2.16,.54+(i%3)*.21,1.32,0xe1fbff,7,4,a)
 }
 b.wind=0
 b.disc(0,6.09,19.04,2.41,indigo,0,18)
 b.ring(0,6.09,19.08,2.47,.227,gold,18)
 anchor(b,0,6.03,19.31,1.055)
 b.at(0,0,0,pi/8,()=>{
  b.at(0,0,18.84,0,()=>turnery(b,[
   [1.519,1.547,mahogany],[3.125,1.463,copper],[3.328,1.447,cream],
   [7.149,1.263,snow],[7.372,1.432,gold],[7.483,1.412,red],[7.964,1.412,cherry],
   [8.087,1.398,gilt],[8.316,1.25,honey],[8.864,1.102,honey],[9.178,.242,gilt]
  ],10))
 })
}

function cabinet(b:Clay){
 turnery(b,[[-2,18,deep],[2,20,lagoon],[2.8,19.94,cream],[3.1,18.97,gold],
  [4.3,18.95,deep],[7.69,18.95,lagoon],[8.34,18.98,deep],[8.46,19.49,mahogany],
  [9.14,20.66,cherry],[9.53,21.55,gilt],[9.92,21.55,gilt],[10.38,21.03,snow],
  [10.43,19.19,cream],[10.51,19.15,red],[10.52,18.63,cherry],[10.53,18.41,gilt],
  [10.54,18.04,gilt],[10.55,17.79,cherry],[10.58,12.45,red],[10.68,7.13,copper],[10.68,.01,copper]])
 // The dark recess behind the bells separates the two rings of brass.
 turnery(b,[[10.49,9.72,deep],[11.28,10.54,lagoon],[12,10.54,mint],[13.74,8.61,deep],
  [16.01,6.41,indigo],[27.94,6.41,deep],[29.72,8.87,indigo],[31.16,12.91,navy]],20)
 turnery(b,[[31.14,.01,indigo],[31.12,21.7,mahogany],[31.58,22.29,red],
  [32.16,22.71,cherry],[32.23,22.91,gilt],[32.71,22.91,gilt],[32.79,22.63,deep],
  [34.67,22.63,lagoon],[34.76,23.06,gilt],[35.13,23.06,gilt],[35.47,23.22,snow],
  [36.17,22.04,cream],[36.68,18.32,mint],[38.19,15.57,lagoon],[38.44,14.68,deep],
  [38.57,13.62,gold],[38.61,.001,gold]],48)
}

function pipes(b:Clay){
 for(let i=-1;i<=1;i++){
  const h=10.51+i*2.52
  b.drum(2.44*i,12.21+h/2,8.03,1.146,h,rise(0x25bac4,.53),10)
  b.drum(2.44*i,12.2+h,8.03,1.328,.863,gilt,10)
  b.box(2.44*i,10.87+h,9.18,1.15,1.04,.05,indigo)
 }
 b.at(0,0,0,pi/6,()=>{
  b.drum(0,21,10.58,.89,19.74,cherry,10,.87)
  for(const y of [12,28.95]){
   b.drum(0,y,10.58,1.23,2.51,gold,10)
   b.drum(0,y,10.58,1.36,1.56,cream,10)
  }
 })
 // A pleated valance marks the eaves above the hanging bells.
 for(let i=-1;i<=1;i++)b.at(0,0,0,i*turn/18,()=>{
  b.grid(8,4,(u,v)=>{
   const t=(u-.5)*turn/18,s=Math.sin(u*pi)
   const drop=1.21+1.96*s
   const lift=v===0?0:v===.25?.231:v===.5?.317:(v-.5)*2*drop
   const r=22.91+(1-v)*.516*s+.116*Math.sin(u*3*pi)*(1-v)
   return [Math.sin(t)*r,32.29-drop+lift,Math.cos(t)*r]
  },(u,v)=>v===0?honey:v===.25?glint:tint(mahogany,i===0?0xd61e42:cherry,.328+.711*Math.sin(u*pi)))
  b.bulb(0,33.684,22.66,.62,.62,.412,gilt,8,4)
 })
}

function bell(b:Clay){
 // The roll at the lip turns inwards into a recessed, dark sound bow.
 turnery(b,[[-8.09,.019,mahogany],[-8.31,1.8,mahogany],[-11.9,5.23,0x7e3018],[-12.09,5.79,honey],
  [-11.98,6.06,gilt],[-11.55,6.22,glint],[-11.13,6.03,gilt],[-10.49,5.17,honey],
  [-10.27,5.08,glint],[-9.99,4.94,gold],[-8.89,4.52,honey],[-7.14,4.03,gilt],
  [-5.48,3.87,gold],[-4.94,3.76,honey],[-4.78,3.84,glint],[-4.52,3.804,gilt],
  [-4.42,3.65,copper],[-3.69,2.93,gilt],[-3.06,1.32,glint],
  [-2.98,.43,honey]],24,true)
 b.drum(0,-10.439,0,.346,5.22,copper,8)
 turnery(b,[[-14.968,.021,copper],[-14.854,.58,honey],[-14.529,1.054,0xff8521],
  [-13.973,1.398,0xff9621],[-13.296,1.49,0xffac34],[-12.717,1.329,gilt],
  [-12.346,.965,gilt],[-12.115,.616,honey],[-11.949,.711,glint],
  [-11.627,.664,honey],[-11.587,.312,copper]],16,true)
 b.drum(0,-2.46,0,1.18,1.78,navy,12)
 b.drum(0,-3.21,0,1.85,.492,gilt,14)
 b.round(0,-1.13,0,7.68,2.09,2.56,.41,cherry)
 for(const s of [-1,1])b.box(2.83*s,-1.13,0,.592,2.19,2.71,gold)
 // The bell flares out under the stamp. Set the lower edge clear of
 // the lip, then take the bezel all the way back into the casting.
 b.at(0,-7.213,4.358,[-.219,0,0],()=>{
  b.grid(20,3,(u,v)=>{
   const r=[1.874,1.801,1.748,1.597][Math.round(v*3)]
   const z=[-.964,.015,.113,.096][Math.round(v*3)]
   return [r*Math.sin(turn*u),r*Math.cos(turn*u),z]
  },(_u,v)=>v===0?copper:v>.5?glint:honey,0,[1,1,0],true)
  b.disc(0,0,.079,1.631,white,10,20)
 })
}

function ears(b:Clay,side:number){
 b.at(7.5*side,60.84,-.83,[.05,0,-.41*side],()=>{
  b.grid(16,10,(u,v)=>{
   const a=turn*u,k=1-.765*v**2+.097*Math.sin(v*5)
   return [Math.sin(a)*3.62*k,v*8.28,Math.cos(a)*1.858*k]
  },(_u,v)=>tint(0xbc481e,biscuit,v*2.6))
  b.bulb(0,8.215,0,.587,.61,.313,biscuit,9,5)
  b.grid(10,9,(u,v)=>{
   const a=(u-.5)*1.91*(1-.53*v),y=.872+v*6.91,t=y/8.28
   const k=1-.765*t*t+.097*Math.sin(t*5)
   return [Math.sin(a)*3.62*k,y,.096+Math.cos(a)*1.858*k]
  },(_u,v)=>tint(0xda4541,0xff9992,v))
 })
}

function admiral(b:Clay){
 const fur=0xfc8b25
 // A neckerchief, broad shoulder line and white bib sit above the gunwale.
 b.bulb(0,46.2,-1.38,7.91,7.14,6.86,rise(navy,.42),18,10)
 b.bulb(0,47.76,4.18,4.7,5.51,2.55,snow,14,8)
 b.bulb(0,50.83,-.29,8.4,2.11,7.69,rise(cherry,.4),24,8)
 b.bulb(-5.2,49.58,5.012,1.63,1.69,1.52,red,11,7)
 b.at(-4.82,49.62,4.994,-.56,()=>{
  b.polygon([[0,.81],[-5.65,-2.2],[-4.27,-2.63],[-4.16,-4.45],[-.21,-.51]],0,.41,cherry,.18)
 })
 const face:Profile=[[50.31,3.19,cream],[50.8,5.3,snow],[51.89,7.66,snow],[53.31,9.15,snow],
  [55.21,9.616,snow],[56.21,9.68,fur],[57.62,9.42,fur],[59.9,8.87,0xff9e30],
  [62.23,7.68,biscuit],[63.93,5.42,biscuit],[64.91,3.09,fur],[65.12,.096,fur]]
 b.at(0,0,.412,0,()=>turnery(b,face,32),[1,1,.861])
 for(const s of [-1,1]){
  ears(b,s)
  b.bulb(s*5.49,54.03,4.85,3.714,2.54,2.92,snow,14,8)
  b.bulb(s*6.271,54.61,7.488,1.46,.663,.487,0xff9e7d,10,6,[0,.34*s,.12*s])
  // Glass eyes with two painted catchlights and stitched eyebrows.
  b.at(3.74*s,57.32,7.69,.363*s,()=>{
   b.bulb(0,0,0,1.203,1.541,.698,0x431321,14,8)
   b.bulb(0,.098,.232,1.034,1.324,.619,0x211121,12,8)
   b.bulb(-.353,.589,.751,.417,.427,.211,white,9,5)
   b.bulb(.342,-.521,.743,.173,.177,.136,glint,7,4)
   b.bulb(.23*s,2.33,-.267,1.18,.458,.473,cream,10,5,[0,0,.195*s])
  })
 }
 // Follow the rounded forehead with a tapered icing-white blaze.
 b.grid(8,5,(u,v)=>{
  const [y,r]=face[4+Math.round(v*5)]
  const a=(u-.5)*(.49-.312*Math.sin(pi*v))
  return [r*Math.sin(a),y,.48+.861*r*Math.cos(a)]
 },snow)
 b.bulb(0,53.642,8.491,2.13,1.946,1.03,mahogany,14,9)
 b.bulb(0,52.516,9.234,1.278,1.423,.67,rise(0xff6a76,.27),13,8)
 b.bulb(0,52.877,9.867,.079,.468,.061,0xb5334c,7,4)
 for(const s of [-1,1]){
  b.bulb(1.415*s,54.974,8.882,2.256,1.836,1.722,snow,14,8)
  for(const [x,y,z] of [[1.596,54.867,10.593],[2.162,54.381,10.411],[1.432,54.104,10.371]])
   b.bulb(x*s,y,z,.123,.118,.098,0xb66c54,6,4)
 }
 b.bulb(0,56.08,10.067,1.487,1.082,1.03,0x26152a,14,8)
 b.bulb(-.46,56.63,10.943,.38,.14,.086,0x946575,8,4)
 // Jaunty white captain's cap with a patent peak and a stamped anchor.
 b.at(-.469,62.03,.571,[-.073,.066,.089],()=>{
  b.bulb(0,.336,5.08,6.22,.578,4.27,indigo,21,7)
  turnery(b,[[0,5.93,indigo],[.42,6.182,navy],[.75,6.22,gilt],[1.019,6.257,gilt],
   [2.06,6.39,navy],[2.29,6.87,0xd9c6bd],[3.301,7.275,snow],[4.127,6.96,snow],
   [5.16,4.641,snow],[5.46,.061,snow]],24)
  b.disc(0,2.374,7.233,2.071,navy,0,19)
  b.ring(0,2.374,7.249,2.084,.156,gold,20)
  anchor(b,0,2.374,7.415,.871)
 })
}

function wheelhouse(b:Clay){
 // Facing the bow, hands at ten and two.
 b.ring(0,49.48,13.47,5.22,.557,mahogany,25)
 b.ring(0,49.48,13.74,5.17,.324,gold,25)
 for(let n=0;n<8;n++)b.at(0,49.48,13.47,[0,0,n*pi/4+pi/8],()=>{
  b.drum(0,3.42,0,.267,5.831,rise(woodwork,.34),8,.837)
  b.bulb(0,6.28,0,.435,.76,.431,gilt,8,5)
 })
 b.drum(0,47.233,12.521,.867,5.111,mahogany,10)
 b.drum(0,49.48,13.57,1.37,2.35,honey,14,1,flat)
 b.disc(0,49.48,14.78,1.217,white,10,18)
 for(const s of [-1,1]){
  b.strut([s*5.22,47.53,1.73],[s*6.11,49.98,9.41],2.285,rise(navy,.36),11,.883)
  b.strut([s*6.079,49.74,8.3],[s*4.62,51.2,13.18],1.924,rise(biscuit),11,.802)
  b.bulb(s*4.49,51.63,13.01,1.991,1.84,1.84,snow,12,7)
  for(let j=-1;j<=1;j++)b.bulb(s*(4.515+j*.827),51.69,14.33-.224*j*j,.603,1.141,.62,snow,9,5,[0,0,-.189*s])
 }
}

function pennant(b:Clay){
 b.drum(0,59,0,.416,31.012,woodwork,10,.681)
 b.bulb(0,74.563,0,.721,.77,.718,gold,10,6)
 b.drum(0,67.44,0,.787,.59,gilt,10)
 b.wind=87
 // The gold hoist and ivory swallowtail take their shape from signal flags.
 b.grid(16,8,(u,v)=>{
  const fork=Math.max(0,1-Math.abs(2*v-1))
  return [14.52*u-3.82*fork*u**4,70.87+6.24*(v-.5)*(1-.29*u)+.587*Math.sin(7*u),
   1.567*Math.sin(7.43*u)*(.671+.299*v)]
 },(u,v)=>u<.11?gold:v<.12||v>.88?snow:u>.861?cherry:red)
 b.wind=0
}

function launch(b:Clay){
 // A bluff harbour tug. The continuous bands follow the rising sheer line.
 const hull:Profile=[[38.33,.55,indigo],[38.62,.751,deep],[39.17,.81,honey],[39.53,.847,gold],
  [40.14,.897,cherry],[41.71,.965,red],[42.18,.983,snow],[42.63,.997,cream],
  [43.94,1.01,lagoon],[45.13,1.032,mint],[45.17,1.069,navy],[45.84,1.07,navy],
  [46.19,1.063,gilt],[46.36,1.019,glint],[46.35,.976,0xb65429],[46.19,.009,woodwork]]
 b.grid(40,hull.length-1,(u,v)=>{
  const a=u*turn,[y,r]=hull[Math.round(v*(hull.length-1))],z=Math.cos(a)
  return [15.2*r*Math.sin(a)*(1-.27*z),y+1.451*z*z*r*r,r*21.262*z]
 },(_u,v)=>hull[Math.round(v*(hull.length-1))][2])
 for(const side of [-1,1]){
  for(const [x,z] of [[15.81,-6.37],[15.608,0],[13.813,6.65]]){
   b.at(x*side,43.926,z,(1.326-.031*z)*side,()=>{
    b.disc(0,0,.19,1.136,indigo,0,13)
    b.ring(0,0,.21,1.17,.238,glint,14)
   })
  }
  b.at(side*14.729,44.94,-13.13,2.058*side,()=>{
   b.ring(0,0,0,2.092,.751,snow,20)
   for(let j=0;j<4;j++)b.at(0,0,0,[0,0,pi*j/2],()=>{
    b.bulb(0,2.131,0,1.035,.821,.824,cherry,8,5)
   })
  })
 }
 b.at(-3.05,0,-15.04,-.157,()=>pennant(b))
 // A pair of toy funnels gives the stern its own silhouette.
 for(const s of [-1,1])b.at(s*6.367,46,-9.221,[-.19,0,0],()=>{
  turnery(b,[[-.27,2.3,navy],[3.91,2.25,red],[4.03,2.25,cream],[5.32,2.25,snow],
   [5.38,2.25,red],[9.55,2.25,cherry],[9.78,2.65,indigo],[10.82,2.65,navy],[11,2.36,gold],
   [11,1.98,gold],[10.76,1.98,indigo],[10.64,.001,indigo]],14)
 })
 for(const yaw of [0,pi])b.at(0,44.62,0,yaw,()=>{
  b.drum(0,0,21.48,2.306,2.48,navy,20,1,flat)
  b.crest(0,0,22.74,2.271)
 })
 b.at(0,.851,0,0,()=>admiral(b))
 b.at(0,3.14,0,0,()=>wheelhouse(b),[1,.919,1])
}

export function belfry(w:Diorama){
 const x=-126,z=159
 const base=w.part('Tidekeeper cabinet',cabinet)
 const foot=w.part('Tidekeeper harbour wall',breakwater)
 const organ=w.part('Tidekeeper pipe rack',pipes)
 // Lower the pedestal enough to frame the captain beneath the crossing
 // viaduct. Keep the character, ship and helm at their sculpted proportions.
 const pedestal:[number,number,number]=[1,.865,1]
 w.place(base,x,0,z,0,pedestal,0)
 for(let i=0;i<8;i++)w.place(foot,x,0,z,turn*i/8,pedestal,1)
 for(let i=0;i<6;i++)w.place(organ,x,0,z,turn*i/6,pedestal,1)
 // Three alternating pairs turn with the captain. Place their common axle
 // at the island centre so each casting shares the same angular velocity.
 const chimes=w.part('Tidekeeper bell pair',b=>{
  b.drum(0,30.94,17.33,1.511,1.019,mahogany,10)
  b.at(0,30.93,17.33,[-.124,0,0],()=>bell(b))
  b.at(0,0,0,turn/6,()=>{
   b.drum(0,29.29,17.72,.744,4.276,mahogany,9)
   b.at(0,27.46,17.72,[-.214,0,0],()=>bell(b),[.804,.809,.804])
  })
 })
 for(let i=0;i<3;i++)w.place(chimes,x,0,z,turn*i/3,pedestal,11)
 w.place(w.part('Tidekeeper admiral',launch),x,38.4*(pedestal[1]-1),z,pi*.38,1,13)
}
