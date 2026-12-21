import {CatmullRomCurve3,Vector3} from 'three'
import {type Clay,type Diorama,type V,pi,turn,white,gold,rise,tint} from './clay'
import {lathe} from './foliage'

// The guardian of Sun Court. A shell of rose porcelain, a winking sea dog
// and a crown of pearl-tipped spray. All co-ordinates are local to the pool.
const milk=0xfff7df,coral=0xff596f,rose=0xb62452,orange=0xff982d,mango=0xffc44c
const wine=0x611e3a,plum=0x371838,berry=0xf61555,gilt=0xffca34,light=0xffeb89
const reef=0x075579,sea=0x009497,aqua=0x23e8d5,foam=0xaffff2
const flat:V=[pi/2,0,0]
const centre=1.17

function arc(b:Clay,path:V[],r:number,col:number,n=7){
 for(let i=1;i<path.length;i++)b.strut(path[i-1],path[i],r,col,n)
}

function pedestal(b:Clay){
 // Throw the porcelain plinth in one continuous profile. The blue glaze
 // pools in the grooves between the rolled gold bands.
 const bands=[
  [-1.09,10.38,reef],[1.419,9.946,sea],[1.464,10.07,gold],[1.853,10.009,light],
  [2.012,9.788,sea],[3.696,7.816,0x7dddc4],[3.803,8.173,gold],[4.246,8.302,light],
  [4.642,8.096,gilt],[4.741,7.637,reef],[6.941,5.632,sea],[7.071,6.226,gold],
  [7.746,6.38,light],[8.092,6.399,0xffaf8e],[8.861,10.289,coral],[9.103,11.024,rose],
  [9.683,11.768,rose],[9.904,11.897,gold],[10.429,11.837,light],
  [10.543,11.616,sea],[10.601,11.313,aqua],[10.601,.02,aqua]
 ]
 const row=(v:number)=>bands[Math.round(v*(bands.length-1))]
 lathe(b,24,bands.length-1,(a,v)=>{
  const [y,r]=row(v)
  return [r*Math.sin(a),y,r*Math.cos(a)]
 },(_,v)=>row(v)[2])
}

// One twelfth of the shell, including the spillway beneath the fluted lip.
function shell(b:Clay){
 b.grid(10,7,(u,v)=>{
  const a=turn*(u-.5)/12,s=Math.sin(pi*u),r=3.1+(8.543+s*1.452)*v
  return [r*Math.sin(a),10.181+.69*s*v+1.04*v**3,r*Math.cos(a)]
 },(u,v)=>tint(tint(rose,0xff98a5,v),milk,Math.sin(pi*u)*v*.863))
 b.grid(10,2,(u,v)=>{
  const a=turn*(u-.5)/12,s=Math.sin(pi*u),r=11.649+s*1.454
  return [r*Math.sin(a),11.233+.69*s-.623*(1-v),r*Math.cos(a)]
 },(_u,v)=>tint(0xe57822,light,v))
 b.bulb(0,11.642,13.18,.596,.574,.568,milk,8,5)
 b.bulb(0,9.508,11.613,.926,.948,.737,rise(berry,.38),10,6)
 b.bulb(-.272,9.819,12.22,.174,.207,.088,0xffcdaf,6,4)
 // Use the same water as the falls. UV time starts on the back of the
 // rim and runs down to the foam, so the streaks follow the spill.
 b.wind=214
 b.grid(6,9,(u,v)=>{
  const d=1-1.18*v,a=(u-.5)*(.194+.04*d*d)+pi/12
  const r=12.276+1.927*Math.sin(d*1.527)+.131*Math.cos(11*u)
  const y=11.57-11.927*Math.max(0,d)**2+.137*Math.cos(9*u)+1.998*Math.min(0,d)
  return [r*Math.sin(a),y,r*Math.cos(a)]
 },(u,v)=>tint(0x01a8fc,0xd7fdfc,.18+.41*v+.33*Math.abs(2*u-1)),0,[.236,1,0])
 b.wind=216
 for(let j=-1;j<=1;j++){
  const a=pi/12+j*.099
  b.bulb(Math.sin(a)*14.27,.362,Math.cos(a)*14.27,1.079,.71+.238*(j+1),1.09,foam,7,4,a)
 }
 b.wind=0
}

