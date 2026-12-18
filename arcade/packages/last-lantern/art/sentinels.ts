import type {Actor} from '../actors'
import {black,box,cream,gold,gradient,halo,line,orb,path,turn,type Pen} from './pen'

const chalk='#f0e9d4'
const dusk='#201430'
const rouge='#b21d26'

function wing(c:Pen,lift:number,sign:number){
  turn(c,-13,-48,sign===1?1:.8,lift+sign*.29)
  path(c,'M-5 19 Q-53 -8 -96 -77 Q-102 -52 -85 -26 L-117 -36 L-82 0 L-39 18 L-20 22Z',dusk)
  for(let i=0;i<7;i++){
    turn(c,-28,-4,1,.16*i-.57)
    path(c,'M0 16 Q-61 8 -79 -25 Q-44 -8 4 -4 L20 13Z',i%2?'#253450':dusk,'#132339',1)
    line(c,i%2?'#4e5877':'#938080',.74,-63,-12,-21,8)
    c.restore()
  }
  const light=gradient(c,-49,-55,-23,12,'#c3cbd8','#f5e2c3','#8295af')
  path(c,'M10 19 Q-5 8 -28 3 L-68 -19 L-44 -15 L-79 -53 L-62 -46 L-68 -73 Q-45 -40 -13 -36 Q29 -31 10 19Z',sign===1?light:'#8294ad',dusk,2)
  for(let i=0;i<5;i++){
    turn(c,-24,-7,.91,i*.22-.64)
    path(c,'M20 4 Q-25 6 -36 -25 Q-19 -14 14 -13 Q28 -9 20 4Z',sign===1?light:'#7586a0',dusk,1)
    c.restore()
  }
  path(c,'M-59 -56 Q-29 -32 -3 -32 L10 -21 Q-29 -25 -59 -56Z',gold,rouge,1)
  c.restore()
}

export function heron(c:Pen,f:Actor,t:number){
  const charge=f.state==='tell'?f.progress:0
  const stun=f.state==='stunned'
  const attack=f.state==='strike'
  const phase=t*(f.move==='dive'?6:2.87)
  const flutter=Math.cos(phase)*(charge?.52:.12)
  const height=6*charge+(stun?14:0)+2*Math.sin(phase*.76)
  for(const s of [-1,1]){
    const x=s*18
    line(c,dusk,3.8,1,height-45,x-5,height-25,x,-5,x+11,-1)
    line(c,gold,1.3,3,height-36,x-2,height-25,x+1,-5,x+11,-1)
    line(c,black,1.82,x-6,-1,x,-6,x+4,-1)
  }
  turn(c,0,height,1)
  wing(c,flutter-charge*.45,-1)
  path(c,'M-50 -48 Q-24 -68 6 -61 Q28 -54 20 -33 Q6 -16 -22 -34 L-52 -25 Q-36 -40 -50 -48Z',dusk)
  wing(c,flutter+charge*.63,1)
  // The long neck curves into a spear on release.
  turn(c,4,-43,1,charge*-.42+(attack?1.16:0)+Math.sin(phase)*.062)
  path(c,'M-9 10 C-34 -15 30 -12 6 -42 Q-2 -54 -24 -41 Q-10 -70 13 -58 C37 -52 16 -22 7 -11 Q26 -16 21 -1 L10 7 Q-4 17 -9 10Z',
    gradient(c,3,-52,8,2,chalk,'#b0bdcb','#677b90',chalk),dusk,2)
  path(c,'M-12 -46 Q12 -61 16 -43 Q7 -51 -17 -41',dusk)
  path(c,'M-19 -48 Q-8 -69 14 -59 L17 -54 Q-1 -55 -19 -48Z',rouge)
  path(c,'M10 -53 L59 -44 L10 -42 L20 -46Z','#e4a343',dusk,1.4)
  line(c,cream,.93,15,-52,57,-44)
  orb(c,6,-50,5,4,dusk)
  orb(c,7,-50,2.47,2,'#ff5021')
  halo(c,7,-51,31,26,'#fe3123',charge+.24)
  path(c,'M-4 -6 Q10 3 20 -12 L21 -7 L6 3 L2 21 L-2 4 L-18 -3Z',rouge,gold,1)
  orb(c,3,5,4,4,dusk,gold,1.4)
  c.restore()
  c.restore()
}

