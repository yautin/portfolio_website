import {Clay,Diorama,cream,navy,pi,turn,shade,oak,tint,rise,white,gold} from './clay'
import {lathe} from './foliage'
import {envelope} from './mail'
import {nestPlots} from './land'
import {offset} from '../../packages/long-dog-grand-prix/crown/course'
import {rng} from '../../packages/platform/math'

const brass=0xe4963b,light=0xffd365,plum=0x542447
const colour=[0xef4038,0x209ed4,0xf4962d,0xb34293]
const {sin,cos}=Math

// Lit portholes. The wide skirt enters the curved wall, leaving the
// brass rolled edge and the inner rebate proud of the masonry.
function windowFrame(b:Clay){
 const rim=[
  [.966,1.56,plum],[.884,2.027,brass],[.801,2.133,0xffea8b],
  [.699,2.144,brass],[.641,2.074,plum],[.618,2.004,plum]
 ]
 b.grid(16,rim.length-1,(u,v)=>{
  const [r,z]=rim[Math.round(v*(rim.length-1))]
  return [r*sin(turn*u),1.783+r*cos(turn*u),z]
 },(_,v)=>rim[Math.round(v*(rim.length-1))][2],0,[1,1,0],true)
 b.wind=201
 b.disc(0,1.783,2.039,.668,(_,v)=>tint(0xff8932,0xffe680,v),0,16)
 b.wind=0
 for(const a of [0,pi/2])b.box(0,1.783,2.093,.095,1.291,.102,plum,[0,0,a])
 b.face(0,1.783,2.157,.175,.175,light,0,[0,0,pi/4])
 b.glow(0,1.78,2.197,0xff8223,2.923,.56)
}

function house(b:Clay){
 // A continuous timber stump seats even the raised houses in the bank.
 b.drum(0,-2.514,0,1.46,5.616,rise(0x763342,.48),12,1.151,0,3,2,1,true)
 b.drum(0,.054,0,1.815,.314,plum,16,1.113)
 b.drum(0,.416,0,2.142,.496,rise(brass),16)
 b.drum(0,1.76,0,1.94,2.79,rise(0xb95036),16,1.026,0,6,2,1,true)
 b.drum(0,2.973,0,2.532,.448,plum,16,.92)
 b.drum(0,3.202,0,2.434,.29,rise(light),16,.934)
 b.wind=201
 b.drum(0,.321,0,2.176,.114,light,16)
 b.wind=0
 for(const j of [-2,-1,1,2])b.at(0,0,0,j*1.19,()=>windowFrame(b))
}

function roof(b:Clay,n:number){
 const col=colour[n]
 // Each course of scalloped slates rolls out over a gilded eave.
 for(let j=0;j<3;j++){
  const y=3.303+j*.658,r=2.787-.742*j
  const enamel=tint(col,0xffab6b,j*.112)
  lathe(b,24,2,(a,v)=>{
   const w=(1-v)*.082*cos(8*a)
   const d=r-v*.998-.114*sin(pi*v)+w
   return [d*sin(a),y+.698*v-.733*w,d*cos(a)]
  },(_a,v)=>tint(shade(enamel,.772),enamel,v*.67+.41),4,[3-j,.248,0])
  lathe(b,24,2,(a,v)=>{
   const w=.082*cos(8*a)
   const d=r+w+(v===0?-.391:v===.5?.036:.013)
   return [d*sin(a),y-.733*w+(v===0?-.121:v===.5?-.093:.037),d*cos(a)]
  },(_,v)=>v===0?plum:v===.5?shade(col,.722):j===0?light:enamel)
 }
 b.drum(0,5.413,0,.418,.787,rise(brass),10,.241)
 b.bulb(0,5.854,0,.246,.316,.246,rise(light),9,5)
 if(n%2===0){windowFrame(b);return}
 // Raised door, deep letter slot and a stamped sample of the post.
 b.round(0,1.73,1.871,2.183,2.23,.682,.263,rise(col,.383))
 b.round(0,2.355,2.225,1.624,.349,.163,.077,rise(light))
 b.face(0,2.331,2.319,1.395,.161,navy)
 b.at(0,1.461,2.256,[0,0,-.115],()=>envelope(b),[.675,.643,.58])
 b.glow(.306,1.922,2.469,0xffaa42,2.81,.19)
}

