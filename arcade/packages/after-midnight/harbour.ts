import * as T from 'three'
import {highLine,mountain,viaduct} from './districts'
import type {Block} from './scenery'
import {rng} from '../platform/math'

const metal='696885',stone='444458',shadow='27283f',chalk='cbc0c9',cream='ffefa9',amber='ffa755'

function lamp(b:Block,s:number,side:number,w:number){
  const x=(w+.56)*side
  const at=(u:number,y:number)=>b.at(s,u*side,y)
  b.beam(b.at(s,x,.21),at(w+.56,6.95),.12,.16,metal)
  b.beam(at(w+.56,6.95),at(w-.135,7.69),.124,.155,metal)
  b.beam(at(w-.135,7.69),at(w-1.63,8.03),.092,.166,metal)
  b.beam(at(w-1.62,8.03),at(w-2.65,8.03),.567,.13,stone,0,true)
  b.beam(at(w-1.63,7.935),at(w-2.55,7.935),.446,.086,cream,1,true)
  b.glow(at(w-2.08,7.88),2.23,'fe8430',1.33)
}
function guard(b:Block,s:number,side:number,w:number){
  const a=(d:number,u:number,y:number)=>b.at(s+d,side*(w+u),y)
  b.beam(a(0,.19,.07),a(8,.19,.07),.63,.516,stone)
  b.beam(a(0,.17,.55),a(8,.17,.55),.21,.25,metal)
  b.beam(a(0,.14,.67),a(8,.14,.67),.25,.056,chalk)
  b.beam(a(0,.17,.895),a(8,.17,.895),.225,.116,metal)
  b.beam(a(0,.17,.964),a(8,.17,.964),.219,.05,'c6adc5',1)
  for(const offset of [0,4]){
    b.box(s+offset,side*(w+.24),.56,.14,.852,.145,stone)
    b.box(s+offset,side*(w-.035),.532,.14,.14,.125,side===1?cream:amber,1)
  }
  const turn=b.track.at(s).k
  if(side*turn<-.0033){
    const u=.26
    const offset=side>0?-1:1
    b.beam(a(1,u,.67),a(1,u,1.92),.127,.136,metal)
    b.beam(a(7,u,.67),a(7,u,1.92),.127,.136,metal)
    b.panel(a(4+4*offset,u,1),a(4-4*offset,u,1),a(4-4*offset,u,1.85),a(4+4*offset,u,1.85),amber,turn>0?4:6)
  }
}
function vault(b:Block,s:number,side:number,w:number){
  const at=(d:number,x:number,h:number)=>b.at(s+d,x*side,h)
  const profile=[[w+.3,-.23],[w+.32,3.81],[w-.25,5.15],[w-1.47,6.08],[w-3.08,6.65],[0,6.78]]
  for(let j=1;j<profile.length;j++){
    const [x,y]=profile[j-1],[x2,y2]=profile[j]
    const tint=j===1?'635769':j<4?stone:'30283c'
    b.panel(at(0,x,y),at(0,x2,y2),at(8,x2,y2),at(8,x,y),tint,3)
    if(s%24===0)b.beam(at(0,x,y),at(0,x2,y2),.17,.227,'897588')
  }
  for(const h of [.42,2.83,2.98]){
    b.beam(at(0,w+.091,h),at(8,w+.091,h),.166,h<1?.8:.093,h===2.83?amber:stone,h===2.83?1:0)
  }
  b.beam(at(0,2.32,6.61),at(8,2.32,6.61),.162,.138,shadow)
  b.beam(at(0,4.34,6.2),at(8,4.34,6.2),.47,.158,metal)
  if(s%24!==16){
    b.beam(at(-1.87,4.34,6.09),at(2.48,4.34,6.09),.301,.16,cream,1,true)
    b.glow(at(.34,4.34,6.04),1.91,'ff7724',1.17)
  }
  if(s%48===0){
    b.box(s,(w-.318)*side,3.76,1.06,.71,.133,'07878d',1)
    b.box(s-.097,(w-.318)*side,3.76,.71,.099,.122,'befffd',1)
    b.glow(at(-.3,w-.31,3.72),1.71,'02aca1')
  }
}
function bridge(b:Block,s:number,side:number,w:number){
  const span=b.track.course.bridges.find(([start,end])=>start<=s&&s<end)
  if(!span)return
  const [start,end]=span
  const period=Math.max(1,Math.floor((end-start)/288))
  const length=(end-start)/period
  const x=side*(w+1.68)
  const top=(d:number)=>3.36+32*(2*((d-start)/length-Math.floor((d-start)/length))-1)**2
  const at=(d:number,y:number)=>b.at(s+d,x,y)
  b.beam(at(0,top(s)),at(8,top(s+8)),.25,.25,chalk)
  b.beam(at(0,.48),at(0,top(s)),.084,.084,'928aab')
  b.glow(at(0,top(s)),.91,'ff863d')
  b.box(s,x,top(s),.27,.34,.317,cream,1)
  if(s-start<8||end-s<=8||Math.floor((s-start)/length)>Math.floor((s-start-8)/length)){
    b.beam(at(0,-19),at(0,38),2.13,2.87,'a393ad',0,true)
    b.beam(at(-1.464,3.42),at(-1.464,36),.167,.164,cream,1)
    b.box(s,x,37,1.87,3.087,2.09,metal)
    b.box(s,x,38.8,.44,.27,.47,'f7303f',1)
    b.glow(at(0,38.92),1.82,'fc2e40')
    if(side===1){
      b.box(s,0,34,2*x,3.21,2.38,'847494')
      b.box(s,0,22,2*x,1.35,1.76,'a894aa')
      b.box(s,0,11,2*x,1.047,1.38,metal)
      b.box(s-1.26,0,33,2*x,.206,.174,'fab987',1)
      b.box(s-.779,0,10.67,2*x,.114,.18,'f09478',1)
    }
  }
}
function sign(b:Block,s:number,w:number,id:number,footer=false){
  const x=b.at(s,-w-.66,8.37)
  const y=b.at(s,w+.66,8.37)
  b.beam(x,y,.34,.59,metal)
  b.beam(x,b.at(s,-w-.66,-.1),.42,.43,stone)
  b.beam(y,b.at(s,w+.66,-.1),.42,.43,stone)
  b.beam(b.at(s,-w-.66,6.8),b.at(s,w+.66,6.8),.28,.28,stone)
  for(const side of [-1,1]){
    const center=side*3.232
    const n=side>0?(footer?15:13):id
    b.panel(b.at(s-.28,center-3,5.92),b.at(s-.28,center+3,5.92),
      b.at(s-.28,center+3,8.92),b.at(s-.28,center-3,8.92),'ffffff',8+n)
    b.box(s-.52,center,9.02,6.124,.141,.56,shadow)
    b.box(s-.56,center,8.926,4.821,.093,.22,chalk,1)
  }
}
function tower(b:Block,s:number,u:number,w:number,d:number,height:number,seed:number){
  const r=rng(seed)
  const p=b.at(s,u,0)
  const x=p.x,z=p.z
  const base=-27
  const top=-18+height
  const lit=r()<.36
  const col=['3e3e70','313364','403567','2e3361','51436f','44385c'][Math.floor(r()*6)]
  const point=(i:number,h:number,scale=1)=>new T.Vector3(x+((i+1)&2?1:-1)*w*.5*scale,h,z+((i&2)?1:-1)*d*.5*scale)
  const block=(bottom:number,ceiling:number,scale:number,glass:boolean)=>{
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      b.panel(point(i,bottom,scale),point(j,bottom,scale),point(j,ceiling,scale),point(i,ceiling,scale),col,glass?2:0)
    }
    b.panel(point(0,ceiling,scale),point(1,ceiling,scale),point(2,ceiling,scale),point(3,ceiling,scale),stone)
  }
  const tiered=r()>.49
  block(base,tiered?top-11:top,1,true)
  if(tiered)block(top-11,top,.82,true)
  block(top,top+2.3,.65,false)
  block(top+2.3,top+3.4,.33,false)
  block(base,-6.31,1.16,false)
  for(let i=0;i<4;i++){
    b.beam(point(i,-6.11,1.16),point((i+1)%4,-6.11,1.16),.47,.43,'f4a26c',1)
  }
  if(lit&&!tiered){
    const stripe=r()>.43?'f78264':'a4a5ef'
    for(let i=0;i<4;i++){
      b.beam(point(i,top-.38),point((i+1)%4,top-.38),.58,.64,stripe,1)
      if(i%2===0)b.beam(point(i,base),point(i,top+.217),.47,.42,stripe,1)
    }
  }
  const y=top+2
  if(height>79){
    const mast=new T.Vector3(x,y+height*.134,z)
    b.beam(new T.Vector3(x,y,z),mast,.398,.498,stone)
    b.glow(mast,2.1,'f9335b')
  }
}
function skyline(b:Block,s:number){
  const area=b.track.area(s)
  if(b.track.tunnel(s)&&b.track.tunnel(s+96)&&b.track.tunnel(s-96))return
  const r=rng(s*69069+b.track.course.seed)
  for(const side of [-1,1]){
    const urban=area===1
    const open=b.track.bridge(s)
    if(!urban&&(side>0||open||area===2))continue
    for(let i=0;i<(urban?5:3);i++){
      const distant=open
      const u=side*((distant?115:urban?31:47)+i*28+r()*13)
      const w=10+r()*12
      const h=19+r()**1.47*(urban?106:47)+i*5
      const loc=s+24*r(),depth=15+r()*16
      // A high inner bank can be close to the next switchback. Reject lots
      // whose footprint would intersect any nearby stretch of road.
      const p=b.at(loc,u,0)
      let safe=true
      for(let k=-260;k<=260;k+=12){
        const q=b.track.at(loc+k)
        if(Math.hypot(p.x-q.x,p.z-q.z)<12+Math.hypot(w,depth)*.5){safe=false;break}
      }
      if(safe)tower(b,loc,u,w,depth,h,Math.floor(r()*1e7))
    }
  }
}

