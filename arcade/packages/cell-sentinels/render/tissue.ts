import {rng} from '../../platform/math'
import {edges,height,nearest,pump,rim,width,type Vec} from '../geometry'

export type Ink=CanvasRenderingContext2D
export const circle=Math.PI*2
export function dot(c:Ink,x:number,y:number,r:number,color:string|CanvasGradient,edge?:string,weight=2){
  c.beginPath()
  c.arc(x,y,r,0,circle)
  c.fillStyle=color;c.fill()
  if(edge){c.strokeStyle=edge;c.lineWidth=weight;c.stroke()}
}
export function ring(c:Ink,p:Vec,r:number,color:string,weight=2){
  c.beginPath()
  c.arc(p.x,p.y,r,0,circle)
  c.strokeStyle=color;c.lineWidth=weight;c.stroke()
}
export function line(c:Ink,points:Vec[],stroke:string|CanvasGradient,weight:number){
  c.beginPath()
  c.moveTo(points[0].x,points[0].y)
  for(const v of points.slice(1))c.lineTo(v.x,v.y)
  c.strokeStyle=stroke;c.lineWidth=weight;c.stroke()
}
function wash(c:Ink,x:number,y:number,r:number,color:string){
  const shade=c.createRadialGradient(x,y,0,x,y,r)
  shade.addColorStop(0,color);shade.addColorStop(1,'#bbffe900')
  dot(c,x,y,r,shade)
}

function bud(c:Ink,angle:number,size:number,tone:number){
  c.save()
  c.rotate(angle);c.scale(size,size)
  const fills=['#299585','#42b29a','#69cc9e','#9de5ad']
  const edge=['#228379','#268f80','#3aa789','#57bb90']
  c.beginPath()
  c.moveTo(-3,6)
  c.bezierCurveTo(-32,-18,-31,-55,-7,-65)
  c.bezierCurveTo(23,-77,35,-37,16,-15)
  c.quadraticCurveTo(9,-6,-3,6)
  c.lineWidth=2.8;c.strokeStyle=edge[tone]
  c.fillStyle=fills[tone]
  c.fill();c.stroke()
  c.strokeStyle='#ccffe78f'
  c.beginPath();c.moveTo(-15,-43);c.quadraticCurveTo(-13,-59,-1,-59);c.lineWidth=5;c.stroke()
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(3,-18,1,-31);c.lineWidth=3;c.strokeStyle=edge[tone];c.stroke()
  c.restore()
}

function rosette(c:Ink,x:number,y:number,size:number,seed:number){
  const rnd=rng(seed)
  c.save();c.translate(x,y);c.scale(size,size)
  c.globalAlpha=.28
  dot(c,2,9,61,'#207869')
  c.globalAlpha=1
  for(let i=0;i<8;i++)bud(c,cir(i,8)+rnd()*.19,.76+rnd()*.34,Number(rnd()>.62))
  for(let i=0;i<5;i++)bud(c,cir(i,5)+.39,.5+rnd()*.16,1+Number(rnd()>.53))
  dot(c,0,0,17,'#319580')
  dot(c,0,-5,15,'#77dbac')
  dot(c,-5,-9,4,'#b8f5c0')
  c.restore()
  function cir(i:number,count:number){return circle*i/count}
}
function cells(c:Ink){
  // The field is cached. Decorative cells never participate in a hit test.
  const random=rng(0x6a71)
  for(let i=0;i<85;i++){
    const x=random()*width,y=random()*height,r=13+random()*42
    if(nearest({x,y}).distance<56+r)continue
    c.save()
    c.translate(x,y);c.rotate(random()*circle)
    c.scale(1,.73+random()*.32)
    c.beginPath()
    for(let j=0;j<7;j++){
      const a=circle*j/7
      const t=r*(.9+random()*.2)
      c.lineTo(Math.cos(a)*t,Math.sin(a)*t)
    }
    c.closePath()
    c.lineWidth=3;c.strokeStyle='#e2ffda42';c.stroke()
    c.fillStyle='#d0ffd519';c.fill()
    c.beginPath();c.ellipse(-.14*r,.1*r,.38*r,.31*r,.5,0,circle)
    c.fillStyle='#e5ffde3b';c.fill()
    dot(c,r*.37,r*.25,Math.max(2,r*.065),'#f6ffe454')
    c.restore()
  }
  for(let i=0;i<70;i++){
    const x=random()*width,y=random()*height
    if(nearest({x,y}).distance<67||Math.hypot(x-pump.x,y-pump.y)<83)continue
    const size=.35+random()*.47
    c.save()
    c.translate(x,y);c.scale(size,size);c.rotate((random()-.5)*1.3)
    if(random()>.47){
      for(const a of [-.8,-.08,.75]){
        c.beginPath()
        c.ellipse(Math.sin(a)*12,-Math.cos(a)*12,3.7,a<0?11:8,a,0,circle)
        c.fillStyle='#38ab8caa';c.fill()
      }
    }
    dot(c,17,0,3,'#fff8c7cc');dot(c,25,5,2,'#fff8c7cc');dot(c,24,-6,2,'#fff8c7cc')
    c.restore()
  }
  for(const [i,[x,y,s]] of [
    [-6,116,.87],[120,0,.6],[55,12,1.05],[5,55,.65],[1182,133,.66],[1201,58,1.16],
    [1115,-15,.89],[28,724,1.08],[115,814,.96],[4,791,.8],[1192,692,.8],[1113,813,.84],
    [1182,779,1.2],[609,821,.56],[507,-12,.59],[528,-18,.48]
  ].entries())rosette(c,x,y,s,i+14)
  for(const [x,y] of [[84,747],[65,767],[1084,28],[1114,46],[1139,734],[73,87],[1166,678]]){
    dot(c,x,y,8,'#309a85');dot(c,x,y-2,7,'#f7da82');dot(c,x-2,y-5,2.4,'#fff4c6')
  }
}

