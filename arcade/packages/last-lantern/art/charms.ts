import {clamp} from '../../platform/math'
import type {Journey} from '../journey'
import type {Barrier} from '../plan'
import {crosses} from '../plan'
import {inShot,type Angle} from './camera'
import {black,box,cream,gold,gradient,halo,line,mod,orb,paint,path,poly,red,tau,turn,type Pen} from './pen'
import {lamp} from './hero'
const night='#211629'
const violet='#7543ae'
const bright='#ffc9ff'

/** The fixed bell and the bell at the end of each roof share a silhouette. */
function belfry(c:Pen,x:number,y:number,lit:boolean,t:number,size:number){
  turn(c,x,y,size)
  if(lit)halo(c,0,-110,164,240,'#ff9629',.59)
  for(const side of [-1,1]){
    turn(c,40*side,0)
    path(c,'M-6 0 L-4 -160 H4 L6 0Z',gradient(c,-5,0,5,0,'#381c1f','#9c3921','#2f1b26'),black,1.5)
    box(c,black,-10,-13,20,13);box(c,gold,-9,-14,18,2)
    box(c,black,-7,-142,14,6);box(c,gold,-7,-139,14,1.5)
    line(c,'#74141b',3,-5,-103,5,-111,-5,-117,5,-118)
    line(c,black,4,0,-111,-side*26,-149)
    c.restore()
  }
  path(c,'M-69 -171 Q-49 -150 0 -193 Q43 -154 69 -171 Q65 -143 0 -149 Q-63 -144 -69 -171Z',black,'#7b583a',1.7)
  path(c,'M-68 -170 Q-48 -149 0 -193 Q43 -154 68 -171 M-57 -156 Q0 -149 57 -156',undefined,gold,1.55)
  line(c,'#7c3c24',4,-56,-149,57,-149)
  for(let j=-4;j<=4;j++)line(c,'#326271',3,j*8,-174+Math.abs(j)*3,j*11,-159)
  orb(c,0,-194,4,6,black,gold)
  line(c,night,3,0,-149,0,-120)
  for(const i of [-1,1]){
    line(c,night,1.2,i*61,-159,i*61,-139)
    box(c,'#a1261f',i*61-2,-139,4,22)
    box(c,gold,i*61-3,-139,6,3)
  }
  turn(c,0,-132,1,lit?Math.sin(t*2.6)*.175:0)
  const metal=lit?gradient(c,-28,0,29,0,'#a23210',cream,'#fffbdc',gold):gradient(c,-28,0,27,0,'#1d2430','#226369','#785747','#231d22')
  orb(c,0,53,5,6,gold,black)
  path(c,'M-28 49 Q-19 43 -21 23 Q-18 7 0 6 Q20 8 21 25 Q20 42 28 49 L28 53 H-28Z',metal,black,2.1)
  line(c,gold,2,-23,45,23,45)
  line(c,gold,1.4,-19,22,19,22)
  path(c,'M0 16 L12 32 L0 42 L-12 32Z',lit?'#d79525':night,gold,1.4)
  orb(c,0,31,3,4,cream)
  if(lit)halo(c,0,32,69,77,'#febc36',.76)
  c.restore()
  c.restore()
}
function seal(c:Pen,g:Journey,gate:Barrier,t:number){
  const lift=gate.opened?clamp(1-(t-gate.opened)*2):1
  if(lift<=0)return
  turn(c,gate.x,gate.y)
  c.globalAlpha*=lift
  // Ink curtains part vertically, leaving the gap itself unobscured.
  const gradientInk=gradient(c,0,-360,0,5,'#39225500','#341452df','#35164e','#592963')
  halo(c,2,-109,73,226,'#9b37d8',.45)
  box(c,gradientInk,-12,-361,24,363)
  box(c,gradient(c,0,-360,0,4,'#ffb0ff00','#dc8bf5','#ffe7ff'),-13,-361,3,362)
  for(let i=0;i<7;i++){
    const y=-i*38-19
    const d=Math.sin(t*2+i*3.67)*4
    pathFlower(c,d,y,8+i%2*3)
  }
  for(const side of [-1,1])for(let i=0;i<6;i++){
    const dy=-mod(t*57+35*i,201)
    const dx=(17+Math.sin(t*4+i)*11)*side
    poly(c,'#531b79',dx,dy,dx+side*11,dy-29,dx+side*1,dy-7)
  }
  if(gate.vow)pathFlower(c,0,-107,32)
  c.restore()
  for(const k of gate.knots){
    if(k.cut)continue
    const marked=g.lamp.mode==='set'&&crosses(k,g.lamp,g.p.chest,62)
    const y=k.y+Math.sin(k.x+t*3.6)*4
    c.save()
    c.setLineDash([3,6])
    c.beginPath();c.moveTo(k.x,y)
    c.quadraticCurveTo((gate.x+k.x)/2,gate.y+36,gate.x,gate.y-83)
    paint(c,undefined,'#40204f',2.7)
    c.restore()
    turn(c,k.x,y)
    halo(c,0,0,85,84,'#dd68ff',.69)
    for(let n=0;n<4;n++){
      c.rotate(tau*.25)
      path(c,'M4 -18 Q33 -12 22 -42 Q39 -7 11 -6Z',night)
    }
    pathFlower(c,0,0,29)
    if(marked){
      halo(c,0,0,46,46,'#ffcf19',.8)
      c.beginPath();c.arc(0,0,33,0,tau);paint(c,undefined,cream,2.7)
    }
    c.restore()
  }
}
export function pathFlower(c:Pen,x:number,y:number,r:number){
  turn(c,x,y,r/25)
  path(c,'M0 -30 L25 -1 L0 30 L-25 0Z',night,'#d694fc',1.35)
  for(let i=0;i<4;i++){
    c.rotate(tau*.25)
    path(c,'M0 12 C-29 -4 -6 -30 0 -13 C7 -29 27 -4 0 12Z',violet,bright,1.53)
  }
  path(c,'M0 -12 L8 0 L0 12 L-8 0Z',night,bright,1.8)
  orb(c,0,0,2.2,5,bright)
  c.restore()
}
function crane(c:Pen,x:number,y:number,t:number){
  turn(c,x,y+Math.sin(t*2.79)*7)
  halo(c,0,0,95,92,'#9af8ff',.89)
  path(c,'M-40 -2 L-7 0 L8 16 L-14 9Z','#cbe6e8','#2e8381',1.55)
  path(c,'M-11 10 L25 -22 L36 -13 L26 -15 L10 14Z',cream,'#2e8381',1.8)
  turn(c,-4,9,1,.26*Math.cos(t*3))
  path(c,'M13 5 L-27 -38 L-12 0Z','#ecfffa','#1f757e',2)
  line(c,'#87b5b2',1.66,-23,-32,-6,-5,11,3)
  c.restore()
  path(c,'M-4 1 L10 11 L3 15 L-10 10Z','#ffffff')
  c.restore()
}
function chime(c:Pen,x:number,y:number,t:number){
  turn(c,x,y+4*Math.sin(t*3.5+x))
  halo(c,0,0,35,35,'#ffc323',.548)
  line(c,'#9b311f',2,0,4,-2,15)
  path(c,'M0 -13 L10 -1 L0 12 L-10 -1Z','#9c4211',cream,1.25)
  path(c,'M0 -11 L9 -1 L-1 8 L-6 -1Z',gold)
  path(c,'M0 -7 L4 -1 L0 4 L-4 -1Z','#fff8c2')
  c.restore()
}