function quay(b:Block,s:number){
  const pt=(ds:number,u:number,y:number)=>{
    const p=b.at(s+ds,u,0)
    p.y=y
    return p
  }
  b.panel(pt(0,-33,-12.6),pt(8,-33,-12.6),pt(8,-33,-6.4),pt(0,-33,-6.4),stone)
  b.panel(pt(0,-33,-6.4),pt(8,-33,-6.4),pt(8,-135,-6.4),pt(0,-135,-6.4),shadow)
  b.beam(pt(0,-33,-6.21),pt(8,-33,-6.21),.21,.28,amber,1)
  b.glow(pt(0,-32.81,-6.33),2.4,'fa692b')
}
function ferry(b:Block,s:number){
  const at=(u:number,y:number,z:number)=>{
    const p=b.at(s+z,55+u,0)
    p.y=-12+y
    return p
  }
  b.beam(at(-15,1.1,0),at(15,1.1,0),6.5,2.7,'1d2b42',0,true)
  b.beam(at(-14,2.3,0),at(15,2.3,0),6.6,.22,amber,1)
  b.beam(at(-11,4.27,0),at(12,4.27,0),5.76,3.5,'b2a096',0,true)
  b.beam(at(-6,6.63,0),at(6,6.63,0),5.02,1.4,stone,0,true)
  b.beam(at(1,6,0),at(1,11,0),.34,.46,chalk)
  b.glow(at(1,11,0),1.8,'ff4144')
  for(let i=0;i<11;i++){
    for(const h of [3.61,5.11]){
      b.beam(at(-10+i*2,h,-2.92),at(-8.6+i*2,h,-2.92),.29,.87,cream,1,true)
    }
    b.glow(at(-10+i*2,4.11,-3.04),1.9,'ef7b34')
  }
}
function crane(b:Block,s:number){
  const pivot=b.at(s,-34,23)
  const peak=b.at(s,-34,31)
  const end=b.at(s,-9,24)
  const far=b.at(s,-47,24)
  b.beam(b.at(s,-34,-10),peak,1.6,1.6,'b74138')
  b.beam(end,far,1.2,1.3,'b74138')
  b.beam(end,peak,.117,.117,shadow)
  b.beam(peak,far,.117,.117,shadow)
  b.beam(end,b.at(s,-9,11),.098,.098,shadow)
  b.box(s,-9,11,.741,1.43,.76,shadow)
  b.box(s,-47,24,3.8,3.9,3.488,metal)
  b.box(s,-31.6,22.7,3.9,2.1,3.29,'d68547')
  b.beam(pivot,b.at(s,-31.5,22),.38,.38,shadow)
  b.glow(peak,1.73,'fe3156')
  b.glow(end,1.97,'fe2715')
}

