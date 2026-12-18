import type {Journey} from '../journey'
import {pathFlower} from './charms'
import {heron,dancer} from './sentinels'
import type {Actor} from '../actors'
import {inShot,type Angle} from './camera'
import {box,cream,gold,gradient,halo,line,orb,paint,path,poly,turn,type Pen} from './pen'

const shadow='#140e25'
const scarlet='#ff482e'
const plum='#45284a'
const pale='#f7e3b7'
const wine='#8b2550'

function warning(c:Pen,f:Actor){
  if(f.state!=='tell')return
  const a=f.chest,q=f.aim
  const end=f.move==='thrust'?q.x+f.dir*64:q.x
  const from=f.move==='sweep'?f.y-23:a.y
  const y=f.move==='thrust'||f.move==='dive'?q.y-37:f.move==='sweep'?f.y-23:q.y
  const r=f.progress
  c.save()
  c.setLineDash([6,5])
  line(c,'#4a112ccc',2.8,a.x,from,end,y)
  const dx=a.x+(end-a.x)*r,dy=from+(y-from)*r
  c.setLineDash([])
  line(c,scarlet,2.87,a.x,from,dx,dy)
  c.restore()
  turn(c,dx,dy,1,Math.atan2(y-from,end-a.x))
  poly(c,'#6e1748',-9,-10,10,0,-9,10,-4,0)
  line(c,'#ffc091',2.74,-6,-8,6,0,-6,8)
  c.restore()
  // The closing fan and bright tell turn white just before contact.
  turn(c,f.x,f.y-(f.elite?205:115))
  c.beginPath();c.arc(0,0,16,0,Math.PI*2)
  paint(c,'#2d1023','#451131',2)
  c.beginPath();c.arc(0,0,15,-Math.PI*.5,Math.PI*(r*2-.5))
  paint(c,undefined,r>.76?cream:scarlet,3.6)
  poly(c,cream,-2,-10,3,-10,1,3,-1,3)
  orb(c,0,8,2.34,2.34,cream)
  c.restore()
}
function ward(c:Pen,f:Actor,t:number){
  turn(c,0,f.kind==='lion'?-75:-56)
  const ink=f.bound?'#eec5ff':'#ffce86'
  const r=f.kind==='lion'?111:73
  if(f.armoured){
    c.beginPath();c.arc(0,0,r,-1.14,1.19)
    paint(c,undefined,'#401a52a1',4.45)
    paint(c,undefined,ink,1.92)
    if(f.bound){
      halo(c,r,0,82,72,'#9637e8',.682)
      pathFlower(c,r-3,0,26+2.6*Math.cos(t*6))
    }
  }else{
    for(const dx of [-1,1]){
      turn(c,dx*(r-7+Math.sin(t*5)*5),0)
      c.scale(dx,1)
      line(c,duskColour,4,8,-9,-1,0,8,9)
      line(c,cream,2.44,8,-9,-1,0,8,9)
      c.restore()
    }
  }
  c.restore()
}
const duskColour='#3a141f'
function mask(c:Pen,alert:boolean,beak=false){
  path(c,'M-19 -10 Q-18 -22 -32 -29 Q-7 -30 -2 -16 L16 -15 L29 -27 L23 -2 L19 10 L11 20 L-8 15 L-16 6Z',shadow,plum,2)
  path(c,'M-14 -13 L-3 -5 L10 -12 L17 -10 L21 4 L14 14 L9 18 L-5 13 L-12 3Z',
    gradient(c,-12,3,16,-7,'#998a93',pale,'#fff2cf'),shadow,1.46)
  path(c,'M-6 -5 L6 2 L12 -1 L8 4 L2 6Z M13 3 L19 -4 L18 2Z',shadow)
  line(c,scarlet,1.6,1,2,7,3)
  if(beak)poly(c,'#e5b061',8,9,41,13,17,2)
  else path(c,'M1 10 L9 8 L14 10 L9 13Z',wine)
  path(c,'M-12 0 Q-13 10 -4 9 M-9 -5 L-6 6 M18 8 L15 3',undefined,'#af2530',1.53)
  path(c,'M-3 -11 L7 -18 L16 -12 L11 -6Z',gold)
  if(alert)halo(c,6,1,39,23,'#ff2410',.96)
}

