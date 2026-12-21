import {boosterPaint} from '../../packages/long-dog-grand-prix/crown/boosters'
import {Diorama,type Clay,teal,cream,sand,gold,red,wood,oak,navy,white,pi,tint,shade,type V} from './clay'
import {sidePaths} from './crossings'
import {offset,edgeBreaks,flowerPad,turf,canopy,court,takeoff,rampRun,lip,type PathPoint,type Site,type Kingdom} from '../../packages/long-dog-grand-prix/crown/course'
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
// Single closed-top turning. On a track with hundreds of posts, cast
// the chamfers, neck and ferrule in the silhouette of one light mesh.
function turning(b:Clay,sides:number,profile:[number,number,number][]){
 const last=profile.length-1
 const row=(v:number)=>profile[Math.round(v*last)]
 b.grid(sides,last,(u,v)=>{
  const [y,r]=row(v),angle=pi*(2*u+1/sides)
  return [r*Math.sin(angle),y,r*Math.cos(angle)]
 },(_,v)=>row(v)[2])
 const [h,r,col]=profile[last]
 b.disc(0,h,0,r,col,0,sides,[-pi/2,0,pi/2-pi/sides])
}
function post(b:Clay,upper:boolean,timber:boolean){
 if(upper){
  turning(b,8,[[-.1,.232,navy],[.31,.221,gold],[.35,.151,cream],[1.08,.153,cream],
   [1.159,.231,0xbf6828],[1.257,.223,gold],[1.314,.155,cream]])
  b.bulb(0,1.421,0,.19,.19,.19,cream,8,5)
 }else if(timber){
  turning(b,6,[[-.16,.226,oak],[.32,.214,wood],[1.153,.199,wood],[1.181,.232,oak],
   [1.269,.232,oak],[1.289,.204,0xe3a656],[1.396,.215,0xffd586],[1.447,.152,cream]])
 }else{
  turning(b,8,[[-.147,.63,0xbd7561],[.315,.63,0xe3a770],[.397,.548,0xffefca],[1.244,.548,0xfff3d4],
   [1.321,.632,0xc28350],[1.454,.632,0xffc353],[1.515,.554,0xfff0c3],[1.626,.428,0xfff9dc]])
  // Face the inset enamel and a single gilded lozenge toward the lane.
  b.face(-.518,.892,0,.332,.614,gold,0,-pi/2)
  b.face(-.527,.892,0,.274,.539,navy,0,-pi/2)
  b.face(-.536,.892,0,.148,.148,cream,0,[0,-pi/2,pi/4])
 }
}

function bendSign(b:Clay,pier=false){
 // Flared brass ferrules catch a little skylight even in Bluebell Wood.
 if(pier){
  // The spiral has a narrow brass parapet. A single column sockets
  // into it, with two struts to hold the full width of the sign.
  turning(b,8,[[-.298,.146,navy],[1.168,.143,navy],[1.226,.219,gold],
   [1.325,.214,cream],[1.383,.167,navy],[1.67,.161,navy],[1.845,.259,gold]])
  for(const s of [-1,1])b.strut([0,1.366,0],[s*.97,1.829,0],.08,gold)
 }else for(const s of [-1,1]){
  b.at(.817*s,0,0,0,()=>turning(b,6,[[-.57,.148,navy],[.21,.143,navy],
   [.26,.157,gold],[.39,.156,cream],[.443,.099,navy],[1.429,.104,navy],
   [1.521,.117,gold],[1.612,.169,cream],[1.794,.167,gold],[1.92,.127,navy]]))
 }
 b.round(0,2.81,0,3.06,2.126,.447,.212,(_u,v)=>tint(0x724138,0xffce62,v))
 // The fine cream bevel frames a lacquer red enamel insert. Set the
 // arrow faces separately so both chevrons read in a deep shadow.
 for(const [inset,z,col] of [[0,.229,cream],[.071,.249,0x93223e],[.118,.261,0xef2030]]){
  const x=1.486-inset,y=.997-inset,r=.176-inset*.68
  const rows=[[-y,x-r],[-y+r*.312,x-.271*r],[-y+r,x],[y-r,x],[y-r*.312,x-.271*r],[y,x-r]]
  b.grid(1,5,(u,v)=>{
   const [dy,w]=rows[Math.round(v*5)]
   return [(u*2-1)*w,2.81+dy,z]
  },(_u,v)=>tint(shade(col,.8),col,v))
 }
 for(const s of [-1,1]){
  b.disc(1.223*s,2.81,.289,.056,cream,0,6)
  b.at(s*.529,2.81,.27,0,()=>{
   b.polygon([[-.486,-.679],[.007,-.679],[.531,0],[.007,.679],[-.486,.679],[.004,0]],0,.054,0xffbf56,.013)
   b.wind=203
   b.grid(1,2,(u,v)=>[-.481+.478*u+.51*(1-Math.abs(1-v*2)),-.678+1.356*v,.082],0xfffde2)
   b.wind=0
  })
 }
}
const timber=(site:Site)=>site==='woods'||site==='mills'||site==='harbour'
function divider(c:Kingdom,at:number,side:number){
 const fork=c.fork(at)
 if(!fork)return false
 if(fork===court)return side>0
 return at-fork.start<38&&side>0||fork.end-at<38&&side===fork.exit
}

