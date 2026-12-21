import {clamp,rng} from '../../platform/math'
import type {Journey} from '../journey'
import type {Burst} from '../plan'
import {inShot,type Angle} from './camera'
import {cream,gold,gradient,halo,line,mod,orb,paint,path,poly,tau,turn,type Pen} from './pen'

export function maple(c:Pen,colour:string){
  path(c,'M-1 4 L-10 4 L-8 1 L-14 -4 L-7 -3 L-9 -11 L-2 -6 L0 -17 L4 -5 L11 -10 L9 -3 L15 -5 L9 2 L10 5 L3 4 L1 14Z',colour)
  line(c,'#ff973555',.88,-1,6,0,-10)
}
function event(c:Pen,b:Burst,v:Angle){
  const {type,size:s,dir}=b
  const age=v.t-b.t
  const pop=type==='parry'||type==='rise'||type==='fire'||type==='hurt'
  const cut=type==='cut'||type==='dash'
  const red=type==='hurt'
  const ash=type==='mist'
  const leaf=type==='leaf'
  const colours=red?['#d32028','#732438','#ff8768']:leaf?['#74182d','#bf4027','#59243c','#ed6a32']:[gold,cream,'#fff5b2','#fdb648']
  const span=pop?.724:leaf?.991:ash?.37:cut?.373:.449
  if(age>=span||!inShot(v,b.x,s*257))return
  const r=rng(Math.round(b.t*152309)+Math.round(b.x*316))
  const u=age/span
  const ease=1-(1-u)**2
  const count=v.reduce?4:v.low?9:pop||leaf?26:ash?8:14
  turn(c,b.x,b.y,s)
  if(ash){
    c.globalAlpha=1-u
    for(let j=0;j<count;j++){
      const x=(r()-.5)*ease*75-dir*ease*9
      const y=-(r()*27)*ease+u*u*19
      orb(c,x,y,1.1+r()*5,1.46+r()*2,'#f5dfb894')
    }
  }else if(type==='dash'){
    c.scale(dir,1)
    c.globalAlpha=(1-u)**2
    for(let j=0;j<count;j++){
      const y=-31+r()*61
      const x=(ease*156-38)*(.78+.22*r())
      const ink=gradient(c,x-116,0,x,0,'#ffdc6800','#ffad486e',j%2?gold:'#ffffc7')
      poly(c,ink,x-116,y,x,y-3*r(),x+23,y,x-28,y+r()*6)
    }
  }else{
    if(pop||cut){
      halo(c,0,0,91,68,red?'#ed2808':'#ff981c',.78*(1-u)**3)
      c.globalAlpha=clamp(1-1.71*u)
      if(cut){
        turn(c,0,0,1,-.55*dir)
        path(c,'M-65 3 L-20 -5 L4 -4 L92 -12 L17 1 L5 4 L-10 4Z','#ffe3a7')
        c.restore()
      }else{
        const rad=15+63*ease
        c.beginPath()
        c.ellipse(0,0,rad,rad*.95,-.7,.1,4.73)
        paint(c,undefined,cream,clamp(1-u*2)*3)
      }
    }
    for(let j=0;j<count;j++){
      const a=tau*r(),d=(r()*.83+.17)*(pop?123:leaf?115:cut?81:41)
      const dx=Math.sin(a),dy=Math.cos(a)
      const x=dx*ease*d,y=dy*ease*d+u*u*(leaf?96:41)-(leaf?u*106:0)
      c.globalAlpha=clamp(1-u**1.3)
      const col=colours[j%colours.length]
      if(leaf){
        turn(c,x,y,.24+.27*r(),u*6+j)
        maple(c,col)
        c.restore()
      }else{
        const len=(1-u)*(pop?24:9)*r()
        line(c,col,.92+r()*2,x,y,x+dx*len,y+dy*len)
      }
    }
  }
  c.restore()
}

export function action(c:Pen,g:Journey,v:Angle){
  const {p}=g
  if(p.dash){
    for(let i=0;i<6;i++){
      const x=p.x-p.facing*i*18
      const y=p.y-8-i*9
      line(c,i%3?'#ff693e88':'#ffe7a3ce',2.61,x-p.facing*88,y,x,y)
    }
  }
  if(p.renew)halo(c,p.x,p.y-16,52,22,'#ffd93e',p.renew*1.54)
  for(const b of g.bursts)event(c,b,v)
  if(g.ending){
    const u=g.ending
    const at=g.stage.goal
    const r=clamp(u*2.3)
    turn(c,at.x,at.y)
    halo(c,0,-175,368*r,502*r,'#ffb738',r*.98)
    for(let j=0;j<(v.reduce?3:19);j++){
      const x=Math.sin(j*182.76)*281
      const y=-mod(u*(442+50*Math.cos(j))+j*33,615)
      const colour=gradient(c,x,y,x,y+102,cream,'#ff641100')
      line(c,colour,2.21,x,y,x,y+103)
    }
    c.restore()
  }
}