function feathers(c:Pen,t:number,charge:number){
  for(const sign of [-1,1]){
    turn(c,0,0,1,-.84-charge*.44+Math.sin(t*7+sign)*.62)
    c.scale(sign,.99)
    path(c,'M1 4 C-25 7 -54 3 -81 -41 Q-74 -4 -50 8 L-68 3 L-52 18 L-37 18 L-41 23 L-21 23Z',shadow)
    path(c,'M-73 -24 Q-54 0 -24 3 L-13 15 L-44 11Z',plum)
    path(c,'M-65 -12 Q-50 4 -30 6 M-52 3 L-43 10 M-39 6 L-23 12',undefined,'#bc6272',1.35)
    c.restore()
  }
}
function sleeve(c:Pen){
  path(c,'M-8 -4 L21 -9 L41 -3 L39 6 L18 27 L-8 12Z',plum,shadow,2)
  path(c,'M34 -4 L12 24 M22 -4 L13 9 L22 6 L18 15',undefined,'#c68281',1.45)
  path(c,'M32 -4 L46 -4 L49 2 L39 6 L32 4Z',pale,shadow,1.2)
}
function bow(c:Pen,amount:number){
  turn(c,38,-1)
  path(c,'M-19 -45 Q39 0 -19 45 Q21 0 -19 -45Z',plum,shadow,2)
  line(c,pale,1.25,-18,-43,-15-amount*24,0,-18,43)
  line(c,scarlet,2.22,-19-amount*24,0,34-amount*17,0)
  c.restore()
}
function polearm(c:Pen,striking:boolean){
  turn(c,35,0,1,striking?-.12:-.87)
  line(c,shadow,5,-38,0,38,0)
  line(c,gold,1.2,-34,-1,35,-1)
  path(c,'M16 -4 Q36 -21 61 -16 Q52 -6 62 3 L28 7 L13 0Z',plum,shadow,2)
  path(c,'M59 -14 Q53 -9 62 3 L21 6 L31 3Z',scarlet)
  c.restore()
}
function shield(c:Pen,charge:number){
  turn(c,28-charge*13,1,1,.056+charge*.264)
  path(c,'M-19 -44 L15 -29 L21 28 L0 51 L-24 31 L-26 -26Z',shadow,'#684376',2.43)
  path(c,'M-14 -34 L9 -26 L16 24 L0 44 L-19 30 L-18 -20Z',plum,gold,1.5)
  path(c,'M-12 -6 L-3 -27 L9 -2 L-3 27Z',shadow,'#d05b8b',2.1)
  path(c,'M-6 -2 L-4 -15 L3 -2 L-4 10Z',scarlet)
  c.restore()
}

function cast(c:Pen,f:Actor,t:number){
  const alert=f.state==='tell'
  const wind=alert?f.progress:0
  const swipe=f.state==='strike'
  const beat=Math.sin(t*10+f.nest.x)
  const walk=f.state==='hunt'&&Math.abs(f.x-f.nest.x)>2?beat:0
  const height=f.flying?39:45+Math.sin(t*3.43+f.nest.x)*1.7-11*wind-(f.state==='stunned'?10:0)
  const reach=swipe&&f.move==='thrust'
  const angle=wind*-.285+(reach?.58:0)-f.wound*1.4
  const spread=reach?1:walk
  if(!f.flying)for(let i=-1;i<=1;i+=2){
    const toe=i*(13+spread*19)
    const lift=-Math.max(0,i*walk*8)
    line(c,shadow,10,i*7,14-height,toe+9,-19,toe,lift-5,toe+7,lift-4)
    line(c,plum,3,toe+9,-18,toe,lift-6)
  }
  turn(c,0,-height,1,angle)
  if(f.flying)feathers(c,t,wind)
  path(c,'M0 -31 L-30 -19 L-48 -26 L-35 -10 L-40 3 L-24 3 L-43 25 L-18 18 L-26 36 L5 22 L24 26 L15 -13Z',
    gradient(c,-35,0,22,4,shadow,'#271938',plum),shadow,2.1)
  path(c,'M-21 -14 L-8 -9 L-26 19 L1 7 L-5 15 L10 10 L4 -7Z',plum)
  line(c,wine,3,-29,-17,-18,-8,-28,11)
  line(c,gold,1.2,-15,14,-4,9,-11,21,12,9)
  turn(c,5,-24,1,wind*-.125+f.wound)
  mask(c,alert||swipe,f.flying)
  c.restore()
  if(!f.flying){
    turn(c,-8,0,1,wind*-.82+(swipe?-.11:.22))
    sleeve(c)
    if(f.kind==='archer')bow(c,wind)
    else if(f.kind==='ward'&&f.guard)shield(c,wind)
    else polearm(c,swipe)
    c.restore()
  }
  c.restore()
}