/** A 192 m section streams into the camera frustum before it is visible. */
export function structures(b:Block,start:number,end:number){
  const track=b.track
  for(let s=start;s<end;s+=8){
    const w=track.half(s)
    const tunnel=track.tunnel(s+4)
    for(const side of [-1,1]){
      if(tunnel){
        vault(b,s,side,w)
      }else{
        guard(b,s,side,w)
        bridge(b,s,side,w)
        if(s%(track.area(s)===2?96:32)===0)lamp(b,s,side,w)
        if(track.tunnel(s+12)||track.tunnel(s-4)){
          const offset=track.tunnel(s+12)?8:0
          b.box(s+offset,side*(w+5.6),2.34,10.57,17.84,3.1,stone)
          b.box(s+offset,side*(w+5.6),1.75,10.57,14.1,3.3,metal)
          if(side===1){
            b.box(s+offset,0,10.412,2*w+22.1,6.8,4.18,stone)
            b.box(s+offset,0,7.14,2*w+1.024,.47,4.663,amber,1)
          }
        }
      }
    }
    if(s%32===0)skyline(b,s)
    if(!tunnel&&viaduct(track,s))highLine(b,s)
    if(!tunnel&&track.area(s)===2)mountain(b,s)
    if(track.area(s)===0&&!tunnel){
      if(!track.bridge(s))quay(b,s)
      if((s-112)%736===0)ferry(b,s)
      if((s-96)%1056===0)crane(b,s)
    }
    if(!tunnel&&s>0&&s<track.length-80){
      if(track.course.tunnels.some(([a])=>Math.abs(a-s-66)<4.01))sign(b,s,w,12)
      else if((s-112)%576===0)sign(b,s,w,track.area(s)*4+Math.floor(s/576)%4)
    }
    if(track.length>=s&&track.length<s+8)sign(b,track.length,w,15,true)
  }
}