// A shallow seaside arcade on the inlet side of the high landing. Fit
// each bay below the sloping cap, clear of the lower channel (x <= 1.96).
function seaWall(b:Clay,c:Kingdom,start:number,end:number){
 const at=(s:number,h:number,d:number):V=>{
  const p=c.at(s),q=offset(p,d)
  return [q.x,c.floor(p,d)+h,q.z]
 }
 for(let s=c.launch+82.5;s<c.launch+131;s+=8.63){
  if(s<start||s>=end)continue
  const lintel=Math.min(6.09,c.deck(s+3.6)-4.68)
  if(lintel<2.3)continue
  const span=(u:number)=>s+6.44*(u-.5)
  const rise=(u:number)=>lintel+2.36*Math.sin(pi*u)
  b.grid(10,2,(u,v)=>at(span(u),mix(1,rise(u),v),2.08),(_,v)=>tint(0x19abcd,0x173968,v),0,[1,1,0],true)
  b.grid(10,2,(u,v)=>at(span(u),rise(u)+v*.43,2.039),(_,v)=>v===0?0xbd712b:cream,0,[1,1,0],true)
  for(const side of [-1,1]){
   b.grid(1,1,(u,v)=>at(span(side<0?0:1)+(u-.5)*.416,mix(1,lintel+.434,v),2.028),
    u=>tint(0xde9651,cream,u),0,[1,1,0],true)
  }
  // Paired little wave crests in the blue recess.
  for(const row of [0,1]){
   b.grid(12,1,(u,v)=>at(s+(u-.5)*5.16,lintel-.44-row*.634+.254*Math.cos(4*pi*u)+.264*v,2.044),row?teal:cream,0,[1,1,0],true)
  }
  b.grid(1,1,(u,v)=>at(s+(u-.5)*(.66+.46*v),lintel+2.148+v*.804,2.012),(_,v)=>v?gold:0xc46428,0,[1,1,0],true)
 }
}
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
 let nextStone=0
 function mesh(start:number,end:number,upper=false){
  const length=end-start
  const mid=(start+end)/2
  const site=upper?'falls':c.site(mid)
  const fork=c.fork(mid)
  const upperPier=c.tower(mid)
  const outside=(s:number)=>!upper&&c.edge(mid,s)
  const junction=(s:number)=>divider(c,mid,s)
  const termination=(at:number,side:number)=>{
   const u=c.sky(at)
   if(upper)return u<78||u>156
   // Where timber meets stone, the masonry terminal accepts both rails.
   return u>0&&u<78||c.edge(at,side)!=='rail'||divider(c,at,side)||!timber(site)&&timber(c.site(at))
  }
  const envelope=(p:PathPoint)=>fork?c.bounds({...p,s:clamp(p.s,fork.start+.0001,fork.end-.0001)}):{lo:-p.width,hi:p.width}
  const lo=(p:PathPoint)=>upper?2.34:envelope(p).lo
  const hi=(p:PathPoint)=>upper?10.6:envelope(p).hi
  const ramp=start>=zero-16&&end<=zero
  const bridge=site==='harbour'||site==='falls'||upper
  const rocky=site==='woods'||site==='mills'
  const [tile,tone,line,other,side]=upperPier?[2,0xffe1bd,0x007e98,0xffcc39,6]:beds[site]
  const n=Math.max(1,Math.ceil(length/(fork||upperPier||mid>1650?1:1.41)))
  const stone=nextStone,blocks=Math.round(length/(site==='market'?1.62:2.4))
  nextStone+=blocks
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
   const color=(u:number,v:number)=>{
    const edge=Math.min(u,1-u)
    const fade=(1-smooth(0,.22,edge))*.165
    const wheel=.016+.016*Math.cos(u*6*pi)
    const gate=c.boundaries[2]
    // Warm the earth gradually as the forest opens into the meadow.
    const ink=rocky?tint(beds.woods[1],beds.mills[1],smooth(gate-12,gate+12,mix(start,end,v))):tone
    return tint(ink,0x32273c,fade+wheel)
   }
   // Match the paving bond across streaming and shoulder breaks. Carry
   // the repeat phase with the road so short pieces never squash a tile.
   const repeat=bridge&&!upperPier?8.28:7.11
   const first=b.paint.length,phase=(1-(end/repeat)%1)%1
   // The bell tower's glazed edging is part of the paving. No extra
   // strips to cross or float above the tiles on a banked bend.
   if(upperPier)b.wind=225
   b.grid(upper?6:10,n,(u,v)=>bed(u,v),color,tile,[upper?1:2,length/repeat,0])
   b.wind=0
   for(let i=first+1;i<b.paint.length;i+=2)b.paint[i]+=phase
   // Set stone thresholds across the joints between wood, pavers and
   // earth. The open air lip, lane splits and finish retain their paint.
   if(!upper&&[c.boundaries[1],c.boundaries[3],c.marks[25],c.marks[35],c.boundaries[6]].includes(start)){
    b.grid(10,2,(u,v)=>{
     const p=c.at(start+(v-.5)*.639)
     return co(p,(2*u-1)*(p.width-.182),.018)
    },(_,v)=>v===.5?0xffecb1:0xbd8965,6,[2,.12,.058])
   }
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
    // Brass binding at both ends of the carpet.
    for(const t of c.boundaries.slice(3,5)){
     if(start!==t&&end!==t)continue
     const sign=end===t?-1:1
     b.grid(8,2,(u,v)=>{
      const p=c.at(t+sign*(.016+v*.26))
      return co(p,(2*u-1)*p.width*.552,.064)
     },(_,v)=>v===.5?cream:gold,0,[1,1,0],sign<0)
    }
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
    const verge=outside(s)==='grass',drop=outside(s)==='drop'
    const top=verge?.066:drop?.095:bridge?.24:.161
    b.grid(1,n,(u,v)=>d(-.49,u*.155,v,.027),cream,0,[1,1,0],s<0)
    b.grid(1,n,(u,v)=>d(-.728,u*.054,v,.028),site==='woods'?sand:other,0,[1,1,0],s<0)
    // Alternating kerbstones give speed references along the edges.
    const count=Math.max(1,blocks)
    for(let i=0;i<count;i++){
     const alternate=(stone+i)%2
     const color=drop?alternate?0xffb627:0x423768:alternate?other:upper?gold:line
     const fst=mix(start,end,i/count),lst=mix(start,end,(i+1)/count)
     const f=(t:number,x:number,y:number)=>{
      const p=c.at(mix(fst,lst,t))
      return co(p,(s===-1?lo(p):hi(p))+s*x,y)
     }
     // One continuous bevel. Sharing the lip vertices prevents a hairline
     // opening between two separate strips on banked turns.
     const block=(u:number,v:number,rise=1)=>{
      if(u===0)return f(v,-.121,rise?.014:-.029)
      if(u<.5)return f(v,.085,.014+rise*top*.852)
      return f(v,u===1?upper&&s<0?.264:.653:.191,.014+rise*top)
     }
     b.grid(3,1,block,u=>shade(color,u===0?.72:u===1?.9:u<.5?.99:1.06),0,[1,1,0],s<0)
     // The first and last stones of a divider sit in full view.
     if(fork&&junction(s)){
      for(const tip of [0,1]){
       if(tip?lst!==fork.end:fst!==fork.start)continue
       b.grid(3,1,(u,v)=>block(u,tip,v),(_,v)=>shade(color,v?.86:.54),0,[1,1,0],tip?s>0:s<0)
      }
     }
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
      // At the ends of the pasture the next knoll begins under the
      // stone. Tuck the lip under its bevel all the way to the join.
      return edgePoint(p,a,(u===0?Math.min(.026,h):h)-turf(a))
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
       // Close the splitter where the racing lines meet. A low shoe
       // catches the gold paint on the road, even below the lamp post.
       for(const tip of [0,1]){
        const station=tip?end:start
        if(divider(c,station+(tip?.001:-.001),s))continue
        const face=tip?s>0:s<0
        const paint=fork===court?teal:0xf39020
        const lip=[[-.06,navy],[.128,navy],[.15,gold],[.198,cream],[.222,paint],[.466,paint],[.494,cream],[.533,cream]]
        b.grid(1,lip.length-1,(u,v)=>d(.38,u*(cap-.38),tip,lip[Math.round(v*(lip.length-1))][0]),
         (_,v)=>lip[Math.round(v*(lip.length-1))][1],0,[1,1,0],face)
        if(station!==fork?.start&&station!==fork?.end)continue
        b.grid(2,2,(u,v)=>d(.114,1.391*u,tip+(tip?-1:1)*v*Math.min(.985,2.14/length),.021),
         (_,v)=>v?0xb45d30:gold,0,[1,1,0],face)
       }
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
      const height=rocky?knoll(c,p.s,s,a):garden?top*.59+turf(a)-settle(p.s,a,0):top*.59
      return d(.01,a,v,u===0?Math.min(.028,height):height)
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
     // Give the exposed masonry a level running bond, even as the
     // elevated lane descends and the wall shrinks away.
     const topRow=b.paint.length+2*(n+1)
     b.grid(n,1,(u,v)=>{
      const p=pts[Math.round(u*n)]
      const d=s<0?2.104:10.633,q=offset(p,d)
      return [q.x,mix(c.floor(p,d)-.779,c.floor(p,d,true)+.13,v),q.z]
     },(_,v)=>tint(0x525379,0xffdfa7,v),6,[length/8,2,(start/8)%1],s<0)
     for(let j=0;j<=n;j++)b.paint[topRow+2*j+1]=2-(c.deck(pts[j].s)+.909)/8
     if(s<0){
      seaWall(b,c,start,end)
      b.grid(3,n,(u,v)=>d(.305,0,v,-1.33+1.56*u),u=>u===1?0xf2b163:u===0?navy:cream)
      b.grid(1,n,(u,v)=>d(.322,0,v,-.71+.216*u),gold)
     }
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
    const woodFence=timber(site)
    const h=woodFence?.72:1.02
    if(!woodFence){
     const wall=(rail:Clay)=>{
      rail.grid(1,n,(u,v)=>d(.74,0,v,u*h+.125),u=>tint(0xb68b83,0xffe5ba,u),6,[.25,Math.round(length/5.4),0],s<0)
      rail.grid(1,n,(u,v)=>d(1.55,0,v,u*h+.125),0xfce5bd,6,[.25,length/6,0],s>0)
      // Close the exposed cross-section even when the end post is
      // culled by the low-detail tier.
      for(const tip of [0,1]){
       if(!termination(tip?end+.001:start-.001,s))continue
       rail.grid(1,1,(u,v)=>d(.623,u*1.035,tip,.054+v*1.18),(_,v)=>v?cream:0xc18763,0,[1,1,0],tip?s>0:s<0)
      }
      for(const i of [0,1]){
       rail.grid(2,n,(u,v)=>d(.623,u===1?.063:0,v,.258+i*.78+(u===1?.196:u*.287)),
        u=>u===1?cream:i?u?0xffcf72:0xc78350:u?0xbb7e70:0x78536d,0,[1,1,0],s<0)
       rail.grid(1,n,(u,v)=>d(.686,u*.972,v,.454+i*.78),cream,0,[1,1,0],s<0)
      }
     }
     if(foreground(s))w.place(w.part('road rail '+start,wall),0,0,0,0,1,8)
     else wall(b)
    }else for(const h0 of [.43,.98]){
     b.grid(2,n,(u,v)=>d(.77,u===1?.051:0,v,h0+(u===1?.194:u*.294)),
      u=>u===1?0xe8a556:u?0xb6683c:0x723931,0,[1,1,0],s<0)
     b.grid(1,n,(u,v)=>d(.821,u*.201,v,h0+.194),0xe8a556,0,[1,1,0],s<0)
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
   }
   // Small tactile, paired golden road marks.
   if(!upper&&!ramp&&site!=='castle'&&site!=='harbour'&&site!=='market'){
    for(let k=Math.ceil(start/8.8)*8.8;k<end;k+=8.8)for(const s of [-1,1]){
     if(k<4||k>c.length-23||k+2.84>canopy.start-19&&k<canopy.start||
      k+2.84>zero-16&&k<zero+160)continue
     if(c.pads.some(p=>Math.abs(p.d-s*3.31)<p.span/2+.3&&takeoff(p)>k-1&&
      takeoff(p)-rampRun(p)<k+3.84))continue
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
     // Wrap the animated face around the lip with a shallow enamel
     // casing, including the leading seam visible from the chase lens.
     for(const k of [-1,1]){
      b.grid(jump?3:1,8,(u,t)=>p(.5*k,t,mix(-.026,.067+t*t*lip(pad),u),false),
       u=>jump&&u>.5&&u<1?sail?gold:teal:navy,0,[1,1,0],k>0)
     }
     for(const k of [0,1])b.grid(pad===flowerPad?8:3,1,(u,v)=>p(u-.5,k,mix(-.024,.067+k*lip(pad),v),false),
      navy,0,[1,1,0],k>0)
    }
   }
  })
  w.place(idx,0,0,0,0,1,0)
  for(const s of [-1,1]){
   if(upper&&s<0||outside(s)==='grass'||outside(s)==='drop'||junction(s))continue
   const woodFence=timber(site)
   const id=w.part(upper?'baluster':'post'+woodFence,b=>post(b,upper,woodFence))
   const first=termination(start-.001,s)?0:.5,last=termination(end+.001,s)?0:.5
   const posts=Math.round(length/(rocky?3.59:5.27)+1-first-last)
   for(let j=0;j<posts;j++){
    const station=posts===1?mid:mix(start,end,(j+first)/(posts-1+first+last))
    const i=upper?clamp(station,zero+78.4,zero+155.6):station
    const p=c.at(i)
    const d=upper?11.119:s*(p.width+.996)
    const q=c.level(i,d,upper)
    w.place(id,q.x,q.y,q.z,-p.yaw+(s<0?pi:0),1,foreground(s)?8:1)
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
 const sign=w.part('chevron',bendSign)
 const pierSign=w.part('carillon sign',b=>bendSign(b,true))
 let last=-20
 for(let i=45;i<c.length-36;i+=4){
  const p=c.at(i)
  if(Math.abs(p.curve)<.0155||i-last<13||c.sky(i)>-33&&c.sky(i)<125)continue
  const s=Math.sign(p.curve)
  if(c.fork(i)||c.edge(i,-s)==='drop')continue
  const grassWidth=c.grass(i,-s)
  const pier=c.tower(i)
  const d=-s*(p.width+(pier?1.162:1.431)+grassWidth)
  if(pier)w.at(pierSign,i,d,0,s*.708,[s*.812,.934,.844],1)
  else w.at(sign,i,d-siteDepth(c.site(i))*s,turf(grassWidth),s*.54,[s*.942,.981,.925],1)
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
  // Painted three-sided boxes with clipped corners and two warm
  // yellow tail dashes, clear of the paired running marks.
  for(const side of [-1,1]){
   b.grid(1,3,(u,v)=>{
    const i=Math.round(3*v)
    const x=i===0?0:i===1?1.25+u*.086:1.42+u*.179
    const z=i<2?-.534-u*.179:i===2?-.369-u*.086:.362
    return [side*x,.053,z]
   },white,0,[1,1,0],side>0)
   b.face(1.51*side,.053,.593,.179,.274,gold,0,[-pi/2,0,0])
  }
 })
 for(let i=0;i<6;i++)w.at(grid,-7.08-4.6*Math.floor(i/2)+.79*((i+1)%2),i%2?2.16:-2.16,0,0,1,1,true)
}