function cap(b:Clay){
 b.at(0,3.574,.079,[.056,0,.09],()=>{
  const cloth=[
   [-.073,.998,navy],[.085,1.021,navy],[.098,1.049,brass],[.165,1.051,light],
   [.179,1.037,navy],[.263,1.039,navy],[.312,1.113,0x1261b4],
   [.472,1.086,0x177aca],[.659,.831,0x33b8ed],[.771,.064,0x2289d1]
  ]
  const row=(v:number)=>cloth[Math.round(v*(cloth.length-1))]
  lathe(b,18,cloth.length-1,(a,v)=>{
   const [y,r]=row(v)
   return [r*sin(a),y,.046+r*cos(a)]
  },(_a,v)=>row(v)[2])
  b.bulb(0,.004,.898,1.033,.089,.818,rise(0x173c78,.38),18,6)
  b.bulb(0,.774,0,.139,.082,.149,gold,8,4)
  b.drum(0,.35,1.143,.309,.134,navy,16,1,[pi/2,0,0])
  b.disc(0,.35,1.216,.267,light,0,16)
  b.at(0,.348,1.239,0,()=>envelope(b),[.193,.189,.18])
 })
}

function face(b:Clay){
 b.bulb(0,2.681,.132,1.487,1.218,1.184,rise(0xb55433,.45),16,10)
 for(const s of [-1,1]){
  b.at(1.034*s,3.305,.129,[.01,0,-s*.523],()=>{
   b.drum(0,.099,0,.462,1.143,rise(0x993b41,.38),9,.19)
   b.bulb(0,.665,0,.091,.092,.093,0x993b41,7,4)
   b.bulb(0,.12,.271,.192,.409,.07,0xf28463,8,5,[-.295,0,0])
  })
  b.wind=202
  b.bulb(.552*s,2.662,.914,.863,.861,.597,rise(0xfff6db),16,10)
  b.at(.589*s,2.713,1.33,.151*s,()=>{
   // A continuous amber border seats the glass eye in the heart-shaped mask.
   b.grid(20,3,(u,v)=>{
    const i=Math.round(v*3),r=[.538,.555,.496,.379][i]
    return [r*sin(u*turn),r*1.046*cos(u*turn),[-.081,.098,.165,.189][i]]
   },(_,v)=>v===0?plum:v===1?0x99401c:brass,0,[1,1,0],true)
   b.wind=0
   b.bulb(0,0,.136,.452,.486,.208,(_,v)=>tint(0xaf503d,0x231539,v*2.27),16,8)
   b.wind=201
   b.bulb(-.133,.162,.302,.13,.132,.075,white,9,5)
   b.bulb(.143,-.137,.318,.065,.063,.051,0xffbf4a,7,4)
   b.wind=0
  })
  b.wind=202
  b.bulb(.891*s,2.148,1.344,.218,.116,.09,rise(0xfe7b64),12,6,[0,.266*s,.081*s])
  b.wind=0
 }
 // A hooked bill with an amber ridge. Round the tip into the chest.
 b.wind=202
 lathe(b,12,5,(a,v)=>{
  const k=Math.round(v*5),r=[.023,.126,.254,.295,.209,.001][k]
  return [sin(a)*r,1.99+.602*v,1.653-.224*v+r*.942*cos(a)]
 },(_,v)=>tint(0xc6431c,0xffbe31,v))
 b.wind=0
 cap(b)
}

function wing(b:Clay){
 // The tip sways as the driver passes. Weight falls to zero at the shoulder.
 const start=b.paint.length
 b.wind=234
 b.bulb(1.475,1.612,.121,.662,1.283,.464,rise(0xbd4b50),12,7,[.117,0,-.789])
 for(let j=0;j<3;j++){
  b.bulb(1.868+.345*j,2.42-.346*j,.137,.29,.821-.091*j,.296,
   (_,v)=>tint(0x923856,0xffb056,v),10,6,[.071,0,-.524-.25*j])
 }
 b.wind=0
 for(let j=start;j<b.paint.length;j+=2){
  const x=b.positions[3*j/2],y=b.positions[3*j/2+1]
  b.paint[j]=x*.57+y*.31
  b.paint[j+1]=Math.max(0,x-1.56)*.987
 }
}

