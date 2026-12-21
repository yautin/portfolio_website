import {at,clamp,gateDistance,lerp,width,height,type Vec} from '../geometry'
import {catalogue,type Counter} from '../content'
import {home,type World,type Effect} from '../world'
import type {Desk} from '../desk'
import {circle,dot,line,ring,type Ink} from './tissue'
import {segment} from './coverage'

const ink='#12384d',ivory='#fffbea'
const white='#fffffd'
function stroke(c:Ink,path:Path2D,fill:string,border:string,weight=2){
  c.fillStyle=fill;c.fill(path)
  c.strokeStyle=border;c.lineWidth=weight;c.stroke(path)
}
export function plate(c:Ink,p:Vec,text:string,size:number,bg=ink,fg=ivory){
  c.save()
  c.font='850 '+size+'px "Mona Sans", system-ui, sans-serif'
  const h=size*1.85,w=c.measureText(text).width+size*1.45
  const x=clamp(p.x,w*.5+3,width-w*.5-3),y=clamp(p.y,h*.5+3,height-h*.5-3)
  c.beginPath();c.roundRect(x-w*.5,y-h*.5,w,h,h*.46)
  c.fillStyle=bg;c.fill()
  c.strokeStyle='#ffffffb3';c.lineWidth=1.8;c.stroke()
  c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle'
  c.fillText(text,x,y+size*.07)
  c.restore()
}
function shadow(c:Ink,p:Vec,r:number){
  c.beginPath()
  c.ellipse(p.x+2,p.y+7,r*1.09,r*.69,0,0,circle)
  c.fillStyle='#14434e45';c.fill()
  c.beginPath()
  c.ellipse(p.x,p.y+4,r*.7,r*.48,0,0,circle)
  c.fillStyle='#15475722';c.fill()
}
const shield=new Path2D('M0 -12 L12 -8 L11 2 Q10 9 0 14 Q-10 9 -11 2 L-12 -8 Z')
const hook=new Path2D('M-6 -6 L1 -14 L8 -6 L4 -6 L4 4 Q3 16 -7 10 L-12 3 L-5 5 Q-1 6 -2 -1 L-2 -6 Z')
function zones(c:Ink,w:World,reduce:boolean){
  for(const zone of w.combat?.zones??[]){
    const {kind,x,y,radius:r}=zone
    c.save()
    if(kind==='trail')segment(c,zone.lane,zone.d,zone.end,'#4bc7ac77',19)
    else if(kind==='trawl'&&zone.from)line(c,[zone.from,zone],'#147f8e',5)
    else if(kind==='wire'||kind==='thread'){
      c.beginPath();c.arc(x,y,r,0,circle);c.clip()
      dot(c,x,y,r,'#eefce488','#1d7479',5)
      for(let i=-4;i<=4;i++){
        line(c,[{x:x-r,y:y-r+i*14},{x:x+r,y:y+r+i*14}],'#277c8288',2)
        line(c,[{x:x+r,y:y-r+i*14},{x:x-r,y:y+r+i*14}],'#277c8288',2)
      }
    }else if(kind==='foam'){
      dot(c,x,y,r,'#b4ffff91','#fffde5',3)
      for(let i=0;i<6;i++)dot(c,x+Math.cos(i)*r*.73,y+Math.sin(i)*r*.73,7,'#70e4e5ba','#fffdeb',1.5)
    }else if(kind==='mine'){
      dot(c,x,y,zone.small?8:13,'#ef6260',ink)
      dot(c,x-3,y-4,4,ivory)
    }else if(kind==='wall'){
      dot(c,x,y,r,'#35baad31','#197075',2.3)
      // Each segment is a plate in Gulp's barricade. Leave the middle
      // transparent so the stopped enemy and its defence are still legible.
      for(let i=0;i<6;i++){
        const angle=i*circle/6
        c.beginPath();c.arc(x,y,r-3,angle+.08,angle+circle/6-.08)
        c.lineWidth=9;c.strokeStyle=ink;c.stroke()
        c.lineWidth=5;c.strokeStyle=i%2?'#5adec7':'#ffdb7a';c.stroke()
      }
      c.translate(x,y-r+2)
      stroke(c,shield,'#238e98',ink,2.2)
      line(c,[{x:-7,y:-4},{x:0,y:2},{x:7,y:-4}],ivory,3)
    }else if(kind==='choir'){
      dot(c,x,y,r,'#ffee9050','#f1a133',2)
      const start=at(zone.lane,Math.max(0,zone.d-64))
      line(c,[start,zone],'#ffb84d',10)
      line(c,[start,zone],ivory,4)
      c.translate(x,y);c.rotate(Math.PI/4)
      c.fillStyle=ivory;c.fillRect(-8,-8,16,16)
    }else if(kind==='skyhook'){
      c.setLineDash([8,6]);ring(c,zone,r,'#163c7c',3);c.setLineDash([])
      c.translate(x,y-r+2)
      stroke(c,hook,'#76e9ff',ink,2.8)
    }else{
      const wheel=kind==='wheel',wake=kind==='wake'
      const tint=wheel?'#01757f':wake?'#b45522':'#66429c'
      const light=wheel?'#81fff7':wake?'#fff4a7':'#ebd5f6'
      const phase=reduce?0:w.anim*(wheel?3.6:wake?1.6:-.8)
      const count=wheel?3:wake?2:6
      for(let i=0;i<count;i++){
        const a=i*circle/count+phase
        c.beginPath();c.arc(x,y,r-2,a+.15,a+circle/count-.15)
        c.strokeStyle=tint;c.lineWidth=6;c.stroke()
        c.strokeStyle=light;c.lineWidth=2.6;c.stroke()
        if(wheel)dot(c,x+Math.cos(a+.15)*(r-2),y+Math.sin(a+.15)*(r-2),5,light,tint)
      }
    }
    c.restore()
  }
}
function gate(c:Ink,p:Vec,down:boolean,charges:number,total:number,kind:Counter){
  c.save();c.translate(p.x,p.y)
  c.rotate(down?-.12:.21)
  const color=charges?'#254874':'#887e7f'
  const haze=c.createLinearGradient(-43,0,43,0)
  haze.addColorStop(0,'#246a9960');haze.addColorStop(.5,'#cdfdff91');haze.addColorStop(1,'#246a9959')
  c.fillStyle=haze;c.fillRect(-43,-11,86,22)
  c.setLineDash([7,5])
  line(c,[{x:-42,y:0},{x:42,y:0}],color,3)
  c.setLineDash([])
  for(const sign of [-1,1]){
    dot(c,sign*44,0,10,color,ivory,3)
    dot(c,sign*44,0,4,'#8cfff4')
  }
  c.restore()
  const label={x:p.x-97,y:p.y-10}
  plate(c,label,kind,14,color)
  for(let i=0;i<total;i++){
    const x=label.x+(i-(total-1)*.5)*14,y=label.y+23
    dot(c,x,y,5.5,i<charges?'#93ffed':'#67747b',ink,2)
    if(i>=charges)line(c,[{x:x-3,y:y+3},{x:x+3,y:y-3}],ivory,1.6)
  }
}
export function floorEffects(c:Ink,w:World,reduce:boolean){
  for(const patch of w.film){
    dot(c,patch.x,patch.y,patch.radius,'#87439977')
    dot(c,patch.x-9,patch.y+4,5,'#e7b2fc91')
  }
  zones(c,w,reduce)
  for(const [i,g] of w.recall.entries())gate(c,at(g.lane,gateDistance),g.lane==='lower',g.charges,i?2:3+Number(w.units.some(u=>u.stats.charges)),g.counter)
  for(const u of w.units){
    const origin=home(u)
    if(u.beacon){
      dot(c,u.beacon.x,u.beacon.y,13,ink,'#fff8cb',2)
      dot(c,u.beacon.x,u.beacon.y,7,'#79fdda')
      ring(c,u.beacon,18,'#32968f',2)
    }
    if(u.perch){
      const free=u.atPerch?u:u.perch
      c.setLineDash([6,7]);line(c,[u,u.perch],'#83589999',3)
      ring(c,free,catalogue[u.hero].footprint,'#694993',4);c.setLineDash([])
    }
    for(const id of u.links){
      const ally=w.units.find(v=>v.id===id)
      if(!ally)continue
      const target=home(ally)
      if(u.hero==='Helio'&&Math.hypot(target.x-origin.x,target.y-origin.y)>u.stats.reach)continue
      const a=u.hero==='Helio'
      line(c,[origin,target],a?'#b57520':'#176f73',7)
      line(c,[origin,target],a?'#fff2a9':'#c1ffdf',4)
    }
  }
}
export function shadows(c:Ink,desk:Desk){
  const w=desk.w
  for(const u of w.units)shadow(c,home(u),catalogue[u.hero].footprint)
  for(const e of w.enemies)if(e.hp>0)shadow(c,e,e.kind==='Prince'?40:e.large?22:17)
  const ghost=desk.ghost
  if(ghost&&desk.intent?.kind!=='aim'&&desk.intent?.kind!=='patrol')shadow(c,ghost,catalogue[ghost.hero].footprint)
}