// A rotating spray of low, curved jets. The advancing wave travels along
// the arc itself, leaving an air gap between each jet and the shell wall.
function spray(b:Clay){
 for(let i=0;i<2;i++)b.at(0,0,0,i*pi,()=>{
  b.wind=214
  lathe(b,8,18,(a,t)=>{
   const v=1-t,r=.454+.115*Math.cos(turn*v)
   const y=10.82*(1-v)+31.73*v*(1-v)
   const dy=20.91-63.46*v
   const z=11.37+6.173*v*(2-v),dz=12.346*(1-v)
   const inv=1/Math.hypot(dy,dz)
   return [r*Math.sin(a),y+dz*inv*r*Math.cos(a),z-dy*inv*r*Math.cos(a)]
  },(a,t)=>tint(0x0caceb,foam,.43+.34*Math.sin(a)+(1-t)*.21),0,[.134,1,0],true)
  b.wind=216
  for(let j=-1;j<=1;j++)b.bulb(j*.851,.43,17.53-.12*j,.943,1.267-.36*j,.995,white,7,5)
  b.wind=0
  b.ring(0,.168,17.54,1.96,.116,foam,14,flat)
 })
}

function fan(b:Clay){
 // The concave flutes shade from deep pink at the hinge to pearl at the rim.
 const rib=(u:number,v:number):V=>{
  const a=(u-.5)*2.991,pleat=Math.sin(u*pi*11)**2
  const r=(13.499+.97*pleat)*v
  return [r*Math.sin(a),9.82+r*Math.cos(a),-1.326-5.318*v+1.43*pleat*v]
 }
 b.grid(66,3,rib,(u,v)=>tint(0xa92566,0xffaaa1,.22+Math.sin(u*pi*11)**2*.46+v*.32))
 b.grid(66,1,(u,v)=>{
  const p=rib(u,.935+.071*v)
  p[2]+=.051
  return p
 },(_u,v)=>tint(gold,milk,v))
 for(let i=0;i<11;i++){
  const [x,y,z]=rib((i+.5)/11,.986)
  b.bulb(x,y,z,.398,.409,.424,milk,8,4)
 }
}

// A planar spine keeps the scale rows and split fin attached to the same
// bend. Each scale is a curved strip on the skin, never a flat decal.
function tail(b:Clay){
 const path=new CatmullRomCurve3([
  [-2.32,19.58,1.531],[-1.39,15.273,2.511],[3.496,13.841,2.86],
  [8.407,14.023,2.87],[12.537,16.86,2.33],[12.66,21.465,1.49]
 ].map(v=>new Vector3(...v)))
 function surface(a:number,t:number,pad=0):V{
  const p=path.getPointAt(t),dir=path.getTangentAt(t)
  const r=4.67-3.473*t+pad
  const w=Math.sin(a)*r/Math.hypot(dir.x,dir.y)
  return [p.x+dir.y*w,p.y-dir.x*w,p.z+r*Math.cos(a)]
 }
 b.grid(22,27,(u,v)=>surface(turn*(u-.5),v),(_u,v)=>tint(reef,sea,v))
 for(let j=0;j<8;j++){
  const start=.041+j*.109
  for(let k=-2;k<=2;k++){
   const angle=.678*(k+(j%2)*.5)
   b.grid(6,3,(u,v)=>{
    const end=start+.097+.04*Math.sin(pi*u)
    return surface(angle+(u-.5)*.684,start+(end-start)*v,.093+.092*v)
   },(u,v)=>v===1?tint(aqua,foam,.32):tint(j%2?0x009fbc:0x027391,aqua,v*.65+.31*Math.sin(u*pi)))
  }
 }
 b.grid(18,2,(u,v)=>surface(turn*(u-.5),.93+v*.039,.221),(_u,v)=>tint(gold,light,v))
 for(const s of [-1,1]){
  const blade=(u:number,v:number):V=>{
   const width=(.09+Math.sin(pi*v)**.82)*2.15
   const centre=12.66+s*(1.62*v+2.39*v*v)
   return [centre+(u-.5)*2*width,20.509+v*(s<0?10.64:8.33)+.707*s*u,
    1.63+1.25*Math.sin(pi*u)*Math.sin(pi*v)+.425*Math.sin(v*5.2)]
  }
  b.grid(12,12,blade,(u,v)=>tint(0x005aa6,0x58ffde,.082+.429*v+.434*Math.sin(u*pi)))
  for(const rib of [.024,.363,.618,.969]){
   b.grid(1,12,(u,v)=>{
    const q=blade(rib+(u-.5)*.04,v)
    q[2]+=.072
    return q
   },rib>.8||rib<.1?light:foam)
  }
 }
 b.bulb(12.66,20.789,1.693,1.32,1.023,1.24,sea,13,6)
}