function lion(c:Pen,f:Actor,t:number){
  const charged=f.state==='tell'?f.progress:0
  const roar=f.state==='strike'||f.state==='shift'
  const size=[.89,.95,1][f.phase]
  const fire=['#a15fa9','#f65a37','#ffc157'][f.phase]
  turn(c,0,-82+Math.sin(t*2.4)*5+charged*22,size,-.079+charged*-.22)
  for(const j of [-1,1]){
    turn(c,32*j,14,1.18,j*.25)
    path(c,'M-23 3 L25 -13 L14 38 L20 52 L28 62 L-31 61 L-24 43Z',shadow,plum,2.15)
    for(let i=-1;i<2;i++)poly(c,pale,i*11-5,51,i*11+8,53,i*11+11,67)
    path(c,'M-20 16 L21 8 L17 19 L-17 28Z',plum,gold,1.3)
    c.restore()
  }
  path(c,'M-21 35 Q-104 7 -135 -71 Q-114 -50 -76 -52 L-109 -103 L-34 -69 L20 -59Z',shadow,plum,2)
  for(let i=0;i<20;i++){
    turn(c,0,-12,i%2?.98:1.11,i*Math.PI*.1+Math.sin(t*2.2+i)*.13)
    path(c,'M-28 -31 Q-49 -60 -15 -88 Q-18 -57 34 -64 L19 -44 Q11 -18 -28 -31Z',i%2?plum:shadow,shadow,2.18)
    path(c,'M-24 -51 Q-34 -65 -18 -78 C-21 -66 -6 -56 -2 -53',undefined,i%3===1?gold:fire,1.86)
    c.restore()
  }
  // Three lacquer horns, one for each vow.
  for(let i=-1;i<2;i++){
    turn(c,4+i*41,-45,i?.885:1,i*.43)
    path(c,'M-9 19 Q-29 -19 4 -74 Q-6 -32 12 13Z',pale,'#2b1831',3)
    line(c,fire,3,-8,1,4,-4)
    if(i+1>=f.phase)halo(c,3,-45,39,48,fire,.68)
    c.restore()
  }
  turn(c,15,-12,1,Math.sin(t*1.43)*.08+f.wound*.88)
  path(c,'M-65 -36 L-27 -33 L-3 -51 L20 -33 L53 -41 L48 0 L30 38 L-1 54 L-45 24Z',shadow,gold,3)
  for(const i of [-1,1]){
    c.save()
    c.scale(i,1)
    path(c,'M1 3 L4 -26 L39 -47 L58 -40 L39 -31 L27 -26 L50 -26 L38 -4 L25 5 L42 14 L28 29 L13 29Z',pale)
    path(c,'M6 -9 Q35 -44 45 -31 Q19 -25 34 -18 Q30 -8 6 -9',shadow,fire,2)
    orb(c,23,-19,6,6,fire);halo(c,23,-19,22,20,fire,.78)
    line(c,fire,3.4,40,12,20,8,31,19)
    path(c,'M15 17 Q45 7 91 53 Q57 29 41 28Z',pale)
    c.restore()
  }
  path(c,'M-14 9 Q-16 2 -8 2 L12 3 Q17 12 2 18Z',fire)
  path(c,'M-30 14 Q-1 29 29 15 L24 38 Q-5 63 -32 31Z',shadow)
  for(const x of [-24,-13,11,21])poly(c,cream,x-4,21,x+5,21,x,35)
  turn(c,0,roar?10:0)
  path(c,'M-31 23 Q0 44 30 25 L23 47 L0 64 L-26 42Z',pale,shadow,2)
  path(c,'M-13 41 L0 49 L13 41 L0 58Z',fire)
  c.restore()
  if(roar)halo(c,0,24,103,78,fire,.83)
  c.restore()
  c.restore()
}


export function enemies(c:Pen,g:Journey,v:Angle){
  const t=v.reduce?0:v.t
  for(const f of g.foes){
    if(f.hp<=0||!inShot(v,f.x,680))continue
    const fade=f.state==='tell'
    warning(c,f)
    turn(c,f.x,f.y,f.elite&&f.kind!=='lion'?1.56:1)
    c.scale(f.dir,1)
    if(!f.flying)orb(c,0,-2,36,4,'#0e091f99')
    if(fade)halo(c,0,-66,78,73,'#ff3b11',.21+f.progress*.38)
    if(f.kind==='lion')lion(c,f,t)
    else if(f.kind==='heron')heron(c,f,t)
    else if(f.kind==='dancer')dancer(c,f,t)
    else cast(c,f,t)
    if(f.state==='strike'&&(f.move==='thrust'||f.move==='sweep')){
      const reach=f.move==='sweep'?169:89
      c.beginPath();c.moveTo(-7,-65)
      c.quadraticCurveTo(reach,-83,reach,-15)
      c.quadraticCurveTo(reach*.71,-51,-7,-65)
      paint(c,'#ff533baa','#ffe683',2)
    }
    if(f.elite)ward(c,f,t)
    if(f.wound)halo(c,0,-48,64,69,'#ffdcc8',f.wound*4.73)
    if(f.block)halo(c,29,-39,54,82,'#c873ff',f.block*4.23)
    if(!f.elite&&f.hp<f.total&&!fade){
      box(c,shadow,-22,-109,44,6)
      box(c,'#ffd4c2',-20,-107,40*f.hp/f.total,2)
    }
    c.restore()
  }
  for(const bolt of g.shots){
    turn(c,bolt.x,bolt.y,1,Math.atan2(bolt.vy,bolt.vx))
    const col=bolt.reflected?cream:scarlet
    halo(c,-9,0,42,28,col,.68)
    path(c,'M-41 0 L-8 -5 L-9 -10 L12 0 L-9 10 L-8 5Z',col,shadow,2)
    line(c,cream,2,-16,0,7,0)
    c.restore()
  }
}
