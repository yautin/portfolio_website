import {clamp,rng} from '../../platform/math'
import type {Journey} from '../journey'
import {type Angle} from './camera'
import {black,box,gold,halo,gradient,orb,paint,path,mod,poly,turn,line,type Pen} from './pen'
import {high,end,type Platform} from '../plan'

export type Paintings={sky:HTMLImageElement;spire?:HTMLImageElement;eaves:HTMLImageElement}
const mist=['#76bbae','#1b6d77','#d37a49']
const deep=['#0e4348','#092438','#3e1630']
const width=1630

function cable(c:Pen,a:number,b:number,x:number,y:number,length:number,col:string,weight:number){
  c.beginPath();c.moveTo(a,b)
  c.quadraticCurveTo((a+x)*.5,(b+y)*.5+length,x,y)
  paint(c,undefined,col,weight)
}
function lantern(c:Pen,x:number,y:number,s:number,t:number,glow=true){
  turn(c,x,y,s,Math.sin(t*1.9+x)*.078)
  if(glow)halo(c,0,16,53,55,'#ff730b',.32)
  orb(c,0,16,13,16,'#d45223','#a53719',1)
  orb(c,0,14,9,12,'#fc8c30')
  for(let j=5;j<31;j+=5)line(c,'#59211e88',1,-10,j,10,j)
  box(c,black,-8,0,16,3);box(c,black,-7,29,14,4)
  line(c,'#863329',2,0,32,0,56)
  box(c,'#b33921',-2,41,5,15)
  c.restore()
}
function tower(c:Pen,x:number,y:number,scale:number,seed:number,area:number){
  turn(c,x,y,scale)
  const colour=deep[area]
  const random=rng(seed)
  const sides=2+Math.floor(random()*4)
  box(c,colour,-1,-36,2,46)
  for(let k=0;k<sides;k++){
    const w=32+k*7
    c.beginPath();c.moveTo(0,0)
    c.quadraticCurveTo(w*.68,29,w+23,15)
    c.lineTo(w,31);c.lineTo(-w,31)
    c.lineTo(-w-23,15);c.quadraticCurveTo(-w+1,30,0,0)
    paint(c,colour)
    box(c,colour,-w+4,30,2*w-8,45)
    for(let i=-w+10;i<w-8;i+=8){
      if(random()>.61)box(c,'#f5b665',i,38,4,10)
    }
    c.translate(0,50)
  }
  box(c,colour,-37,4,74,820)
  c.restore()
}

function ripples(c:Pen,x:number,h:number,w:number,t:number){
  const ht=h*.752
  box(c,gradient(c,0,ht,0,h,'#081b3500','#104256b6','#05132a'),0,ht,w,h-ht)
  const shimmer=rng(642)
  const start=x*.16
  for(let j=0;j<84;j++){
    const depth=shimmer()
    const left=mod(shimmer()*(w+216)-start+13*Math.cos(t*1.3+j),w+216)-108
    const y=ht+(h-ht)*depth+Math.cos(2*t+j)*2
    const r=(6+shimmer()*40)*(.38+depth)
    line(c,j%4?'#89dce83c':'#fff2aa41',1+depth,left-r,y,left+r,y)
  }
}
function flock(c:Pen,x:number,w:number,h:number,t:number){
  const at=mod(w*.65+54*t-x*.097,w+664)-330
  for(let i=0;i<7;i++){
    const distant=i%2
    const xx=at-i*46-Math.sin(i*2)*26
    const yy=h*(.276+.043*Math.sin(t*.33+i*.37))+(distant?i*9:-i*5)
    turn(c,xx,yy,distant?.7:1)
    const beat=Math.sin(t*2.6-i*1.14)
    const tip=beat*12-3
    c.beginPath()
    c.moveTo(-16,tip)
    c.quadraticCurveTo(-6,-5,0,0)
    c.quadraticCurveTo(7,-7,14,tip)
    c.quadraticCurveTo(7,-3,1,2)
    c.lineTo(6,4)
    c.quadraticCurveTo(-2,3,-16,tip)
    paint(c,distant?'#21203972':'#223144bf')
    c.restore()
  }
}