function coronet(b:Clay){
 b.at(0,5.27,-.37,[.04,.17,.143],()=>{
  b.drum(0,.656,0,3.067,1.31,rise(0xffa215),20,1.05)
  b.ring(0,.228,0,3.021,.316,light,20,flat)
  b.ring(0,1.19,0,3.26,.167,light,20,flat)
  b.grid(48,5,(u,v)=>{
   const a=u*turn,r=3.16+.79*v
   return [Math.sin(a)*r,1.01+v*(1.524+1.263*Math.cos(a*6)),Math.cos(a)*r]
  },(_u,v)=>tint(0xed7b16,light,v))
  for(let j=0;j<6;j++)b.at(0,0,0,turn*j/6,()=>{
   b.bulb(0,3.987,3.91,.568,.582,.565,milk,9,5)
   b.bulb(0,.712,3.234,.361,.387,.284,j%2?berry:aqua,7,4)
  })
  b.bulb(0,1.632,3.682,.941,1.37,.517,0xc56421,10,6)
  b.bulb(0,1.678,3.951,.734,1.147,.474,0x09cecd,10,6)
  b.bulb(-.164,2.109,4.341,.162,.248,.083,white,8,4)
 })
}

function ear(b:Clay,s:number){
 b.at(5.419*s,2.636,-.38,[.085,-s*.27,-s*.455],()=>{
  const cup=(a:number,v:number):V=>{
   const k=(.821+.303*Math.sin(pi*v)-.746*v*v)*Math.min(1,.14+5*v)
   return [Math.sin(a)*2.968*k,6.79*v,Math.cos(a)*1.39*k]
  }
  b.grid(16,9,(u,v)=>cup(turn*(u-.5),v),(_u,v)=>tint(0xbf3d17,orange,v))
  b.bulb(0,6.723,0,.344,.332,.193,orange,7,5)
  b.grid(10,8,(u,v)=>{
   const p=cup((u-.5)*(1.07+.64*Math.sin(pi*v)),.206+.619*v)
   p[2]+=.083
   return p
  },(_u,v)=>tint(0xbb1747,0xff968d,v))
  if(s>0){
   b.ring(2.654,1.953,.21,.893,.188,gold,13)
   b.bulb(2.682,1.04,.289,.502,.548,.537,white,8,5)
  }
 })
}

