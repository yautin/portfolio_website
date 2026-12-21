import {boosterPaint} from '../../packages/long-dog-grand-prix/crown/boosters'
import {Diorama,type Clay,teal,cream,sand,gold,red,wood,oak,navy,white,pi,tint,shade,type V} from './clay'
import {sidePaths} from './crossings'
import {offset,edgeBreaks,flowerPad,turf,canopy,court,takeoff,rampRun,lip,type PathPoint,type Site} from '../../packages/long-dog-grand-prix/crown/course'
import {mailTrim,office} from './mail'
import {knoll,grass,shoulder} from './land'
import {clamp,mix,smooth} from '../../packages/platform/math'

const beds:Record<Site,[number,number,number,number,number]>={
 gardens:[1,0xffefdb,0xf52f36,0xffffea,5],
 market:[2,0xffefd8,0xe62e23,0xfff0c6,6],
 woods:[1,0xedae80,0xffc521,0x6e3728,5],
 mills:[1,0xffdfa3,0xf64620,0xffffdc,5],
 castle:[7,0xc3b1cf,0x714595,gold,6],
 falls:[7,0xffefed,0x009bd1,0xfff6ae,6],
 harbour:[3,0xffdfce,0x238bb3,white,3],
 home:[2,0xfffced,red,0xffeecc,5]
}
const siteDepth=(site:Site)=>site==='woods'?.39:0
const split=(n:number)=>Math.ceil(n)
// Roll the upper meadow into the adjoining hillside. A rider looking
// down from the bell jump can see both the verge and the bluff below it.
function settle(s:number,a:number,g:number){
 const weight=smooth(1782,1761,s)*smooth(1707,1724,s)
 return weight*(1.38*smooth(g+.62,g+6.3,a)+8.869*smooth(g+2.06,g+8.977,a))
}
export function road(w:Diorama){
 const c=w.course
 const zero=c.launch
 const sections=[0,...c.boundaries,zero-16,zero,zero+78,...edgeBreaks,c.marks[25],c.marks[35],
  canopy.start+38,canopy.end-38,court.start+48,court.end-48,c.length].sort((a,b)=>a-b)
 function mesh(start:number,end:number,upper=false){
  const length=end-start
  const mid=(start+end)/2
  const site=upper?'falls':c.site(mid)
  const fork=c.fork(mid)
  const upperPier=c.tower(mid)
  const outside=(s:number)=>!upper&&c.edge(mid,s)
  const junction=(s:number)=>fork&&(fork===court&&s>0||mid-fork.start<(fork===court?48:38)&&s>0||
   fork.end-mid<(fork===court?48:38)&&s===fork.exit)
  const envelope=(p:PathPoint)=>fork?c.bounds({...p,s:clamp(p.s,fork.start+.0001,fork.end-.0001)}):{lo:-p.width,hi:p.width}
  const lo=(p:PathPoint)=>upper?2.34:envelope(p).lo
  const hi=(p:PathPoint)=>upper?10.6:envelope(p).hi
  const ramp=start>=zero-16&&end<=zero
  const bridge=site==='harbour'||site==='falls'||upper
  const rocky=site==='woods'||site==='mills'
  const [tile,tone,line,other,side]=upperPier?[2,0xffe1bd,0x007e98,0xffcc39,6]:beds[site]
  const n=Math.max(1,Math.ceil(length/(fork||upperPier||mid>1650?1:1.41)))
  // The finish camera looks across this rail. Give the near side its
  // own render group so the photo can see a racer against the kerb.
  const foreground=(side:number)=>side>0&&(start<39||end>c.length-49)
  const idx=w.part('road '+start+upper,b=>{
   const pts=Array.from({length:n+1},(_,j)=>c.at(mix(start,end,j/n)))
   function co(p:PathPoint,d:number,h:number):V{
    const q=offset(p,d)
    const y=c.floor(p,d,upper)
    return [q.x,y+h,q.z]
   }
   const bed=(u:number,v:number,d=0,y=0)=>{
    const p=pts[Math.round(v*n)]
    return co(p,mix(lo(p),hi(p),u)+d,y)
   }
   const color=(u:number)=>{
    const edge=Math.min(u,1-u)
    const fade=(1-smooth(0,.25,edge))*.128
    const wheel=.021+.021*Math.cos(u*15.7)
    return tint(tone,0x32273c,fade+wheel)
   }
   b.grid(14,n,(u,v)=>bed(u,v),color,tile,[upper?1:2,split(length/(bridge?8.28:7.11)),0])
   if(upper||site==='falls'&&start>=zero+78){
    // Gold follows the fast shelf, blue the sweeping harbour approach.
    // Keep the lower lane visible when the camera looks down from the sky.
    mailTrim(b,c,start,end,upper)
    const hue=upper?0xffb010:0x0684c8
    const at=(u:number,v:number,p:PathPoint)=>co(p,u,.046+v*.006)
    const stripes=upper?[2.562,10.209]:[1.228,-10.338]
    for(const border of stripes){
     b.grid(1,n,(u,v)=>at(border+u*.289,0,pts[Math.round(v*n)]),hue)
     b.grid(1,n,(u,v)=>at(border+.328+u*.075,.27,pts[Math.round(v*n)]),cream)
    }
    // A sea-blue wave and gold chevron system survives muted play and low
    // detail. Only the short, timed landing zone carries a double chevron.
    const sign=upper?6.363:-5.386
    for(let i=zero+81;i<zero+125;i+=13.6){
     if(i<start||i>=end)continue
     for(let j=0;j<(upper?2:1);j++){
      b.grid(2,1,(u,v)=>{
       const x=u-.5
       const t=i+(1-Math.abs(x)*2)*2.084+v*.959+j*2.11
       return co(c.at(t),sign+x*5.83-(upper?0:1.3*Math.sin(u*pi)),.086)
      },hue)
     }
    }
   }
   if(site==='castle'){
    b.grid(1,n,(u,v)=>bed(.24+u*.52,v,0,.032),0xffd9e6,13,[1,2*split(length/21),0])
    for(const a of [.225,.771])b.grid(1,n,(u,v)=>bed(a+u*.004,v,0,.038),gold)
   }
   if(ramp){
    // One continuous animated face to the very lip. Share subdivisions
    // with the graded launch road so the face never disappears into it.
    b.wind=boosterPaint.falls
    b.grid(14,n,(u,v)=>bed(.04+.92*u,v,0,.062),0x164ebf)
    b.wind=0
   }
   for(const s of [-1,1]){
    const x=s<0?0:1
    const fence=site==='gardens'||site==='home'||site==='market'||site==='castle'
    const d=(a:number,u:number,v:number,z:number)=>bed(x,v,s*(a+u),z)
    const block=site==='market'?1.62:2.4
    const verge=outside(s)==='grass',drop=outside(s)==='drop'
    const top=verge?.066:drop?.095:bridge?.24:.161
    b.grid(1,n,(u,v)=>d(-.49,u*.155,v,.027),cream,0,[1,1,0],s<0)
    b.grid(1,n,(u,v)=>d(-.728,u*.054,v,.028),site==='woods'?sand:other,0,[1,1,0],s<0)
    // Alternating kerbstones give speed references along the edges.
    const blocks=Math.max(1,Math.round(length/block))
    for(let i=0;i<blocks;i++){
     const color=drop?i%2?0xffb627:0x423768:i%2?other:upper?gold:line
     const fst=mix(start,end,i/blocks),lst=mix(start,end,(i+1)/blocks)
     const f=(t:number,x:number,y:number)=>{
      const p=c.at(mix(fst,lst,t))
      return co(p,(s===-1?lo(p):hi(p))+s*x,y)
     }
     b.grid(1,1,(u,v)=>f(v,-.11+u*.28,.014+top*u),shade(color,.91),0,[1,1,0],s<0)
     b.grid(1,1,(u,v)=>f(v,.164+u*(upper&&s<0?.1:.489),top+.014),color,0,[1,1,0],s<0)
    }
    if(verge){
     // Full-width, driveable pasture. The kerb is flush enough to cut a
     // corner. A flowering hedge marks the far edge of the run-off.
     const edgePoint=(p:PathPoint,distance:number,lift:number)=>{
      const edge=s<0?lo(p):hi(p)
      return co(p,edge+s*distance,turf(distance)+lift)
     }
     b.grid(17,n,(u,v)=>{
      const p=pts[Math.round(n*v)],width=rocky?shoulder(c,p.s,s):c.grass(p.s,s)+6.3
      const a=u*width,h=rocky?knoll(c,p.s,s,a):turf(a)-4.08*smooth(.8,1,u)-settle(p.s,a,c.grass(p.s,s))
      return edgePoint(p,a,h-turf(a))
     },(u,_v,p)=>tint(0xd0ef80,grass(p.x,p.z,u*19),smooth(0,.56,u)),5,[1.89,length/10,0],s<0)
     b.grid(1,n,(u,v)=>{
      const p=pts[Math.round(n*v)],width=rocky?shoulder(c,p.s,s):c.grass(p.s,s)+6.3
      return co(p,s*(p.width+width),mix(-19,rocky?-4.071:turf(width)-4.07-settle(p.s,width,c.grass(p.s,s)),u))
     },0x8d9a69,16,[1,2,0],s>0)
     // A rounded flowering hedge follows the actual run-off limits.
     // The shoulder under it remains continuous with the asphalt.
     b.grid(6,n,(u,v)=>{
      const p=pts[Math.round(n*v)],g=c.grass(p.s,s)
      const a=pi*(u-.5)
      return edgePoint(p,g+1.326+.663*Math.sin(a),-.116+(.864+.108*Math.sin(p.s*1.237))*Math.cos(a))
     },u=>tint(0x2a7941,0xa2d647,Math.sin(u*pi)),14,[1,length/2.83,0],s<0)
     continue
    }
    if(upperPier||drop||junction(s)){
     // A real suspended section has an underside and a shallow fascia.
     // In particular there is no scenery curtain down to the seabed.
     const pier=upperPier||drop
     const fascia=drop?.496:pier?1.3:.25
     const base=pier?-1.41:-2.3
     b.grid(1,n,(u,v)=>d(.01,u*fascia,v,.014),pier?0xffe4bd:0xad6642,0,[1,1,0],s<0)
     b.grid(1,n,(u,v)=>d(fascia,0,v,mix(base,.016,u)),u=>tint(navy,pier?0x167e94:gold,u),6,[.55,length/4.3,0],s>0)
     if(pier)for(const h of [-1.39,-.42])b.grid(1,n,(u,v)=>d(fascia+.06,0,v,h+u*.171),gold,0,[1,1,0],s>0)
     if(drop||junction(s)){
      if(junction(s)){
       b.grid(1,n,(u,v)=>d(.38,0,v,u*.533),0xffd877,0,[1,1,0],s<0)
       const cap=fork===court?.67:1.02
       b.grid(1,n,(u,v)=>d(.38,u*(cap-.38),v,.533),cream,0,[1,1,0],s<0)
       b.grid(1,n,(u,v)=>d(cap,0,v,mix(-2.7,.533,u)),0xc8874e,6,[1,length/6,0],s>0)
      }
      continue
     }
    }
    if(!upper&&!upperPier){
     const garden=site==='home'&&mid<1780
     const width=bridge?1.83:fence?9:24
     b.grid(rocky||garden?14:4,n,(u,v)=>{
      const p=pts[Math.round(v*n)]
      const a=u*(rocky?shoulder(c,p.s,s):width)
      return d(.01,a,v,rocky?knoll(c,p.s,s,a):garden?top*.59+turf(a)-settle(p.s,a,0):top*.59)
     },
      (u,_v,p)=>bridge?0xdfb59c:rocky||garden?grass(p.x,p.z,u*width):side===5?tint(0xe6dca3,0xffffff,clamp(u*3)):0xead5bd,
      garden?5:side,[bridge?.38:rocky?2.13:1,Math.round(length/(rocky?9:6)),0],s<0)
     if(!bridge)b.grid(1,n,(u,v)=>d(0,u*.22,v,-.18),0x755461,0,[1,1,0],s<0)
    }
    const outer=upper?s<0?.288:.562:bridge?1.832:fence?9.01:24.01
    const hill=site==='home'&&mid<1780
    const bottom=upper?-1.4:-46
    if(!upperPier)b.grid(1,n,(u,v)=>d(rocky?shoulder(c,mix(start,end,v),s)+.01:outer,0,v,mix(bottom,rocky?-4.071:hill?top*.59+turf(9)-settle(mix(start,end,v),9,0):top,u)),(u)=>tint(0x69567b,bridge?0xf2caad:0xdda982,u),rocky?16:6,[upper?.2:7,Math.ceil(length/8),0],s>0)
    if(upper){
     b.grid(1,n,(u,v)=>{
      const p=pts[Math.round(v*n)]
      const d=s<0?2.104:10.633,q=offset(p,d)
      return [q.x,mix(c.floor(p,d)-.779,c.floor(p,d,true)+.13,u),q.z]
     },u=>tint(0x525379,0xe4ab73,u),6,[1.26,length/7,.139],s>0)
    }
    // Low walls that correspond to the physical rail.
    if(upper&&s<0)continue
    // On the split level the racing line runs directly beside this
    // parapet. Keep the posts within its structural width on both decks.
    if(upper){
     for(const [i,h] of [[0,.38],[1,.984]]){
      b.grid(1,n,(u,v)=>d(.367,0,v,h+.154*u),i?0xc56226:0xbd782e,0,[1,1,0],false)
      b.grid(1,n,(u,v)=>d(.686,0,v,h+.154*u),0xbe7339,0,[1,1,0],true)
      b.grid(1,n,(u,v)=>d(.342,.376*u,v,h+.154),i?gold:cream)
      b.grid(1,n,(u,v)=>d(.342,.376*u,v,h),0x9d5453,0,[1,1,0],true)
     }
     continue
    }
    const woodFence=rocky||site==='harbour'
    const h=woodFence?.72:1.02
    if(!woodFence){
     const wall=(rail:Clay)=>{
      rail.grid(1,n,(u,v)=>d(.74,0,v,u*h+.125),u=>tint(0xb68b83,0xffe5ba,u),6,[.25,Math.round(length/5.4),0],s<0)
      rail.grid(1,n,(u,v)=>d(1.55,0,v,u*h+.125),0xfce5bd,6,[.25,length/6,0],s>0)
      for(const i of [0,1]){
       rail.grid(1,n,(u,v)=>d(.63,0,v,.18*u+.26+i*.78),i?0xeeb879:0x917086,0,[1,1,0],s<0)
       rail.grid(1,n,(u,v)=>d(.63,u*1.024,v,.44+i*.78),cream,0,[1,1,0],s<0)
      }
     }
     if(foreground(s))w.place(w.part('road rail '+start,wall),0,0,0,0,1,8)
     else wall(b)
    }else for(const h0 of [.43,.98]){
     b.grid(1,n,(u,v)=>d(.78,0,v,h0+u*.195),u=>tint(0x723931,0xbc6c3c,u),0,[1,1,0],s<0)
     b.grid(1,n,(u,v)=>d(.765,u*.252,v,h0+.195),0xe8a556,0,[1,1,0],s<0)
    }
   }
   if(upperPier){
    if(c.marks[35]===end){
     const p=pts[n]
     // Cap the transition to the quay. The two sidewalls of the
     // descending section must never present an open seam to the inlet.
     const stop=(u:number,v:number,layer=0)=>co(p,(p.width+1.899)*(2*u-1),v+layer)
     b.grid(9,8,(u,v)=>stop(u,mix(-45,-.069,v)),v=>tint(navy,0xffde9b,v),6,[3,7,0])
     for(const [h,dh,tone] of [[-3.77,2.7,teal],[-4.14,.52,gold],[-1.65,.318,cream]]){
      b.grid(9,1,(u,v)=>{
       const q=stop(u,h+v*dh)
       return [q[0]-.15*Math.sin(p.yaw),q[1],q[2]+.15*Math.cos(p.yaw)]
      },tone)
     }
    }
    b.grid(3,n,(u,v)=>bed(u,v,mix(outside(-1)==='drop'?-.496:-1.3,1.3,u),-1.405),navy,6,[3,length/5,0],true)
    for(const x of [.102,.898]){
     b.grid(1,n,(u,v)=>bed(x+u*.011,v,0,.038),gold)
     b.grid(1,n,(u,v)=>bed(x-.01+u*.006,v,0,.037),cream)
    }
   }
   // Small tactile, paired golden road marks.
   if(!upper&&!ramp&&site!=='castle'&&site!=='harbour'&&site!=='market'){
    for(let k=start+2;k<end-4;k+=8.8)for(const s of [-1,1]){
     b.grid(1,2,(u,v)=>co(c.at(k+v*2.84),s*3.31+(u-.5)*.159,.023),0xffecaa)
    }
   }
   if(!upper){
    for(const pad of c.pads)if(pad.s>start&&pad.s<=end){
     const jump=pad.kind!=='turbo',sail=pad.kind==='sail'
     const p=(u:number,t:number,delta:number,rise=true):V=>{
      const road=c.at(takeoff(pad)-(1-t)*rampRun(pad)),d=pad.d+u*pad.span
      const {x,z}=offset(road,d)
      return [x,c.surface(road,d)+delta+(rise?t*t*lip(pad):0),z]
     }
     // Pad-local UVs run all the way to the edge of the physics surface.
     // No overlaid arrows or rails to intersect one another on banked bends.
     b.wind=boosterPaint[pad.kind]
     b.grid(pad===flowerPad?8:3,8,(u,v)=>p(u-.5,v,.067),sail?0x184bbd:jump?0x01b8d8:0xf3491a)
     b.wind=0
     if(jump){
      for(const k of [-1,1]){
       b.grid(1,8,(u,t)=>p(.497*k,t,u*(.07+t*t*lip(pad)),false),navy)
       if(sail)b.grid(1,8,(u,t)=>p(.5*k,t,(.82+.16*u)*(.07+t*t*lip(pad)),false),gold)
      }
      b.grid(1,1,(u,v)=>p(u-.5,1,v*(.07+lip(pad)),false),navy)
     }
    }
   }
  })
  w.place(idx,0,0,0,0,1,0)
  for(let i=start+1;i<end;i+=rocky?3.59:5.27){
   const p=c.at(i)
   for(const s of [-1,1]){
    if(upper&&s<0||outside(s)==='grass'||outside(s)==='drop'||junction(s))continue
    const woodFence=rocky||site==='harbour'
    const id=w.part(upper?'baluster':'post'+woodFence,b=>{
     if(upper){
      b.drum(0,.682,0,.178,1.282,0xffe3ae,9,.195)
      b.drum(0,1.273,0,.22,.112,gold,9)
      b.bulb(0,1.461,0,.199,.19,.199,cream,9,5)
     }else if(woodFence){
      b.drum(0,.72,0,.197,1.52,wood,8)
      b.drum(0,1.235,0,.22,.111,oak,8)
      b.drum(0,1.419,0,.224,.134,0xf8d38c,8)
     }else{
      b.box(0,.73,0,1.063,1.43,1.02,0xffefca)
      b.box(0,1.43,0,1.15,.205,1.14,0xe8aa60)
      b.box(0,1.605,0,1.05,.179,1.05,0xfff2d4)
     }
    })
    const d=upper?11.119:s*(p.width+.996)
    const q=c.level(i,d,upper)
    w.place(id,q.x,q.y,q.z,-p.yaw,1,foreground(s)?8:1)
   }
  }
 }
 for(let i=1;i<sections.length;i++){
  const a=sections[i-1],b=sections[i]
  if(a===zero||b-a<1e-6)continue
  const steps=Math.ceil((b-a)/53)
  for(let j=0;j<steps;j++)mesh(mix(a,b,j/steps),mix(a,b,(j+1)/steps))
 }
 for(let j=0;j<3;j++)mesh(zero+78+j*26,zero+104+j*26,true)
 office(w)
 sidePaths(w)
 // Chevrons face oncoming traffic at the outside of each bend.
 const sign=w.part('chevron',b=>{
  for(let s=-1;s<=1;s+=2)b.box(.77*s,1.47,0,.149,2.95,.18,oak)
  b.round(0,2.81,0,2.81,2.02,.275,.13,cream)
  b.face(0,2.81,.145,2.52,1.76,white,15,0,1.998,1)
 })
 let last=-20
 for(let i=45;i<c.length-36;i+=4){
  const p=c.at(i)
  if(Math.abs(p.curve)<.0155||i-last<13||c.sky(i)>-33&&c.sky(i)<125)continue
  const s=Math.sign(p.curve)
  if(c.fork(i)||c.edge(i,-s)==='drop')continue
  const grassWidth=c.grass(i,-s)
  const d=-s*(p.width+1.26+grassWidth)
  w.at(sign,i,d-siteDepth(c.site(i))*s,turf(grassWidth),s*.54,[s,1,1],1)
  last=i
 }
 // A checker stripe runs through the actual finish plane.
 const line=w.part('stripe',b=>{
  for(const s of [-1,1])b.face(0,.043,s*.95,18.95,.172,white,0,[-pi/2,0,0])
  for(let i=0;i<32;i++)for(let j=0;j<3;j++)
   b.face((i-15.5)*.59,.052,(j-1)*.592,.593,.596,(i+j)%2?navy:white,0,[-pi/2,0,0])
 })
 w.at(line,0,0,0,0,1,0,true)
 const grid=w.part('grid',b=>{
  for(const x of [-1,1])b.face(1.512*x,.054,0,.16,1.31,white,0,[-pi/2,0,0])
  b.face(0,.052,-.643,3.16,.161,white,0,[-pi/2,0,0])
 })
 for(let i=0;i<6;i++)w.at(grid,-7.08-4.6*Math.floor(i/2)+.79*((i+1)%2),i%2?2.16:-2.16,0,0,1,1,true)
}
