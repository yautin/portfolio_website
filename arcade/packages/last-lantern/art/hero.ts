import {clamp,mix} from '../../platform/math'
import type {Journey} from '../journey'
import {black,box,cream,gold,gradient,halo,line,orb,paint,path,red,tau,turn,type Pen} from './pen'
import type {Angle} from './camera'
import type {Silk} from './cloth'

const bronze='#b98855'
const outline='#090f1b'
const blue='#172b3c'
/** Inverse kinematics on two equal leg segments, knee forward. The first
 * half-cycle travels backwards at ground velocity while the sole is planted. */
function leg(c:Pen,h:number,phase:number,run:number,air:number,far:boolean,dash:boolean){
  const start=far?-6.5:6
  const flying=phase>=.5
  const advance=flying?Math.sin((phase-.75)*tau):1-phase*4
  const lift=flying?Math.sin((phase-.5)*tau):0
  let x=mix(start*1.53,advance*28.75,run)
  let y=-2-lift*23*run
  if(air!==0||dash){
    x=far?-23:18
    y=far?-18+air*5:-14-air*8
  }
  if(dash){x=far?-50:-6;y=far?-15:-4}
  const dx=x-start,dy=y+h
  const r=Math.max(1,Math.hypot(dx,dy))
  const bend=Math.sqrt(Math.max(0,22**2-r**2*.25))
  const kx=start+dx*.5+dy*bend/r,ky=-h+dy*.5-dx*bend/r
  line(c,outline,12,start,-h,kx,ky,x,y-3)
  line(c,far?black:blue,9,start,-h,kx,ky,x,y-4)
  line(c,far?'#624b40':bronze,1.4,kx+4,ky,x+4,y-5)
  for(let j=0;j<3;j++){
    const v=.16+j*.21
    const mx=mix(kx,x,v),my=mix(ky,y,v)
    line(c,far?'#3d302a':'#bd8c59',1,mx-4,my-1,mx+4,my+1)
  }
  turn(c,x,y,1,far&&air?1:lift*run*.92)
  path(c,'M-6 -7 L3 -6 Q5 -2 12 -2 L14 1 Q11 4 -6 2Z',outline)
  line(c,bronze,1,-6,.25,10,.25,14,-1)
  c.restore()
}
function hat(c:Pen){
  path(c,'M-11 -3 Q-2 -10 10 -3 L11 13 Q6 20 0 18 L-9 9Z',outline)
  path(c,'M-5 9 Q-10 20 -23 18 Q-14 17 -16 12 Q-25 16 -27 12 Q-15 13 -10 2Z',black)
  path(c,'M3 9 L9 9 L9 11 L4 12Z',cream)
  line(c,gold,.83,11,3,12,13,7,17)
  path(c,'M-36 4 Q-23 1 -4 -15 Q1 -19 7 -13 Q21 -2 36 2 Q14 9 1 7 Q-19 7 -36 4Z',
    gradient(c,-30,-7,33,5,'#140f16','#453024','#281e21','#654527'),outline,1.9)
  for(let i=-6;i<=6;i++){
    const x=i*5
    line(c,i%3===0?'#b48945':'#8b5d33',.77,x*.2,-13, x,3.2+Math.cos(i*.39))
  }
  path(c,'M-36 4 Q-5 3 36 2 Q22 7 -3 7Z',black)
  path(c,'M-35 4 Q-11 6 35 2',undefined,bronze,1.23)
  path(c,'M5 -13 Q25 0 36 1',undefined,cream,1.66)
  line(c,'#edbd61',1.25,0,-14,14,-8,23,-4)
  orb(c,0,-15,4.75,1.8,bronze,gold,.88)
  box(c,black,-2,-19,4,4)
  for(let i=0;i<10;i++)line(c,black,1,-30+i*3,5,-32+i*3,7+(i%3))
}
function robe(c:Pen,t:number,flow:number){
  // Separate cloth lobes with a gold border and a repeating cloud motif.
  const shadow=gradient(c,-35,17,26,29,'#182735',outline,'#1e3847','#292637')
  turn(c,-7,0,1,flow*.58+Math.sin(t*4)*.08)
  path(c,'M1 2 Q-17 13 -29 40 L-40 52 L-27 50 L-33 58 L-15 52 L-6 55 L8 32Z',shadow,outline,1.5)
  path(c,'M-4 10 Q-14 30 -30 45 L-29 40 Q-13 23 -12 16Z','#48505a')
  path(c,'M-35 49 Q-20 45 -11 33 M-20 53 L-8 43',undefined,bronze,1.22)
  c.restore()
  path(c,'M-2 -2 Q-13 -1 -18 12 L-16 23 Q-17 37 -29 52 L-11 50 L-7 53 Q8 48 23 53 L15 40 L14 24 L12 4Z',shadow,outline,2)
  path(c,'M-4 0 Q-16 25 -13 44 L-5 28 L-1 11Z','#324656')
  path(c,'M9 7 L-2 25 L-12 49 L-6 48 L3 29 L15 11Z','#4d3c37')
  path(c,'M11 4 L-3 26 L-11 49 M2 5 L12 23 L19 50 M-23 48 Q-12 47 -4 49 Q6 45 20 50',undefined,bronze,1.15)
  path(c,'M-20 43 Q-19 40 -15 41 C-18 35 -9 34 -9 39 C-13 36 -14 42 -7 41 M7 38 Q14 37 12 42 L9 42 Q8 40 10 40 M0 45 L14 45',undefined,'#c59d5c',1.06)
  path(c,'M-16 22 Q0 26 14 19 L15 25 Q-3 31 -16 27Z','#682a23',bronze,1)
  orb(c,3,25,3.6,4,'#472525',gold,1.36)
  line(c,red,2,2,28,-1,36,4,40)
}