export function charms(c:Pen,g:Journey,v:Angle){
  const t=v.reduce?0:v.t
  const {stage:s}=g
  for(const b of s.bells)if(inShot(v,b.x))belfry(c,b.x,b.y,b.lit,t,.92)
  if(inShot(v,s.goal.x,240))belfry(c,s.goal.x,s.goal.y,true,t,1.73)
  for(const gate of s.gates){
    if(inShot(v,gate.x,944)||gate.knots.some(k=>!k.cut&&inShot(v,k.x)))seal(c,g,gate,v.t)
  }
  if(!g.memory&&inShot(v,s.crane.x))crane(c,s.crane.x,s.crane.y,t)
  for(const l of s.lights){
    if(!g.taken.has(l)&&inShot(v,l.x,30))chime(c,l.x,l.y,t)
  }
  for(const cup of s.cradles){
    if(!inShot(v,cup.x))continue
    turn(c,cup.x,cup.y)
    halo(c,0,-33,84,75,'#feb649',.72)
    path(c,'M-21 0 L-8 -29 L8 -29 L21 0Z',black,gold,2)
    path(c,'M-26 -38 Q0 -14 26 -38 L18 -23 H-18Z',gold,black,1)
    if(!cup.live){
      line(c,red,1.8,0,-85,0,-59)
      line(c,cream,3,-6,-65,0,-58,6,-65)
    }
    c.restore()
  }
}

export function thread(c:Pen,g:Journey,v:Angle){
  const {lamp:f,p}=g
  const y=f.y+(v.reduce?0:Math.cos(v.t*3.5)*4)
  if(f.mode==='set'){
    c.save()
    c.setLineDash([4,7])
    c.lineDashOffset=v.reduce?0:v.t*26
    line(c,'#fffab5',1.8,f.x,y,p.x,p.y-50)
    c.restore()
    halo(c,f.x,y+49,99,14,'#ffad36',.9)
    lamp(c,f.x,y,v.reduce?0:.17*Math.sin(v.t*2.7),1.3)
  }
  for(let i=1;i<f.trail.length;i++){
    const a=f.trail[i-1],b=f.trail[i]
    const u=i/f.trail.length
    line(c,'#ff741c91',u*18,a.x,a.y,b.x,b.y)
    line(c,'#ffdd62',u*8,a.x,a.y,b.x,b.y)
    line(c,'#fff9c3',u*4,a.x,a.y,b.x,b.y)
  }
  if(f.mode==='return'){
    halo(c,f.x,y,113,93,'#ff992a',1)
    lamp(c,f.x,y,.69)
  }
}