const half=new Path2D('M0 -24 Q-22 -21 -22 8 L-24 15 L0 15 Z')
const mask=new Path2D('M-16 -15 L17 -17 Q20 9 0 19 Q-17 15 -16 -15 Z')
function counter(c:Ink,e:Effect,t:number,reduce:boolean){
  const {x,y}=e.to
  const k=reduce?.44:t
  c.save()
  c.globalAlpha=clamp((1-t)*3,0,1)
  // Leave a hole in the centre so the exposed body reads through the prop.
  if(e.type==='Peel'){
    for(const sign of [-1,1]){
      c.save();c.translate(x+(10+40*k)*sign,y-22-Math.sin(k*Math.PI)*26)
      c.scale(-sign,1);c.rotate(-k*1.42)
      stroke(c,half,'#dbf9ffc9','#414179',2.7)
      line(c,[{x:-21,y:11},{x:0,y:11}],'#7959bf',6)
      c.restore()
    }
  }else if(e.type==='Reveal'){
    c.save();c.translate(x+32*k,y-25-k*44);c.rotate(.5*k)
    stroke(c,mask,ivory,'#573254',2.5)
    dot(c,-6,-4,2.4,ink);dot(c,6,-4,2.4,ink)
    line(c,[{x:-7,y:3},{x:0,y:8},{x:7,y:3}],ink,3)
    c.restore()
  }else{
    const xx=x-23*k,yy=y-16-52*k
    dot(c,xx,yy,19,'#ffbf96','#ad4457',2)
    for(const sign of [-1,1]){
      dot(c,xx+sign*19,yy-6,6,'#ffccac','#ad4457',1.5)
      dot(c,xx+sign*6,yy-3,2.3,ink)
    }
    line(c,[{x:xx-4,y:yy+4},{x:xx,y:yy+6},{x:xx+4,y:yy+4}],ink,2)
  }
  c.restore()
}
function shot(c:Ink,f:Effect,t:number,reduce:boolean,w:World){
  const {from,type}=f
  const actor=w.combat?.shots.find(s=>s.from.x===from.x&&s.from.y===from.y&&s.to.x===f.to.x&&s.to.y===f.to.y)
  const to=(actor&&w.enemies.find(e=>e.id===actor.target))||f.to
  const a=lerp(from,to,t)
  const tail=lerp(from,to,Math.max(0,t-.24))
  const edge=type==='dagger'?'#452778':type==='spark'?'#c16314':'#0b5f73'
  const fill=type==='spark'?'#fff883':type==='tag'?ivory:'#75ffed'
  if(type==='granule'){
    if(!reduce)a.y-=Math.sin(t*Math.PI)*49
    dot(c,a.x,a.y,11,'#22d2c5','#0a656f',2.4)
    dot(c,a.x-2,a.y-4,3.5,white)
  }else if(type==='tag'){
    c.save();c.translate(a.x,a.y)
    c.rotate(Math.atan2(to.y-from.y,to.x-from.x)+Math.PI*.5)
    for(const [color,s] of [[edge,7],[fill,4]] as const){
      line(c,[{x:-8,y:-9},{x:0,y:0},{x:8,y:-9}],color,s)
      line(c,[{x:0,y:0},{x:0,y:11}],color,s)
    }
    c.restore()
  }else{
    const points=[reduce?from:tail,a]
    if(type==='spark'){
      const mid=lerp(from,to,.5)
      points.splice(0,2,from,{x:mid.x+9,y:mid.y-12},to)
    }
    line(c,points,edge,7);line(c,points,fill,3.6)
    dot(c,a.x,a.y,4,white)
  }
}
function impact(c:Ink,e:Effect,t:number,reduce:boolean,low:boolean){
  const {x,y}=e.to
  const burst=e.type==='burst'
  const positive=['place','evolve','boost','rally','shield','pearl'].includes(e.type)
  const hue=positive?'#55ebc4':e.type==='leak'?'#e8475d':burst?'#ed6940':'#fab656'
  const radius=positive?48:Math.max(e.radius,14)
  const r=radius*(reduce?.84:1-(1-t)**2)
  c.save()
  c.globalAlpha=(1-t)*.95
  if(burst||positive||e.type==='pop'||e.type==='leak'){
    ring(c,e.to,r,hue,6)
    ring(c,e.to,r+1,white,2)
  }
  if(!reduce){
    const count=low?4:positive?9:6
    for(let i=0;i<count;i++){
      const a=circle*i/count+e.id*.61,dx=Math.cos(a)*r,dy=Math.sin(a)*r
      const tail=.6+.38*t
      line(c,[{x:x+dx*tail,y:y+dy*tail},{x:x+dx,y:y+dy}],hue,5)
      dot(c,x+dx,y+dy,2.3,white)
    }
  }
  c.restore()
}