function face(b:Clay){
 // Fulvous cheek tufts, a pearl blaze and a single conspiratorial wink.
 const profile=[
  [-5.081,1.44,milk],[-4.751,4.21,milk],[-3.513,6.04,milk],[-1.923,7.363,milk],
  [-1.467,7.421,orange],[.44,7.24,orange],[2.65,6.57,0xffac31],[4.51,5.24,mango],
  [5.678,3.39,mango],[6.214,1.02,orange],[6.318,.04,orange]
 ]
 const fur=(a:number,v:number):V=>{
  const [y,r]=profile[v]
  return [Math.sin(a)*r,y,Math.cos(a)*r*.803]
 }
 b.grid(28,10,(u,v)=>fur(turn*(u-.5),Math.round(v*10)),(_u,v)=>profile[Math.round(v*10)][2])
 b.grid(10,5,(u,v)=>{
  const p=fur((u-.5)*(.544-.374*Math.sin(pi*v)),4+Math.round(v*5))
  p[2]+=.086
  return p
 },milk)
 for(const s of [-1,1]){
  ear(b,s)
  b.bulb(4.987*s,-2.057,3.24,2.663,1.882,2.336,milk,14,7)
  b.bulb(5.215*s,-1.68,5.538,1.061,.553,.256,0xff978c,10,5,[0,.131*s,.067*s])
  b.bulb(2.907*s,2.416,4.74,.94,.407,.371,milk,9,4,[0,.212*s,.24*s])
  b.at(2.912*s,.423,5.21,.365*s,()=>{
   if(s<0){
    b.bulb(0,.071,0,1.064,1.277,.681,plum,13,8)
    b.bulb(-.285,.474,.576,.393,.399,.172,white,8,5)
    b.bulb(.352,-.357,.603,.138,.145,.076,light,7,4)
   }else{
    arc(b,[[-.984,-.201,.33],[-.43,.194,.469],[.099,.36,.471],[.72,.258,.397],[1.262,-.131,.18]],.214,plum)
    b.bulb(-.984,-.201,.33,.209,.217,.212,plum,7,4)
    b.bulb(1.262,-.131,.18,.209,.217,.212,plum,7,4)
    b.strut([.574,.301,.36],[1.105,.662,.219],.137,plum,6,.295)
   }
  })
 }
 b.bulb(0,-2.997,5.742,2.105,1.639,.988,wine,14,8)
 b.bulb(.207,-3.906,6.51,1.225,1.129,.493,coral,12,7)
 b.bulb(.211,-3.567,7.013,.071,.419,.05,rose,7,4)
 for(const s of [-1,1]){
  b.bulb(1.227*s,-1.623,5.815,1.811,1.442,1.618,milk,13,7)
  for(const [x,y] of [[1.38,-1.39],[1.787,-1.752],[1.111,-1.921]])
   b.bulb(s*x,y,7.343,.102,.106,.094,0xaf694a,6,4)
 }
 b.bulb(0,-.616,7.261,1.212,.857,.935,plum,13,7)
 b.bulb(-.339,-.285,8.016,.331,.151,.101,0xa97584,7,4)
 coronet(b)
}

function sceptre(b:Clay){
 b.at(-11.021,20.615,4.264,[.042,0,.182],()=>{
  b.drum(0,.968,0,.362,20.428,rise(gold),10)
  b.bulb(0,-9.103,0,.721,.876,.676,gold,9,5)
  for(const y of [-1.683,1.601,9.68])b.drum(0,y,0,.556,.497,light,9)
  b.polygon([[-.424,10.564],[-2.037,10.857],[-3.462,12.492],[-3.726,14.83],[-4.242,14.52],
   [-3.826,17.29],[-2.062,15.068],[-2.72,15.21],[-2.557,13.135],[-1.632,11.961],
   [-.413,11.714],[-.413,16.608],[-1.129,16.574],[0,19.292],[1.129,16.574],[.413,16.608],
   [.413,11.714],[1.632,11.961],[2.557,13.135],[2.72,15.21],[2.062,15.068],[3.826,17.29],
   [4.242,14.52],[3.726,14.83],[3.462,12.492],[2.037,10.857],[.424,10.564]],-.326,.652,gilt,.145)
  b.bulb(0,11.435,.026,1.292,1.509,.716,light,11,6)
  b.bulb(0,11.434,.552,.934,1.171,.616,berry,10,6)
  b.bulb(-.329,11.876,1.008,.241,.269,.146,white,7,5)
  b.bulb(0,17.153,.491,.346,.663,.279,aqua,8,5)
 })
}