function vessel(c:Ink){
  const path=new Path2D()
  for(const {points} of edges){
    path.moveTo(points[0].x,points[0].y)
    for(const a of points.slice(1))path.lineTo(a.x,a.y)
  }
  const gradient=c.createLinearGradient(0,110,0,765)
  gradient.addColorStop(0,'#ffe0b4');gradient.addColorStop(.58,'#ffd0a3');gradient.addColorStop(1,'#ffc396')
  const border=c.createLinearGradient(0,110,0,765)
  border.addColorStop(0,'#e9937a');border.addColorStop(1,'#e47b65')
  function paint(size:number,color:string|CanvasGradient,dy=0){
    c.save()
    c.translate(0,dy)
    c.strokeStyle=color;c.lineWidth=size;c.stroke(path)
    c.restore()
  }
  // Layer the *whole* graph at each thickness. A join has no internal rim.
  paint(2*rim+4,'#0e706930',8)
  paint(2*rim,'#307974')
  paint(2*rim-5,'#ffd7ad')
  paint(2*rim-7,'#fff3d3',-1)
  paint(2*rim-15,border)
  paint(2*rim-22,'#ffbb92',1.8)
  paint(2*rim-25,gradient,3.3)
  for(const x of [30,46]){
    const chevron=[{x,y:395},{x:x+10,y:405},{x,y:415}]
    line(c,chevron,'#ffe5be',7)
    line(c,chevron.map(p=>({...p,y:p.y-2})),'#d88366',4.8)
  }
}

export function tissue(c:Ink){
  const sea=c.createLinearGradient(0,0,90,height)
  sea.addColorStop(0,'#98e5ca');sea.addColorStop(.5,'#83d9be');sea.addColorStop(1,'#57bfb2')
  c.fillStyle=sea;c.fillRect(0,0,width,height)
  c.lineCap=c.lineJoin='round'
  wash(c,540,40,650,'#d9ffe565')
  wash(c,917,670,410,'#85e6c582')
  cells(c)
  vessel(c)
}

// A short, double pulse on a fixed footprint. The border never moves.
export function heart(c:Ink,time:number,low:boolean){
  const {x,y}=pump
  c.save();c.translate(x,y)
  dot(c,0,7,55,'#18676288')
  dot(c,0,0,54,'#ffedc3','#163a4c',4)
  dot(c,0,0,46,'#225164','#1b4252',3)
  dot(c,0,0,39,'#15354b','#356176',2)
  const t=time%1.25
  const factor=time?1+.09*Math.exp(-((t-.16)**2)/.004)+.055*Math.exp(-((t-.36)**2)/.004):1
  c.scale(factor,factor)
  const shape=new Path2D('M0 28 C-7 22 -32 5 -32 -10 C-32 -29 -13 -36 0 -21 C13 -36 32 -29 32 -10 C32 5 7 22 0 28 Z')
  c.fillStyle=low?'#ec3e55':'#f43e61'
  c.strokeStyle='#0c2537';c.lineWidth=5;c.stroke(shape);c.fill(shape)
  c.translate(0,-3)
  c.fillStyle=low?'#ff7352':'#ff6279';c.fill(shape)
  c.strokeStyle='#fff5da';c.lineWidth=4
  c.beginPath();c.moveTo(-22,-9);c.quadraticCurveTo(-22,-19,-14,-19);c.stroke()
  c.restore()
}