function effect(c:Ink,w:World,e:Effect,reduce:boolean,low:boolean){
  const t=clamp((w.anim-e.start)/e.duration,0,1)
  const {to,from}=e
  switch(e.type){
    case 'Peel':case 'Reveal':case 'Extract':
      counter(c,e,t,reduce);break
    case 'bolt':case 'dagger':case 'blade':case 'spark':case 'tag':case 'granule':
      shot(c,e,t,reduce,w);break
    case 'scan':case 'transform':case 'target':
      c.save()
      c.globalAlpha=.86*(1-t)
      ring(c,from,(reduce?.98:t)*Math.max(e.radius,1),'#faffc5',5)
      if(e.type==='scan')line(c,[from,to],'#2fdcc9',3)
      c.restore();break
    case 'bite':case 'slash':case 'punch':case 'beam':case 'brace':case 'push':case 'return':{
      c.save()
      c.globalAlpha=1-t
      const end=e.type==='bite'?from:to
      line(c,[from,to],e.type==='bite'?'#bf3867':'#077188',8)
      line(c,[from,to],ivory,3.4)
      c.beginPath()
      const angle=Math.atan2(end.y-from.y,end.x-from.x)
      c.arc(end.x,end.y,23,angle-1,angle+1.1)
      c.strokeStyle=e.type==='bite'?'#ff97b0':'#82fffa';c.lineWidth=7;c.stroke()
      c.restore();break
    }
    case 'payout':plate(c,{x:to.x,y:to.y-45-(reduce?0:t*33)},'+'+e.radius+' ATP',18,ink,'#ffdf78');break
    case 'hit':case 'pop':case 'leak':case 'evolve':case 'boost':case 'rally':case 'shield':
    case 'place':case 'pearl':case 'burst':case 'sparkle':case 'cast':case 'snare':
      impact(c,e,t,reduce,low)
  }
}