export function depth(c:Pen,g:Journey,v:Angle,pics:Paintings){
  const {x,w,h,t}={x:v.x,w:v.width,h:v.height,t:v.t}
  const a=g.area
  const limit=Math.min(h,905)
  const feet=h*(h>w?.62:.695)
  // Silhouettes and fog banks scroll more slowly with distance.
  box(c,gradient(c,0,0,0,h,'#06142472','#14273404','#12243111',mist[a]+'95',deep[a]+'fa'),0,0,w,h)
  c.save()
  c.globalAlpha=pics.spire?.125:0
  const reach=x*.112
  if(pics.spire)for(let i=-1+Math.floor(reach/398);i<2+(reach+w)/398;i++){
    const r=rng(i+513)
    const x0=i*398-reach
    const y0=feet-limit*(.05+r()*.314)
    tower(c,x0,y0,r()*.67+.35,i*51,a)
    cable(c,x0,y0+55,x0+398,y0+29,118,deep[a],1.54)
  }
  c.restore()
  box(c,gradient(c,0,feet-limit*.16,0,h,mist[a]+'00',mist[a]+'af',deep[a]),0,feet-limit*.16,w,h-feet+limit*.16)
  if(pics.spire){
    const m=x*.249+g.launch.level*459
    for(let j=Math.floor(m/width)-1;j<2+(w+m)/width;j++){
      const left=j*width-m
      const span=left+151
      const high=!!(j%2)
      const top=feet-limit*(high?.667:.485)
      const height=limit*(high?1.042:.803)
      const pivot=span+width
      if(span>w+420||pivot<-424)continue
      c.save()
      c.globalAlpha=.36
      for(let n=0;n<2;n++)cable(c,span+44,top+height*.273+n*13,pivot-63,feet-limit*(high?.246:.396)+n*13,286-27*n,deep[a],1.12)
      c.globalAlpha=high?.78:.57
      c.drawImage(pics.spire,span-height/3,top,height*2/3,height)
      c.restore()
    }
  }
  if(a===1)ripples(c,x,h,w,v.reduce?0:t)
  if(g.launch.level===3||g.launch.level===8)flock(c,x,w,h,v.reduce?0:t)
  // High strings across the upper picture frame. Keep the central sky free.
  const m=x*.57
  for(let j=Math.floor(m/1360)-1;j<1+(w+m)/1360;j++){
    const at=j*1360-m-161
    const last=at+862
    if(last<0||at>w)continue
    const r=rng(j*41+214)
    const bottom=limit*(.207+r()*.127)
    c.save()
    c.globalAlpha=.84
    cable(c,at,-109,last,-132,bottom+41,black,2.47)
    cable(c,at,-105,last,-133,bottom+17,black,1.2)
    for(let i=1;i<9;i++){
      const u=i/9
      const xx=at+u*862
      const yy=-109-23*u+2*u*(1-u)*(bottom+41)
      const l=23+r()*56
      line(c,black,1,xx,yy,xx,yy+l)
      if(i%3===1||g.area===1)lantern(c,xx,yy+l,.67+r()*.46,v.reduce?0:t)
      else{
        turn(c,xx,yy+l,.7,Math.sin(.895*t+i)*.13)
        path(c,'M-5 0 H6 V26 L0 23 L-5 29Z',i%2?'#8f3520':'#C29147')
        line(c,gold,.75,-2,6,2,6,0,13)
        c.restore()
      }
    }
    c.restore()
  }
  box(c,gradient(c,0,feet-94,0,h,deep[a]+'00',deep[a]+'42',deep[a]+'db'),0,feet-94,w,h-feet+94)
}

function facade(c:Pen,t:Platform,img:HTMLImageElement,v:Angle){
  const w=end(t)
  // Fixed tile gauge. Draw a left cap, repeat the central bay between
  // columns, then mirror the cut on the right cap. The ridge is row 253.
  const count=Math.max(0,Math.round((w/.51-1536)/535))
  const s=clamp(w/(1536+count*535),.43,.62)
  const cap=500*s
  const unit=(w-cap*2)/Math.max(1,count+1)
  const bottom=771*s
  const depth=v.y+v.height-t.y
  if(depth>bottom)box(c,'#081424',s*49,bottom-30,w-s*98,depth-bottom+60)
  const piece=(from:number,width:number,x:number,dest:number)=>{
    c.drawImage(img,from,209,width,815,x,-44*s,dest+.65,s*815)
  }
  if(count===0)piece(0,1536,0,w)
  else{
    piece(0,500,0,cap)
    for(let i=0;i<count+1;i++)piece(500,536,cap+i*unit,unit)
    piece(1036,500,w-cap,cap)
  }
  box(c,gradient(c,0,48,0,bottom-8,'#08122100','#08142444','#081424'),s*49,48,w-s*98,bottom-47)
  for(let i=0;i<w-103;i+=163){
    line(c,'#ffe090',1.64,i+29,0,i+76,0)
    line(c,'#ffc56c95',1,i+49,4,i+99,4)
  }
}

