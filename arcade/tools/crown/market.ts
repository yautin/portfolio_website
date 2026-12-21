import {Clay,Diorama,cream,white,wood,navy,teal,red,gold,blue,pi,shade,rise,turn,tint} from './clay'
import {bush} from './land'
import {casement,storefront,patisserie} from './interiors'
import {swag} from './pageant'
import {flag,lancet} from './royal'
import {rng} from '../../packages/platform/math'

const palms=[0xffd471,0xff8e66,0x72d9c2,0xffc8cb,0x7ac8e8,0xffe18c]
const awning=[0xe83d28,0x0097ac,0xff9321,0x156eb5,0xd9396c,0x00ab8c]
const frame=0x64334a
// Taut canvas with a rolled leading edge. The stripes meet at identical
// vertices, including where each fluted scallop crosses the sewn hem.
function canopy(b:Clay,c:number,count:number,width:number,back:number,front:number,top:number,lip:number){
 const pitch=width/count,drop=Math.min(.358,pitch*.42)
 const riseAt=(v:number)=>lip+(top-lip)*v+.138*Math.sin(pi*v)
 for(let j=0;j<count;j++){
  const stripe=j%2?0xfff3d8:c
  const x=(u:number)=>(j+u)*pitch-width*.5
  b.grid(1,4,(u,v)=>[x(u),riseAt(v),front-(front-back)*v],rise(stripe,.09))
  b.grid(6,3,(u,v)=>{
   const curve=Math.sin(pi*u)**.76,hem=v===0?0:v<.5?.045:.061
   return [x(u),v===1?lip:lip-.163-curve*drop+hem,front+.03*curve*(1-v)]
  },(_,v)=>v<.5?0xffda80:shade(stripe,v===1?.94:1.06))
 }
 for(const s of [-1,1]){
  b.grid(1,4,(u,v)=>[s*width*.5,u?riseAt(v):lip,front-(front-back)*v],
   u=>u?shade(c,.89):shade(c,.62),0,[1,1,0],s>0)
  b.box(s*(width*.5-.057),lip-.068,(back+front)*.5,.094,.112,front-back-.02,0xce8438)
 }
}
function paned(b:Clay,x:number,y:number,z:number,c:number,bloom:number,mini:boolean){
 casement(b,x,y,z-.079)
 if(mini){
  // The maritime side uses broad slatted shutters, deep ledges and
  // thinner frames than the pastry shops in the market.
  b.box(x,y-1.113,z+.133,2.614,.219,.502,cream)
  for(const s of [-1,1])b.box(x+s*1.061,y,z+.093,.395,2.124,.226,shade(c,1.29),[0,-s*.49,0],3,1)
  return
 }
 for(const s of [-1,1]){
  b.box(x+s*1.124,y,z,.519,2.032,.146,c)
  b.grid(1,12,(u,v)=>{
   const raised=Math.round(v*12)%2
   return [x+1.124*s+(u-.5)*.398,y+(v-.5)*1.734+.076*raised,z+.079+.076*raised]
  },(_,v)=>shade(c,Math.round(v*12)%2?1.21:.68))
 }
 b.box(x,y-1.073,z+.116,2.067,.189,.39,0xffebc9)
 b.box(x,y+1.042,z+.091,1.838,.151,.334,white)
 if(bloom){
  b.box(x,y-1.242,z+.325,1.744,.392,.616,rise(0xc05b34,.33))
  b.box(x,y-1.093,z+.325,1.864,.122,.711,0xffb462)
  for(let j=-1;j<=1;j++){
   const h=j===0?.099:.016*j
   b.bulb(x+.543*j,y-.99+h,z+.445,.418,.264,.274,rise(0x43ad5a),6,3)
   b.bulb(x+.515*j+.083,y-.828+h,z+.522,.205,.201,.204,j===0?cream:bloom,6,4)
   b.bulb(x+.497*j-.123,y-.941+h,z+.643,.129,.139,.12,bloom,5,3)
  }
 }
}
function snack(b:Clay,type:number,y:number,z:number){
 b.at(0,y,z,0,()=>{
  if(type===0){
   // chocolate biscuit
   b.drum(0,0,0,1.514,.481,0xb55a2a,24,1,[pi/2,0,0])
   b.grid(24,2,(u,v)=>{
    const r=1.516-.233*v
    return [Math.cos(turn*u)*r,Math.sin(turn*u)*r,.234+.127*Math.sin(v*pi*.5)]
   },(_,v)=>tint(0xc56921,0xffbe5b,v))
   b.disc(0,0,.359,1.289,rise(0xffbf5c,.22),0,24)
   for(let i=0;i<12;i++){
    const a=2.4*i,r=i%3*.287+.484
    b.drum(Math.cos(a)*r,Math.sin(a)*r,.417,.161,.123,0x743323,7,.72,[pi/2,0,0])
   }
  }else if(type===1){
   b.ring(0,0,0,1,.481,0xffaa28,24)
   b.ring(0,0,.187,1.012,.419,0xff7a9f,24)
   for(let j=0;j<24;j++){
    const a=turn*j/24,r=j%2?1.13:.88
    b.box(Math.cos(a)*r,Math.sin(a)*r,.581,.231,.074,.075,[gold,white,blue,teal][j%4],[0,0,j])
   }
  }else if(type===2){
   b.round(0,0,0,3.32,.942,.558,.32,cream)
   for(const s of [-1,1])for(const h of [-1,1])
    b.bulb(1.51*s,.364*h,0,.64,.64,.483,cream,9,6)
  }else if(type===3){
   b.drum(0,-.558,0,.098,2.33,0xf7ac38,12,8.46)
   b.drum(0,.012,0,.673,.213,0xffcb59,12,1.14)
   b.bulb(0,.715,0,1.103,.956,1.101,0xffc6cb,14,7)
   b.bulb(.15,1.671,0,.417,.41,.417,rise(red),10,6)
  }else if(type===4){
   // A pair of cherries silhouettes cleanly against the hip roof.
   for(const s of [-1,1]){
    b.strut([s*.819,-.243,0],[-.065,1.684,0],.096,0x46673a,7,.84)
    b.bulb(.836*s,-.567-.134*s,0,.907,.889,.676,rise(s>0?0xe62246:red,.39),12,7)
    b.bulb(.836*s-.262,-.212-.134*s,.563,.105,.169,.048,0xffd8bf,6,4,[0,0,-.49])
   }
   b.bulb(.536,1.419,0,.822,.342,.255,rise(0x79b734),8,5,[0,0,-.44])
  }else{
   // The small pastry inside the window enlarged for the bridge view.
   b.drum(0,-.203,0,1.24,1.442,rise(0xa64829),18)
   b.drum(0,-.308,0,1.256,.212,cream,18,1,0,0,1,1,true)
   b.drum(0,-.977,0,1.292,.164,gold,18,1.08)
   b.grid(24,2,(u,v)=>{
    const a=turn*u,r=v===1?0:1.279
    return [r*Math.sin(a),v===0?.247-.136*Math.cos(a*8):.598,r*Math.cos(a)]
   },rise(0xff78a4))
   b.bulb(0,.889,0,.481,.459,.457,rise(red),9,6)
   b.strut([0,1.252,0],[.348,1.712,-.08],.063,0x507049,6,.861)
   b.bulb(.533,1.532,-.08,.339,.141,.099,0x85c53b,6,4,[0,0,.237])
  }
 },[1.069,1.069,.876])
}
function roof(b:Clay,c:number,edge:number,h:number,i:number,mini:boolean){
 // The downhill approach and the turn out of the port both reveal the
 // back of the row. Close the attic and wrap the sill around the corner.
 for(const s of [-1,1]){
  b.box(s*4.38,h*.5,0,.307,h,.32,cream)
  b.box(s*4.38,h*.5,-7.98,.307,h,.32,cream)
 }
 b.box(0,h-.214,-4,9.33,.389,8.748,cream)
 b.box(0,h-.446,-4,9.19,.135,8.542,0xcc7449)
 b.box(0,4.43,-8,8.947,.32,.293,cream)
 for(let y=6.5;y<h-2;y+=3.448)for(const s of [-1,1]){
  const x=s*1.83
  b.face(x,y,-8.035,2.04,2.17,cream,0,pi)
  b.face(x,y,-8.073,1.752,1.913,rise(0x396790),0,pi)
  b.wind=238
  b.face(x,y,-8.091,1.752,1.913,white,0,pi)
  b.wind=0
  b.face(x,y,-8.116,.11,1.93,navy,0,pi)
  b.face(x,y+.161,-8.116,1.77,.103,navy,0,pi)
 }
 if(i===1||i===4||mini&&i===2){
  // Hip roofs and painted cornices break up the pitched roof parade.
  for(let j=0;j<4;j++)b.at(0,h,-4,j*pi*.5,()=>{
   const w=j%2?4.406:4.913,d=j%2?4.913:4.406
   b.grid(1,1,(u,v)=>[(u-.5)*2*(w-v*1.874),v*2.74-.081,d-v*1.874],rise(edge),4,[2.86,1,0])
   b.box(0,-.13,d-.11,w*2,.251,.246,shade(edge,.66))
  })
  b.box(0,h+2.738,-4,6.36,.325,5.362,shade(edge,.739))
  b.box(0,h+2.926,-4,5.941,.104,4.903,0xf0ac49)
 }else{
  for(const z of [0,-8])b.grid(2,1,(u,v)=>[(u-.5)*8.87,h-.094+v*3.694*(1-Math.abs(u-.5)*2),z],c,0,[1,1,0],z<0)
  for(const s of [-1,1]){
   b.box(s*2.49,h+1.745,-3.719,6.44,.357,9.32,edge,[0,0,-s*.638],4,1.47)
   for(const z of [.929,-8.341])b.box(s*2.49,h+1.644,z,6.478,.417,.268,cream,[0,0,-s*.638])
   b.box(s*2.97,h+.562,.097,.201,1.587,.279,wood)
  }
  b.box(0,h+3.723,-3.696,.449,.443,9.462,shade(edge,.73))
  if(mini){
   b.disc(0,h+1.328,.076,.93,cream)
   b.disc(0,h+1.328,.103,.737,navy)
   b.wind=238
   b.disc(0,h+1.328,.131,.718,white)
   b.wind=0
   for(const r of [0,pi/2])b.box(0,h+1.328,.156,.132,1.544,.133,cream,[0,0,r])
  }
 }
 const x=i%2?-2.558:2.558
 b.box(x,h+2.18,-4.84,1.184,3.25,1.25,0xc16947,0,6,1.224)
 b.box(x,h+3.47,-4.84,1.33,.166,1.406,0x8d423a)
 b.box(x,h+3.864,-4.84,1.442,.323,1.561,cream)
 b.box(x,h+4.044,-4.84,1.094,.058,1.121,frame)
}
export function facade(b:Clay,i:number,mini=false){
 const c=palms[i%palms.length],colour=awning[i%6]
 const floors=[2,3,2,3,3,2][i%6]
 const h=floors*3.448+5.22
 const tile=[0xe9512b,0x1286ba,0xe33a3d,0x5478c1,0x177895,0xcd3654][i%6]
 storefront(b,h,c,shade(frame,1.096),i,mini)
 roof(b,c,tile,h,i,mini)
 // The roof road passes above the ground-floor shopfronts. Carry
 // the parapets and shutters around the exposed return walls.
 for(const k of [-1,1])b.at(k*4.445,0,-4,k*pi/2,()=>{
  b.box(0,.248,0,8.08,.651,.233,frame)
  b.box(0,4.43,0,8.133,.32,.293,cream)
  b.box(0,2.326,.063,7.675,3.513,.043,shade(colour,.714))
  for(const s of [-1,1]){
   casement(b,s*2.334,2.292,.089,true)
   for(let j=0;j<floors;j++)paned(b,s*1.953,6.527+3.451*j,.086,shade(colour,.79),0,true)
  }
  b.ring(0,2.354,.188,.721,.108,gold,12)
  b.disc(0,2.354,.192,.672,white,i%2?10:12,15)
 })
 for(let j=0;j<floors;j++){
  const y=6.508+3.456*j
  for(let a=-1;a<2;a++){
   const bloom=(j===0&&a!==0||i%2===1&&j===1&&a===0)?[0xff5392,red,0xffb422][i%3]:0
   paned(b,a*2.782,y,.095,shade(colour,.739),bloom,mini)
  }
 }
 const door=tint(colour,mini?navy:frame,.348)
 b.box(0,1.81,.28,2.286,3.566,.293,shade(door,.564))
 for(const s of [-1,1])b.box(s*1.154,2.002,.39,.166,4.153,.371,cream)
 b.box(0,3.169,.439,2.181,.185,.184,cream)
 b.box(0,1.566,.425,1.924,2.716,.135,rise(door))
 // Raised stiles and two bevelled panels, repeated on each painted door.
 for(const s of [-1,1])b.box(s*.906,1.584,.524,.153,2.686,.079,rise(door))
 for(const [y,w,ht] of [[.951,.659,.51],[2.098,.774,.681]]){
  b.grid(4,3,(u,v)=>{
   const r=(v===0||v===1)?0:.033,shrink=v*.121
   return [(u===0||u>=.75?-1:1)*(w-shrink),y+(u===.5||u===.75?1:-1)*(ht-shrink),.504+r]
  },(_,v)=>v===0?shade(door,.7):v===1?shade(door,.443):tint(door,cream,.206))
 }
 b.wind=207
 b.disc(.654,1.328,.546,.191,0x7f3f22,0,12)
 b.disc(.654,1.328,.556,.169,0xf5aa36,0,12)
 b.bulb(.654,1.328,.681,.129,.129,.151,(u,v)=>tint(0xa65020,cream,v**2+.48*Math.exp(-120*((u-.185)**2+(v-.591)**2))),9,5)
 b.wind=0
 // A little brass-framed sight glass above each handle.
 b.disc(0,2.098,.505,.427,navy,0,16)
 b.wind=207
 b.grid(20,3,(u,v)=>{
  const a=turn*u,r=.526-.145*v
  return [Math.cos(a)*r,2.098+Math.sin(a)*r,v>0&&v<1?.616:.519+.034*v]
 },(u,v)=>v===0||v===1?0x92441a:tint(0xff9d28,0xffefa9,.51+.47*Math.sin((u-.03)*turn)))
 b.wind=238
 b.disc(0,2.098,.558,.41,white,0,20)
 b.wind=207
 b.box(0,.951,.527,.963,.183,.081,rise(0xffc548,.53))
 b.face(0,.951,.583,.816,.081,navy)
 b.wind=0
 b.box(0,.471,.541,1.656,.11,.045,rise(0xffbb5c,.37))
 // A full-depth threshold sits into the sloping pavement. The cap and
 // riser share one casting so the downhill end never hangs in mid-air.
 b.box(0,-.284,.52,2.496,1.036,.719,wood)
 b.box(0,.235,.526,2.543,.121,.756,cream)
 if(mini){
  const trim=[0x238289,navy,0xe55132,0xf3a320,0x1478bf][i%5]
  b.box(0,.161,.133,8.79,.458,.881,wood)
  b.box(0,4.529,.54,8.963,.343,.861,cream)
  canopy(b,trim,9,8.59,.365,1.89,4.44,3.851)
  for(const x of [-3.96,3.96])b.box(x,1.967,.477,.251,3.831,.221,trim)
  return
 }
 b.box(0,4.457,.38,8.953,.261,.779,cream)
 canopy(b,colour,i%2?9:11,8.6,.321,2.49,4.389,3.643)
 const mount=i===1||i===4?-.742:0
 b.box(0,h+.916+mount,.641,.312,.439,1.362,wood)
 snack(b,i,h+.916,1.311)
 if(i%2===0){
  b.box(0,4.961,.641,6.7,.303,1.461,0xe0a473)
  b.box(0,5.776,1.306,6.62,.141,.188,rise(wood))
  b.box(0,5.126,1.306,6.62,.112,.138,wood)
  for(const s of [-1,1])b.box(s*3.19,5.776,.652,.154,.141,1.305,wood)
  for(let j=-6;j<=6;j++)b.drum(j*.53,5.453,1.306,.054,.598,wood,6,1,0,0,1,1,true)
 }
}
function stall(b:Clay,i:number){
 const c=awning[i],timber=0xad502c
 for(const s of [-1,1]){
  b.box(1.901*s,1.564,-.927,.174,4.112,.184,timber)
  b.box(1.901*s,1.531,1.033,.174,3.471,.184,timber)
  b.box(1.901*s,2.932,1.033,.211,.156,.226,gold)
 }
 b.box(0,1.834,-1,3.864,3.212,.096,0xbe753b,0,3,1.5)
 b.box(0,.371,0,3.908,1.693,2.284,timber,0,3,2)
 b.box(0,1.254,0,4.069,.187,2.437,0xffcc7f)
 b.box(0,1.092,1.187,3.952,.204,.119,wood)
 b.box(0,3.209,1.063,4.132,.116,.195,0x813e2c)
 canopy(b,c,7,4.392,-1.432,1.687,3.657,3.155)
 for(let j=-1;j<=1;j++){
  const kind=(i+j+1)%3,col=[0xf82b32,0xffb319,0x9adb34][kind],x=1.218*j
  b.box(x,1.504,.452,1.161,.302,.987,0x9e5129)
  b.box(x,1.616,.452,1.18,.103,1.071,0xffb867)
  b.face(x,1.505,.957,.464,.065,wood)
  for(let k=0;k<6;k++){
   const dx=x+(k%3-1)*.358,y=1.738+.138*(k%2),z=.25+.421*(k%2)
   const height=kind===2?.277:.222
   b.bulb(dx,y,z,.218,height,.237,rise(col,.353),7,k%2?5:4)
   if(k%2){
    const dir=(j+k)%3?1:-1
    b.bulb(dx+dir*.084,y+height,z,.143,.044,.078,0x7fbc2b,5,3,[0,.14,.489*dir])
   }
  }
 }
}
// Curved bead, keystone and fanlight over the three bays of the town
// hall. The raised seam masks the edge of the semicircular glass backing.
function fanlight(b:Clay,x:number,y:number,z:number,w:number,h:number,centre=false){
 const r=w*.5,H=h-r
 lancet(b,x,y,z,w,h,centre?0x4e3552:navy)
 b.at(x,y+H,z+.184,0,()=>{
  b.grid(18,3,(u,v)=>{
   const a=(u-.5)*pi,d=r-.07+.349*v
   return [Math.sin(a)*d,Math.cos(a)*d,v===1?-.201:.133*Math.sin(v*pi)]
  },(_,v)=>v===0?gold:v===1?0xc47f46:cream)
  b.box(0,r+.113,.076,.541,.657,.336,gold)
  for(const s of [-1,1]){
   b.box(s*(r+.092),-H*.5,.015,.321,H+.075,.296,cream)
   b.box(s*(r+.083),.06,.04,.479,.278,.36,0xffbb54)
   b.box(s*(r+.082),-H+.014,.024,.492,.476,.39,0xffcc91)
  }
  for(let j=-2;j<=2;j++){
   const a=j*.61
   b.box(Math.sin(a)*r*.736,Math.cos(a)*r*.736,.034,.093,r*.541,.116,0xffc473,[0,0,-a])
  }
  if(centre){
   b.box(0,.003,.031,w,.119,.143,0xffbb64)
   for(const s of [-1,1]){
    b.box(s*r*.721,-H*.5,.013,.133,H,.18,0xffbb64)
    b.box(s*.409,-H*.614,.066,.137,.945,.169,gold)
   }
   b.box(0,-H+.402,.076,w+.81,.412,1.399,cream)
   b.box(0,-H-.167,.146,w+1.166,.744,1.633,0xcf7347)
  }
 })
}
export function market(w:Diorama){
 const random=rng(2719)
 const shops=palms.map((_,i)=>w.part('shop'+i,b=>facade(b,i)))
 const displays=[0,1].map(i=>w.part('patisserie'+i,b=>patisserie(b,i)))
 const stalls=palms.slice(0,4).map((_,i)=>w.part('produce'+i,b=>stall(b,i)))
 // A short sign and a suspended pastry frame the entrance to each run of
 // stalls. Leave a broad opening across the square for the town clock.
 // Share the shop's transform so a sign fits the narrow strip between
 // shutters even on the inside of the bend. A second stay braces the arm.
 const signs=[0,1,2,3].map(i=>w.part('hanging pastry'+i,b=>b.at(1.391,0,0,0,()=>{
  b.box(0,7.271,.165,.238,3.343,.417,frame)
  for(const y of [5.806,8.768])b.box(0,y,.218,.327,.195,.462,gold)
  b.strut([0,8.73,.188],[0,8.73,5.038],.127,frame,8)
  b.strut([0,6.241,.229],[0,8.73,2.236],.098,gold,6)
  b.strut([0,8.73,4.389],[0,[7.37,7.382,6.431,7.509][i],4.389],.091,gold,8)
  b.bulb(0,8.73,5.165,.224,.225,.246,gold)
  b.at(0,0,4.389,pi*.5,()=>snack(b,i,6.136,0),[1.066,1,.86])
 })))
 const ribbon=w.part('stall garland',b=>swag(b,30,1.284,true))
 for(const s of [151,248])w.at(ribbon,s,0,15.17,0,[1,.85,1],1)
 for(const side of [-1,1]){
  for(let j=0,s=148+(side+1)*4;j<13&&s<275;j++){
   const p=w.course.at(s),street=-side*pi*.5
   const d=side*(p.width+7.1+random()*1.153)
   const size=.917+.184*random()
   const height=.809+.342*random()
   const plaza=side===1&&s>221&&s<244
   if(!plaza){
    const id=(j+(side===1?2:0))%6
    w.at(shops[id],s,d,-.1,street,[size,height,1],1)
    w.at(displays[id%2],s,d,-.1,street,[id<3?size:-size,height,1],1)
    if((side===1?j===2||j===3||j===7:j===1||j===5||j===6||j===10)){
     w.at(stalls[(j+side+1)%4],s-2.73,side*(p.width+3.625),.192,street,.943,2)
    }
    if(side===1?(j===3||j===7):(j===1||j===5||j===10)){
     w.at(signs[side===1?(j===3?1:2):j===5?3:0],s,d,-.1,street,[size*side,1,1],1)
    }
   }
   s+=10*size/(1-p.curve*d)
  }
 }
 const clock=w.part('clock',b=>{
  b.box(0,10,0,8,25,8,rise(0xe9975b),0,6,4)
  for(const y of [14,22,30])b.box(0,y,0,8.55,1.143,8.55,cream)
  b.box(0,26,0,7.84,7.635,7.84,cream)
  for(let i=0;i<4;i++)b.at(0,0,0,i*pi/2,()=>{
   lancet(b,0,11.32,4.129,4.7,9.296)
   const profile=[1.546,1.614,1.269,1.086,.99,.952,.884,.724,.29]
   b.grid(18,8,(u,v)=>{
    const a=u*turn,r=profile[Math.round(v*8)]
    return [r*Math.sin(a),12.059+v*3.137,4.81+r*Math.cos(a)]
   },(u,v)=>tint(0xcb6815,0xffde59,(v===.125?.89:.58)+.253*Math.cos((u+.134)*turn)))
   b.disc(0,12.059,4.81,1.548,0x8c431e,0,18,[pi/2,0,0])
   b.drum(0,13.147,4.81,1.224,.176,0xffea83,18,.929,0,0,1,1,true)
   b.bulb(0,11.86,4.81,.419,.526,.455,wood)
   b.box(0,15.942,4.81,.371,2.433,.356,wood)
   b.box(0,16.961,4.789,3.698,.379,1.396,wood)
   for(const s of [-1,1])b.box(s*1.541,16.96,4.786,.186,.45,1.458,gold)
   for(const s of [-1,1])b.drum(s*3.407,10,4.074,.498,23.372,cream,10)
   fanlight(b,0,1.264,4.168,4.817,7.891,true)
   b.crest(0,6.59,4.511,1.382)
   b.box(0,9.85,4.05,8.47,.433,.639,gold)
   for(const s of [-1,1]){
    b.drum(3.36*s,5,4.1,.57,10,0xd06837,12,.864)
    b.drum(3.36*s,1.072,4.1,.679,1.725,cream,10)
    for(const y of [1.985,9.464])b.drum(3.36*s,y,4.1,.739,.354,gold,10)
   }
   b.disc(0,26,4.138,3.142,cream,0,30)
   b.ring(0,26,4.139,3.159,.26,gold)
   b.grid(32,1,(u,v)=>{
    const a=turn*u,r=2.176+.053*v
    return [Math.sin(a)*r,26+Math.cos(a)*r,4.17]
   },0xde9451)
   for(let j=0;j<12;j++)b.box(2.611*Math.sin(j*pi/6),26+2.611*Math.cos(j*pi/6),4.17,j%3?.15:.239,.426,.184,navy,[0,0,-j*pi/6])
   b.box(.777,26.22,4.29,1.98,.21,.28,navy,[0,0,.27])
   b.box(-.65,26.7,4.29,.23,2.296,.28,navy,[0,0,.749])
   b.disc(0,26,4.44,.273,navy)
   b.disc(0,26,4.453,.209,red)
   b.wind=242
   b.disc(0,26,4.462,3.048,white,0,30)
   b.wind=0
  })
  b.drum(0,34,0,6.36,8.45,rise(0x008fad),4,.045,[0,pi/4,0],4,5,2)
  b.drum(0,30.555,0,6.28,.249,gold,4,.978,pi/4)
  b.drum(0,30.885,0,6.32,.416,navy,4,.913,pi/4)
  flag(b,0,38,0,1.727)
 })
 w.place(clock,147.74,5.653,-119.294,-1.794,1.042,0)
 const kiosk=w.part('clock arcade',b=>{
  b.box(0,4,0,20.79,11.5,6.597,rise(0xffc578),0,6,5)
  for(const s of [-1,1]){
   b.box(s*9.46,4.12,3.378,.429,11.21,.43,cream)
   b.box(s*7.53,9.662,0,5.92,1.481,7.67,0xe47351)
   b.box(s*7.53,8.854,0,6.02,.448,7.79,cream)
   fanlight(b,s*7.237,1,3.387,3.468,7)
   b.crest(s*7.237,6.217,3.65,1.05,12)
   b.at(s*7.543,2.719,4.167,0,()=>bush(b,4),[1.096,1.284,1.34])
   b.box(s*7.543,1.067,4.46,5.976,3.171,2.378,0xe08b52,0,6,1.65)
   b.box(s*7.543,2.548,4.46,6.223,.246,2.566,gold)
   b.box(s*7.543,2.805,4.46,6.366,.331,2.779,cream)
  }
 })
 w.place(kiosk,147.74,5.653,-119.294,-1.794,1,1)
}