export function lamp(c:Pen,x:number,y:number,theta:number,s=1){
  turn(c,x,y,s,theta)
  halo(c,0,0,126,133,'#ff7622',.38)
  halo(c,0,0,51,56,'#ffb632',.72)
  line(c,black,1.64,-5,-15,0,-24,6,-15)
  line(c,gold,.82,0,-21,0,-14)
  path(c,'M-13 -14 L4 -17 L13 -13 L13 13 L4 17 L-13 13Z',
    gradient(c,0,-15,0,16,'#f89621','#ffea72','#fff9c1','#ffac23'),'#a4390d',2)
  path(c,'M5 -16 L13 -13 L13 13 L5 16Z','#ff9a1e')
  path(c,'M-16 -13 L-1 -20 L14 -14 L5 -12 L-15 -11 M-15 13 L5 16 L14 13 L8 19 L0 19Z','#a2400f','#ffe675',1)
  line(c,'#b5420d',1.53,-12,-12,-12,13,5,16,5,-13,12,-13,12,14)
  for(let i=-9;i<10;i+=6)line(c,'#c065178c',.83,-10,i,4,i+i*.115,11,i)
  path(c,'M-3 -9 Q-8 -4 -6 2 Q-10 6 -4 10 Q4 6 1 3 L1 -3 L-2 1Z','#fffdf1')
  line(c,red,1.77,1,19,0,23,-4,31)
  orb(c,0,23,2.36,2.1,gold)
  halo(c,-2,0,28,38,'#ffd736',.68)
  c.restore()
}
function sickle(c:Pen,angle:number,chain:number,amount:number){
  turn(c,0,-51,chain===2?1.13:1,angle)
  path(c,'M13 4 L51 1 L94 -11 Q78 3 55 6 L16 8Z',cream,'#66351d',1)
  line(c,'#b72e1e',4,4,6,25,6)
  line(c,gold,3,28,1,29,11)
  if(amount>.08){
    c.globalAlpha*=amount
    path(c,'M86 -9 C87 -53 37 -87 -41 -72 Q29 -97 76 -49 Q94 -30 94 -12Z','#ffa31c99')
    path(c,'M94 -10 C98 -42 62 -100 -32 -77 Q79 -120 102 -13Z',cream)
    path(c,'M86 -11 Q71 -70 -13 -64 M91 -17 Q87 -78 6 -88',undefined,cream,1.3)
    halo(c,81,-30,50,64,'#ffaa33',.72)
  }
  c.restore()
}