export function accents(c:Ink,desk:Desk,reduce:boolean,low:boolean,scale:number){
  const {w}=desk
  for(const f of w.effects)effect(c,w,f,reduce,low)
  for(const e of w.enemies){
    if(e.hp<=0)continue
    const size=e.kind==='Prince'?43:e.large?26:20
    const bar=e.y-size-(e.kind==='Prince'?24:12)
    if(e.hp<e.maxHp||e.kind==='Prince'){
      const y=bar,dx=size*.81
      line(c,[{x:e.x-dx,y},{x:e.x+dx,y}],ink,6)
      line(c,[{x:e.x-dx,y},{x:e.x-dx+2*dx*e.hp/e.maxHp,y}],'#ff6683',3)
    }
    if(e.tagUntil>w.time)ring(c,e,size+3,'#2c9baf',3)
    if(e.markUntil>w.time){
      const y=bar-10
      line(c,[{x:e.x-5,y:y-5},{x:e.x,y},{x:e.x+5,y:y-5}],ink,6)
      line(c,[{x:e.x-5,y:y-5},{x:e.x,y},{x:e.x+5,y:y-5}],'#ffee70',3)
    }
    if(e.stunUntil>w.time||e.slowUntil>w.time){
      const y=e.y+size*.66
      line(c,[{x:e.x-11,y},{x:e.x+11,y}],'#076a90',4)
      if(e.stunUntil>w.time)line(c,[{x:e.x-8,y:y+6},{x:e.x+8,y:y+6}],'#076a90',3)
    }
  }
  const captain=desk.captain
  if(captain){
    const p=home(captain)
    c.save();c.translate(p.x-23,p.y-35)
    stroke(c,new Path2D('M-11 -6 L-5 -1 L0 -10 L5 -1 L11 -6 L8 6 L-8 6 Z'),w.locked?'#b7b2b0':'#ffce51',ink,2.4)
    c.restore()
  }
  if(desk.intent){
    const p=desk.cursor,font=Math.max(16,12/scale)
    const error=desk.error,warn=desk.message.startsWith('No ')
    if(error||warn){
      const dy=Math.max(65,27/scale)
      const y=p.y>dy+font+15?p.y-dy:p.y+dy
      plate(c,{x:p.x,y},(error?'×  ':'!  ')+desk.message,font,error?'#962141':'#784816')
    }else if(!desk.aiming){
      // A small tick keeps both reachable strips in the opening bend visible.
      const size=Math.max(12,7.5/scale)
      const x=p.x+(p.x<width-64?1:-1)*(30+size*.8)
      const y=p.y+(p.y<height-56?1:-1)*19
      dot(c,x,y,size,'#105768',ivory,2)
      line(c,[{x:x-size*.53,y},{x:x-size*.18,y:y+size*.36},{x:x+size*.5,y:y-size*.35}],ivory,size*.22)
    }
    if(desk.touch&&desk.anchor&&desk.anchor.y-p.y>30){
      const r=Math.max(6,4.5/scale)
      const tether=[{x:p.x,y:p.y+22},desk.anchor]
      line(c,tether,ivory,r*.77)
      line(c,tether,ink,r*.34)
      dot(c,desk.anchor.x,desk.anchor.y,r,ivory,ink,2)
    }
  }else if(desk.keyboard&&!desk.menu){
    const p=desk.cursor
    ring(c,p,14,ink,6);ring(c,p,14,white,3)
    dot(c,p.x,p.y,3,ivory,ink)
  }
}
