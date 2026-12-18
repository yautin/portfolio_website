import {clamp,rng} from '../../platform/math'
import type {Journey} from '../journey'
import type {Angle} from './camera'
import {black,box,cream,gradient,layer,mod,orb,paint,path,tau,turn,line,gold,type Pen} from './pen'
import {maple} from './effects'

/** A hand-branching silhouette drawn once at startup. */
export function canopy(seed:number){
  const brush=rng(seed)
  const c=layer(1086,624)
  c.translate(220,150)
  const tones=['#660f1b','#741726','#a42d20','#b83a16','#671821','#c04021']
  function branch(x:number,y:number,angle:number,r:number,level:number){
    const k=x+r*Math.cos(angle),l=y+r*Math.sin(angle)
    c.beginPath()
    c.moveTo(x,y)
    c.quadraticCurveTo((x+k)*.5,y-2+14*brush(),k,l)
    paint(c,undefined,'#13172a',level*level+.9)
    if(level<2){
      for(let i=0;i<6;i++){
        const s=.38+.63*brush()
        turn(c,k+(brush()-.5)*76,l+(brush()-.5)*46,s,brush()*tau)
        maple(c,tones[Math.floor(tones.length*brush())])
        c.restore()
      }
    }
    if(!level)return
    const count=level>1?3:2
    for(let j=0;j<count;j++)branch(k,l,angle+(brush()-.54)*1.47,r*(.48+brush()*.4),level-1)
  }
  branch(-36,64,.09,193,4)
  branch(43,-62,.51,115,3)
  return c.canvas
}
// Opera house braid with a suspended silk knot and a fringed tassel.
function braid(c:Pen,x:number,y:number,s:number,t:number){
  line(c,'#221727',4,x,-2,x,y)
  line(c,'#c5945e',1.24,x+1,-2,x+1,y)
  turn(c,x,y,s,Math.sin(x*.002+t*1.75)*.085)
  for(let j=0;j<4;j++){
    const red=j%2?'#ba3626':'#6b1723'
    path(c,'M0 3 C-38 -22 9 -48 7 -23 C6 -12 -15 -15 -4 -24 M-4 -7 Q-7 -17 1 -16 Q8 -13 7 -7',undefined,black,7)
    path(c,'M0 3 C-38 -22 9 -48 7 -23 C6 -12 -15 -15 -4 -24 M-4 -7 Q-7 -17 1 -16 Q8 -13 7 -7',undefined,red,5)
    path(c,'M-1 3 C-38 -22 9 -48 7 -23 C6 -12 -15 -15 -4 -24',undefined,gold,1.08)
    c.rotate(Math.PI/2)
  }
  orb(c,0,0,6,6,'#19525a',gold,1.7)
  orb(c,0,36,6,7,'#c59244',black,1)
  for(let i=-5;i<=5;i++){
    const length=93-6*Math.cos(i*3.73)
    line(c,i%3===1?'#e3662a':i%2?'#721c24':'#902420',2,i,40,i*1.72+1,length)
  }
  box(c,'#e9aa5c',-7,45,14,3)
  c.restore()
}
function proscenium(c:Pen,g:Journey,v:Angle,ink:HTMLCanvasElement[]){
  const {width:w,height:h}=v
  const drift=(v.x+206)*.851
  const span=2252
  for(let i=Math.floor(drift/span)-1;i<1+(w+drift)/span;i++){
    const origin=i*span-drift
    const side=i%2===0
    const x=origin+(side?0:612)
    if(x>w+801||x<-751)continue
    if(g.area===1){
      const cord=side?117:89
      braid(c,x+57,cord,.91,v.reduce?0:v.t)
      braid(c,x+110,cord-51,.6,v.reduce?0:v.t)
    }else{
      turn(c,x+(side?22:-57),-48,.84+(i%3)*.068)
      c.scale(side?1:-1,1)
      c.drawImage(ink[Math.abs(i)%2],-220,-210)
      c.restore()
    }
  }
  const fog=gradient(c,0,h*.728,0,h,'#050f2000','#060b18aa')
  box(c,fog,0,h*.728,w,h*.272)
  // Dark carved roof tips visible below the character's path.
  const pos=(v.reduce?.59:.811)*v.x
  for(let j=Math.floor(pos/966)-1;j<2+(pos+w)/966;j++){
    const x=j*966-pos
    if(x>w+560||x<-205)continue
    turn(c,x,h+86+17*Math.sin(4.9*j),1.07)
    c.scale(j%2?-1:1,1)
    path(c,'M-613 48 Q-430 -192 -239 -83 Q-32 -19 134 -120 Q123 -72 75 -60 L-31 82Z','#06121df2','#08131e',4)
    path(c,'M-262 -88 Q-29 -15 131 -115 M-204 -67 Q-43 -4 88 -86',undefined,'#bc8b4c64',1.84)
    c.restore()
  }
}

export function season(){
  const maples=[canopy(5312),canopy(60544)]
  return {
  frame(c:Pen,g:Journey,v:Angle){proscenium(c,g,v,maples)},
  atmosphere(c:Pen,g:Journey,v:Angle){
    const {width:w,height:h,t}=v

    const a=g.area
    const dark=['#041c2d','#071122','#371433'][a]
    const sky=c.createRadialGradient(w*.554,h*.495,Math.min(w,h)*.204,w*.546,h*.512,Math.hypot(w,h)*.593)
    sky.addColorStop(0,dark+'00')
    sky.addColorStop(.67,dark+'20')
    sky.addColorStop(1,dark+'bc')
    box(c,sky,0,0,w,h)
    const r=rng(7+1321*g.launch.level)
    const wind=v.reduce?0:t
    const drop=a===0
    const count=v.low?42:124
    if(drop&&!v.reduce){
      c.beginPath()
      for(let i=0;i<count;i++){
        const s=r()*.5+.6
        const x=mod((w+75)*r()-v.x*.69-wind*163*s,w+75)-36
        const y=mod((h+85)*r()-v.y*.35+wind*645*s,h+85)-42
        c.moveTo(x,y)
        c.lineTo(x-6*s,y+24*s)
      }
      paint(c,undefined,'#dcffff42',1.04)
    }
    for(let i=0;i<(v.reduce?6:v.low?13:29);i++){
      const speed=r()*.7+.52
      const change=wind*speed
      const y=mod(r()*(h+142)-v.y*.42+change*(a===2?-62:99),h+142)-71
      const x=mod(r()*(w+160)-v.x*.8-change*86+Math.sin(i+change*1.54)*32,w+160)-80
      turn(c,x,y,speed*.5,change*1.82+i*2.61)
      if(a===1){
        orb(c,0,0,2,5,cream)
      }else{
        c.scale(Math.cos(Math.PI*.43*change),1)
        maple(c,a===2?'#f6b24c':i%2?'#c73816':'#8b2030')
      }
      c.restore()
    }
    if(g.p.hp===1&&g.p.invuln>.3){
      c.globalAlpha=clamp((g.p.invuln-.3)*1.4)
      box(c,gradient(c,0,h*.64,0,h,'#e3291c00','#9621198f'),0,h*.64,w,h*.36)
      c.globalAlpha=1
    }
    if(g.p.dead){
      c.globalAlpha=clamp(g.p.dead*1.61)
      box(c,black,0,0,w,h)
      c.globalAlpha=1
    }
  }}
}