function danceFan(c:Pen,spread:number,t:number){
  const steel=gradient(c,-7,-43,0,0,cream,'#b61f24','#601730')
  for(let n=-5;n<=5;n++){
    turn(c,0,0,1,n*spread*.241)
    path(c,'M0 0 L-5 -42 L5 -45 L7 -31Z',steel,'#642033',.65)
    line(c,gold,.85,0,0,-3,-39)
    orb(c,0,-36,1.27,1.27,cream)
    c.restore()
  }
  line(c,rouge,1.6,0,1,-4+Math.sin(t*4)*5,18)
  orb(c,0,0,3.7,3.7,gold)
}
export function dancer(c:Pen,f:Actor,t:number){
  const stiff=f.state==='tell'?f.progress:0
  const strike=f.state==='strike'
  const flow=Math.sin(t*3.29)
  line(c,dusk,6,-4,-31,-6,-10,-8,-4,7,-2)
  line(c,gold,1,-9,-3,7,0)
  const tilt=stiff*-.38+(strike?.42:0)+flow*.068
  turn(c,0,-51+flow*1.83+(f.state==='stunned'?14:0),1,tilt)
  for(let i=0;i<4;i++){
    turn(c,-8,-7,.83+.081*i,Math.sin(t*3+i)*.311+.36*i-.51)
    path(c,'M-9 4 C-47 -33 -79 40 -114 14 Q-98 46 -58 24 Q-34 10 -17 31Z',
      i%2?'#661325':rouge,dusk,1.44)
    path(c,'M-17 10 Q-38 0 -73 25 Q-97 30 -108 23',undefined,gold,1.17)
    c.restore()
  }
  turn(c,-14,-1,.93,-.67+.21*flow)
  danceFan(c,.94,t)
  c.restore()
  const skirt=gradient(c,-36,22,21,0,'#55172d','#b32a29','#471d3c',dusk)
  path(c,'M-17 -19 Q0 -11 11 -19 L19 -6 L7 8 Q10 32 26 41 L9 39 L19 49 L-19 46 L-24 37 L-39 46 L-62 35 Q-14 31 -14 4Z',skirt,dusk,2.15)
  path(c,'M-40 37 Q-7 32 -6 8 L4 8 L8 39 M-29 43 Q-8 37 -4 24',undefined,gold,1.35)
  path(c,'M-15 3 L10 4 L11 10 L-16 8Z',gold)
  orb(c,0,6,4,4,dusk,gold,1.37)
  turn(c,0,-31,1,-tilt*.64)
  path(c,'M-17 -11 Q-6 -25 12 -14 L16 3 L8 16 L1 18 L-15 10Z',chalk,dusk,2)
  path(c,'M-13 2 L-7 -9 L11 -11 L5 -1 L13 -4 L10 5 L6 8 L-3 6Z',rouge)
  path(c,'M-8 -2 L3 3 L7 0 L3 6 L-4 4 M0 13 Q7 9 10 11Z',dusk)
  orb(c,1,3,2,1.2,cream)
  path(c,'M-17 8 L-29 18 L-20 -7 L-29 -27 L-16 -17 L-12 -28 L2 -19 L14 -30 L22 -5 L9 -10 L-11 -6Z',dusk,gold,1.5)
  for(let n=-2;n<=2;n++){
    turn(c,-5,-10,1,n*.34)
    const len=n?29:35
    line(c,gold,1.4,0,2,0,-len)
    orb(c,0,-len,4,6,rouge,gold,1)
    orb(c,0,-len-2,1.6,1.6,cream)
    c.restore()
  }
  halo(c,1,2,22,17,'#eb151f',stiff)
  for(const x of [-18,16]){
    line(c,gold,1.22,x,-14,x-4,20)
    for(let i=0;i<4;i++)orb(c,x-i,4*i+2,1.84,2,cream)
    box(c,rouge,x-6,18,4,15)
  }
  c.restore()
  turn(c,12,-11,1,.23+flow*.19-.59*stiff)
  path(c,'M-5 -9 L31 -4 L37 -12 Q22 11 29 42 Q7 34 0 15Z',rouge,gold,1.21)
  line(c,chalk,3,18,-2,27,-9)
  turn(c,31,-10,.99,.55+flow*.16+tilt)
  danceFan(c,.85-stiff*.54,t)
  c.restore()
  c.restore()
  c.restore()
}