function courier(b:Clay){
 // A lamp-lit postmaster waves from the rope bridge. His other wing
 // curls over the corner of a sealed letter so it stays in his grasp.
 for(const s of [-1,1]){
  b.bulb(.446*s,-.017,.455,.373,.21,.447,rise(brass),9,5)
  for(const j of [-1,0,1])b.bulb(.446*s+.198*j,-.061,.753-.069*j*j,.126,.119,.26,
   rise(0xffae3c),7,4,[.04,.138*j,0])
 }
 b.bulb(0,1.24,0,1.259,1.543,1.014,rise(0x8f3c42,.39),14,9)
 b.bulb(0,1.171,.512,.934,1.106,.68,rise(cream),14,8)
 wing(b)
 b.bulb(-1.183,1.19,.408,.559,.919,.683,rise(0x88355c),11,7,[.26,0,.24])
 b.at(-.189,.986,1.281,[.106,-.026,-.128],()=>envelope(b),[.891,.78,.69])
 for(const j of [-1,0,1])b.bulb(-1.153-.046*j,1.103+j*.214,1.264,.487-.075*j*j,.167,.297,
  rise(0xb44443),10,6,[0,-.439,-.124])
 b.at(0,1.83,0,[.148,.127,-.049],()=>b.at(0,-1.83,0,0,()=>face(b)))
}

function cable(b:Clay){
 // Smooth spars carry the deck between the elms. Dip the near handrail
 // at the lookout, leaving the letter and the tips of the wings clear.
 const riseAt=(u:number)=>10.91-3.264*sin(pi*u)
 const rail=(u:number,side:number)=>side<0?1.4:.175+1.225*Math.min(1,Math.max(0,Math.abs(u-.479)*12-1))
 for(const side of [-1,1])for(const top of [false,true]){
  b.grid(24,6,(u,v)=>{
   const h=top?rail(u,side):-.228
   return [(u-.5)*31,riseAt(u)+h+.117*sin(turn*v),side*1.2+.117*cos(turn*v)]
  },(_u,v)=>tint(oak,0xc86c38,.49+.48*sin(turn*v)))
 }
 for(let j=0;j<24;j++){
  const u=(j+.5)/24,x=(u-.5)*31,y=riseAt(u)
  b.box(x,y,0,1.247,.272,2.659,tint(0xb8452a,0xf89542,sin(j*3.246)*.44+.51),[0,0,-.32*cos(u*pi)],3)
  if(j%2)continue
  for(const side of [-1,1]){
   const h=rail(u,side)
   if(h>.3)b.drum(x,y+(h-.032)/2,side*1.2,.094,h+.321,rise(brass),6)
  }
  b.drum(x,y-.267,1.31,.193,.143,brass,8,.719)
  b.wind=201
  b.bulb(x,y-.45,1.31,.157,.211,.15,0xffdb62,8,5)
  b.wind=0
  b.glow(x,y-.45,1.31,0xffce58,1.584,.749)
 }
 b.round(-.754,7.83,.097,3.686,.274,2.668,.115,oak)
}

export function post(w:Diorama){
 const r=rng(94911)
 const home=w.part('nest',house)
 const caps=colour.map((_,i)=>w.part('nest roof'+i,b=>roof(b,i)))
 const bird=w.part('post owl',courier)
 const bridge=w.part('walkway',cable)
 for(const [i,{s,sign,d}] of nestPlots(w.course).entries()){
  const h=1.05+3.39*r(),size=.86+r()*.263
  for(const part of [home,caps[i%4]])w.at(part,s,d,h,-sign*1.136,size,2)
 }
 w.at(bridge,348,0,0,0,1,1)
 // Keep each lamp in its original socket as the birds turn to greet
 // approaching drivers. The verge perches step out of the tree roots.
 const ledge=w.part('courier lookout',b=>{
  b.glow(0,1.33,2,0xffc441,3.35,.237)
  b.drum(0,-.201,0,1.021,.081,rise(brass),16,1.086)
 })
 const stump=w.part('courier perch',b=>{
  b.glow(0,1.33,0,0xffc441,3.35,.237)
  b.drum(0,-1.124,0,.982,5.288,rise(0x99412b),12,1.083,0,3,2,.75)
  b.drum(0,1.491,0,1.242,.287,rise(brass),14)
 })
 w.at(ledge,347.8,-.753,8.064,-.24,1.47,1)
 w.at(bird,347.8,-.753,8.064,.434,1.47,1)
 for(const [s,d,h,rot,k,aim] of [[294.3,-18.71,2.106,.731,.943,.498],[395.82,22.06,1.78,-.679,.84,-.992]]){
  const p=w.course.at(s),q=offset(p,d),a=rot-p.yaw
  const x=q.x+2*k*sin(a),z=q.z+2*k*cos(a)
  w.place(stump,x,q.y+h,z,a,k,2)
  w.place(bird,x,q.y+h+1.83*k,z,aim-p.yaw,k,2)
 }
}