function suspended(c:Pen,t:Platform,v:Angle,time:number){
  const w=end(t)
  const gilded=t.kind==='bridge'
  const colour=t.kind==='break'?'#e56b40':gold
  if(gilded){
    c.globalAlpha=t.light?.97:.24
    if(t.light)halo(c,w/2,4,w*.72,49,'#ffe284',.48)
    for(let x=5;x<w;x+=41){
      turn(c,x,t.light?1:Math.sin(time*3+x)*6+22)
      path(c,'M0 0 L25 -1 L38 3 L26 10 L4 10 L-1 4Z',colour,'#ffedb1',1)
      c.restore()
    }
    if(t.light)line(c,'#fffcd2',3,0,1,w,1)
    return
  }
  if(t.drop>0){
    c.globalAlpha*=clamp(2-t.drop*1.44)
    c.translate(v.reduce?0:Math.sin(time*56)*3*clamp((t.drop-.48)*2),(Math.max(0,t.drop-.88)**2)*530)
  }
  box(c,black,4,3,w-8,19)
  box(c,'#89422c',7,4,w-13,4)
  box(c,'#563327',2,9,w-4,4)
  for(let i=10;i<w-14;i+=19)line(c,'#938364',1,i,8,i+7,14,i+8,19)
  for(const pos of [13,w-13]){
    turn(c,pos,0)
    box(c,'#252427',-6,0,12,31)
    box(c,colour,-7,12,14,3)
    poly(c,'#922a1c',-4,29,4,29,5,58,1,53,-4,62)
    if(t.kind==='lift'||t.kind==='cloth'){
      line(c,'#36292b',2.8,0,19,0,-v.height)
      line(c,'#f2aa67',.68,1,18,1,-v.height)
      for(let j=0;j<3;j++)line(c,colour,1.6,-5,1-5*j,6,-2-5*j)
    }
    c.restore()
  }
  cable(c,18,21,w-18,21,33,black,3.4)
  cable(c,18,21,w-18,21,40,colour,1)
  const spring=t.kind==='spring'
  if(spring){
    for(let j=0;j<9;j++){
      const yy=mod(time*151+27*j,172)
      const xx=w*(j+1)*.1
      line(c,'#fff8dfaa',2,xx,-yy,xx,-yy-37)
    }
    for(let i=-1;i<=1;i++)line(c,'#fff6b5',3,w/2-12+i*34,-8,w/2+i*34,-18,w/2+12+i*34,-8)
  }else if(t.kind==='break'){
    for(let i=0;i<w;i+=43)poly(c,'#a64120',i,0,i+16,0,i+23,12,i+12,7,i+7,23)
  }
  box(c,colour,0,0,w,3)
  box(c,'#ffefbe',8,0,w-16,1.2)
}

export function floors(c:Pen,g:Journey,v:Angle,pics:Paintings){
  for(const t of g.stage.tiles){
    if(t.x>v.x+v.width+30||t.end<v.x-30)continue
    turn(c,t.x,high(t,v.t))
    if(t.kind==='tile')facade(c,t,pics.eaves,v)
    else suspended(c,t,v,v.t)
    c.restore()
  }
  for(const thorn of g.stage.thorns){
    if(thorn.x>v.x+v.width||thorn.x+thorn.width<v.x)continue
    turn(c,thorn.x,thorn.y)
    box(c,black,0,-10,thorn.width,12)
    for(let i=3;i<thorn.width;i+=14){
      const h=24+11*Math.abs(Math.sin(i))
      poly(c,'#501332',i-8,-2,i,-h,i+9,0)
      line(c,'#ff4837',2,i-6,-14,i,-h,i+5,-16)
    }
    c.restore()
  }
}