/** World translation is the only operation shared by the figure and the lamp.
 * Pose changes leave the gameplay pickup point at chest height. */
export function hero(c:Pen,g:Journey,shot:Angle,silk:Silk){
  const p=g.p
  const t=shot.t
  const x=mix(p.px,p.x,shot.alpha),y=mix(p.py,p.y,shot.alpha)
  const dash=!!p.dash
  const run=p.run
  const cycle=p.stride%1
  const air=p.grounded?0:clamp(p.vy/705,-1,1)||.01
  const bounce=Math.sin(cycle*tau*2)*3.7*run
  const lean=run*9-(p.hurt?11:0)
  const body=dash?27:40+bounce-p.land*59-Math.abs(air)*3-p.hurt*33
  const bob=Math.cos(t*3)*1.37
  const shoulderX=dash?22:lean,shoulderY=-body-(dash?23:31)+bob
  if(g.lamp.mode==='held')halo(c,x,y-51,114,133,'#ff9819',.26)
  c.save()
  if(p.dead)c.globalAlpha*=clamp(p.dead*1.76)
  if(p.invuln>0&&p.invuln<1.1&&p.hp<g.hpMax)c.globalAlpha*=.83+.15*Math.cos(t*22)
  silk.draw(c,x+(shoulderX-8)*p.facing,y+shoulderY,t)
  turn(c,x,y)
  c.scale(p.facing,1)
  leg(c,body,cycle,run,air,true,dash)
  leg(c,body,(cycle+.5)%1,run,air,false,dash)
  turn(c,shoulderX,shoulderY,1,dash?.92:lean*.016+air*.088)
  robe(c,t,dash?.12:run+.17-air*.24)
  turn(c,0,-15,1,dash?-.5:-.092+run*.033)
  hat(c)
  c.restore()
  path(c,'M-15 -5 Q3 -2 11 -5 L13 1 L7 7 L-9 4 L-16 1Z','#bd2519','#611515',1)
  path(c,'M-13 -3 Q-2 1 9 -3 M-9 1 L4 4',undefined,'#ff5b31',1.75)
  c.restore()
  const swing=p.chain===2?.39:.315
  const slice=clamp(1-p.slash/swing)
  const wristX=p.cast?41+p.cast*13:40+3*Math.sin(t*3.15)
  const wristY=-69+bob+run*bounce+(dash?5:0)-p.cast*31
  c.beginPath()
  c.moveTo(shoulderX-4,shoulderY+10)
  c.lineTo(shoulderX+9,shoulderY+2)
  c.lineTo(wristX-11,wristY-1)
  c.lineTo(wristX-8,wristY+4)
  c.quadraticCurveTo(wristX-22,wristY+37,4,-32)
  c.lineTo(-6,-42)
  paint(c,gradient(c,0,-55,32,-48,'#0d1c2b','#263741','#764733'),outline,1.52)
  line(c,bronze,1.52,4,shoulderY+8,wristX-14,wristY+2,wristX-23,wristY+23)
  line(c,'#945337',4.2,wristX-9,wristY+2,wristX,wristY)
  orb(c,wristX,wristY,3.6,3.2,'#ca7441','#502719',.91)
  if(g.lamp.mode==='held'){
    const angle=.1+run*.237+air*.14+Math.sin(t*4.53)*.094
    lamp(c,wristX-Math.sin(angle)*21,wristY+22,angle)
  }else{
    path(c,'M-7 -42 L22 -56 L27 -43 L-4 -38Z','#162c38',black)
    line(c,gold,1,21,-56,28,-58,38,-63)
  }
  if(p.slash){
    const a=-.99+1.9*Math.sin(.53*Math.PI*slice)
    if(p.chain===1){c.scale(1,-1);c.translate(0,102)}
    sickle(c,a,p.chain,Math.sin(slice*Math.PI))
  }
  if(p.hurt)halo(c,0,-43,75,91,'#ef4930',.85)
  c.restore()
  c.restore()
}