function bib(b:Clay){
 // A continuous section joins the fin, the enamel belt and the pearl bib.
 const bands=[
  [18.061,5.18,2.16,sea],[18.25,5.331,2.16,0xeca117],[18.726,5.341,2.16,light],
  [18.862,5.158,2.14,gilt],[18.97,5.146,2.134,orange],[20.21,5.07,1.956,orange],
  [21.11,4.89,1.746,orange],[21.22,5.022,1.746,gilt],[21.42,5.051,1.746,light],
  [21.53,4.977,1.746,berry],[23.446,4.23,1.498,rose]
 ]
 b.grid(24,bands.length-1,(u,v)=>{
  const [y,r,z]=bands[Math.round(v*(bands.length-1))]
  const a=turn*(u-.5)
  return [-2.302+r*Math.sin(a),y,z+.962*r*Math.cos(a)]
 },(u,v)=>{
  const colour=bands[Math.round(v*(bands.length-1))][3]
  return colour===orange&&Math.abs(.5-u)<.121?milk:colour
 })
 b.bulb(-2.336,20.741,6.566,1.155,1.178,.514,gold,11,7)
 b.disc(-2.336,20.741,7.113,.989,white,10,15)
}

function guardian(b:Clay){
 tail(b)
 bib(b)
 b.at(-2.29,26.914,1.45,[.028,.032,-.087],()=>face(b))
 // One paw holds the trident. The other presents a little pink paw-print.
 b.strut([-5.334,20.129,1.81],[-10.234,20.421,4.187],1.782,rise(orange,.27),12,.714)
 b.strut([-9.008,20.338,3.592],[-9.696,20.399,3.93],1.496,rise(gold,.392),12,.985)
 b.bulb(-10.94,20.511,4.289,1.801,1.704,1.816,milk,12,7)
 for(let j=-1;j<=1;j++)b.bulb(-11.214+j*.712,20.321,5.659-.153*j*j,.489,1.018,.437,milk,8,5)
 sceptre(b)
 b.strut([1.287,19.523,2.288],[5.605,21.14,5.159],1.643,rise(orange,.316),12,.804)
 b.at(5.523,21.884,5.66,[.091,.302,-.341],()=>{
  b.drum(0,-1.017,-.657,1.493,.638,gold,12)
  b.bulb(0,.187,0,1.945,1.734,1.398,milk,13,7)
  for(let i=-1;i<=1;i++){
   b.bulb(1.193*i,1.679-.431*i*i,.126,.792,1.049,.997,milk,10,6)
   b.bulb(1.176*i,1.725-.396*i*i,1.066,.486,.583,.254,coral,8,5)
  }
  b.bulb(0,.076,1.284,1.012,.74,.278,coral,10,5)
 })
}

export function fountain(w:Diorama){
 const x=317,z=14
 const base=w.part('Sun Court shell dais',pedestal)
 const lip=w.part('Sun Court pearl and rill',shell)
 const jets=w.part('Sun Court water crown',spray)
 const throne=w.part('Sun Court rose shell',fan)
 const nymph=w.part('Sun Court mermaid',guardian)
 w.place(base,x,0,z)
 for(let i=0;i<12;i++)w.place(lip,x,0,z,turn*i/12)
 for(let i=0;i<4;i++)w.place(jets,x,0,z,i*pi/4,1,11)
 w.place(throne,x,0,z,centre,[.856,1,.80])
 w.place(nymph,x,.57,z,centre,.924,12)
}
