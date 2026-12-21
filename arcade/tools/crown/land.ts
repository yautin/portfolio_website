import {Clay,Diorama,pi,turn,cream,shade,rise,tint,type V} from './clay'
import {coast} from './coast'
import {rng,mix,smooth,clamp} from '../../packages/platform/math'
import {lane,turf,flowerPad,type Kingdom} from '../../packages/long-dog-grand-prix/crown/course'

const {sin,cos,min,max,abs}=Math
function island(w:Diorama,x:number,z:number){
 const c=w.course
 let p=c.points[0],distance=Infinity
 for(let i=0;i<c.points.length;i+=6){
  const q=c.points[i]
  const v=(q.x-x)**2+(q.z-z)**2
  if(v<distance){p=q;distance=v}
 }
 const d=Math.sqrt(distance),side=lane(p,x,z)
 const coast=smooth(73,111,z)*smooth(122,111,x)*smooth(-147,-103,x)
 const oscillate=sin(x*.083+z*.057)*3.4+cos(x*.063-z*.106)*4.152+cos(x*.21+z*.103)*1.79
 const plateau=smooth(-97,-190,z)*smooth(104,48,abs(x))
 const upland=smooth(190,295,x)*smooth(138,38,z)
 const hill=smooth(-178,-253,z)*smooth(39,143,x)*smooth(315,244,x)
 let y=6.8+upland*27+11*plateau+23*hill+(oscillate+3)*mix(.41,1,smooth(46,91,d))
 const terrace=plateau>.65&&abs(x)<54&&z>-245&&z<-170
 if(terrace)y=18.41
 if(z>31&&x>4)y-=smooth(31,76,z)*8
 y+=upland*(smooth(40,104,d)*10+oscillate)
 // Ground under the harbour is a chain of small rocky outcrops. Leave the
 // entrance channel and the length of the flying valley completely open.
 const channel=smooth(95,123,x)*smooth(222,192,x)*smooth(10,62,z)
 const seam=sin(z*.107)*7+sin(x*.1)*6.3
 const ocean=max(smooth(76,124,-x+seam),smooth(416,443,x+seam),smooth(317,362,-z+seam),smooth(159,205,z+seam),coast,channel)
 y=mix(y,-22,clamp(ocean))
 if(z>110&&x<79)y-=7.6
 const half=p.width
 // Open the courtyard to a tidal pool inside the gallery. All three
 // storeys of the harbour viaduct are free-standing over seawater.
 const court=smooth(243,287,x)*smooth(-96,-52,z)*smooth(133,93,z)*smooth(395,355,x)
 if(c.site(p.s)!=='harbour'&&c.site(p.s)!=='falls'){
  const skirt=p.y-1.14
  const grade=side*d<0?-.275:.243
  const shoulder=skirt+clamp(p.bank*side,-.92,.92)+smooth(half+5,42,d)*(oscillate*.53+grade*(d-half))
  y=mix(shoulder,y,smooth(half+7,half+45,d))
 }
 if(z<0&&z>-114&&abs(x)<30)y=mix(y,p.y-.62,smooth(42,18,abs(x)))
 if(x<-24)y=mix(y,min(y,-8),smooth(61,99,z))
 if(p.s>651&&p.s<893&&side>0)y=min(y,p.y-6.24)
 y=mix(y,min(y,-11),court)
 const bankLimit=p.y+Math.tan(p.bank)*side-2.4+max(0,d-half-c.grass(p.s,Math.sign(side))-4)*1.34
 return {y:min(y,p.y-1.74+max(0,d-half-2)*1.7,bankLimit),d,p}
}
function colour(x:number,y:number,z:number){
 const v=.39+.13*sin(x*.17-z*.091)+.16*cos(z*.41+x*.064)+.17*sin(x*.085+z*.155)
 return y<1?0x98846d:tint(0x99c961,0xfff5ae,v)
}
// One continuous profile for the verge, trees and flower fields. Its far lip
// rolls below the island mesh so the rider never sees a raised cutout edge.
export function shoulder(c:Kingdom,s:number,side:number){
 const p=c.at(s),g=c.grass(s,side)
 const sharp=Math.max(...[-9,-5,0,5,9].map(i=>side*c.at(s+i).curve))
 // End the rolling verge before the normals of a tight bend can cross.
 return clamp(.902/Math.max(.01,sharp)-p.width,g+3.4,24)
}
export function knoll(c:Kingdom,s:number,side:number,d:number){
 const g=c.grass(s,side)
 if(g>0&&d<=g)return turf(d)
 const rise=smooth(274,295,s)*smooth(619,594,s)
 const smoothEdge=smooth(0,2,g)
 const w=shoulder(c,s,side)
 const pasture=4.18+1.02*sin(.056*s+1.33*side)+.94*cos(.118*s-2.505*side)
 const summit=mix(g,w,.65+.067*sin(.087*s+side*3.48))
 const base=turf(g)+.156*(1-smoothEdge)
 const edge=base+rise*pasture*clamp((w-g)/12)*smooth(g,summit,d)
 return mix(edge,-4.072,smooth(mix(summit,w,.39),w,d))
}
export function grass(x:number,z:number,d:number){
 return tint(tint(0xe6dca3,0xffffff,clamp(d*.27)),colour(x,5,z),smooth(6.4,23,d))
}
export function hardwood(b:Clay,seed:number,h=1){
 const r=rng(seed+1212)
 const x=(r()-.5)*.68
 const dark=0x1c794f,light=seed===1?0xffcc23:seed===2?0x79ce24:seed===3?0x3cb96e:0x98da31
 b.strut([0,-1,0],[x,h*2.4,0],.42,rise(0x934227),9,.64)
 for(let i=0;i<4;i++){
  const a=i*pi/2
  b.strut([x*.81,1.56,0],[x+cos(a),h*3.4,sin(a)],.246,0x8d462c,6,.54)
  b.strut([0,.5,0],[cos(a)*.65,.02,sin(a)*.65],.22,0x74331c,6,.9)
 }
 for(let i=0;i<=6;i++){
  const a=i*turn/6
  const radius=i<6?1.22:0
  const y=i<6?3.48+r()*.85:5.46
  b.bulb(x+cos(a)*radius,y*h,sin(a)*radius,i<6?1.36:1.77,h*(i<6?1.64:1.65),1.54,
   (_u,v)=>tint(dark,i%2?light:shade(light,.89),clamp(v*1.31-.039+(i===6?.05:0))),9,6,[.2,a,.245],14)
 }
}
export function pine(b:Clay,seed=2){
 b.drum(0,.66,0,.3,3.72,0x80472c,8,.69)
 for(let j=0;j<4;j++){
  const r=1.979-.336*j
  b.drum(0,2.96+j*1.251,0,r,2.65,tint(0x046c55,0x71c42b,j/3),9,.04)
  b.drum(0,1.62+j*1.251,0,r*.896,.26,seed===2?0x11664f:0x27732e,9,1.107)
 }
}
export function bush(b:Clay,n:number,c=0x69bf2d){
 for(let j=0;j<n;j++)b.bulb((j-(n-1)*.5)*1.28,j%2?.733:.548,0,1.08,j%2?1.292:1.05,1,
  (_u,v)=>tint(0x1c7643,c,smooth(.16,.79,v)),8,5,0,14)
}
function plateau(b:Clay,r:number,seed:number,isDistant:boolean){
 const random=rng(seed*28977+199)
 const n=9
 const bump=Array.from({length:n},()=>.8+random()*.34)
 const curve=(u:number,v:number,d:number):V=>{
  const a=turn*u
  const f=bump[Math.round(n*u)%n]*r*d*(isDistant?.54+.785*(1-v**2):1)
  return [sin(a)*f,v,cos(a)*f]
 }
 b.grid(n,8,(u,v)=>curve(u,v-.021,.96-.167*v+.026*sin(v*11+u*5)),(_u,v)=>tint(isDistant?0x4583b6:0x96779a,isDistant?0x7bc4be:0xffc382,v),isDistant?0:16,[4,3,0])
 b.grid(n,1,(u,v)=>curve(u,1-.09*v,.791+.059*v),rise(isDistant?0x83ccb4:0x89cb3f),0,[1,1,0],true)
 b.grid(n,2,(u,v)=>curve(u,1+.08*v,.813-.806*v),rise(isDistant?0x99dabb:0xa9d047))
}

export function terrain(w:Diorama){
 borders(w)
 coast(w)
 const r=rng(75160)
 for(let a=-2;a<7;a++)for(let j=-5;j<3;j++){
  const s=78,n=24
  const data=Array.from({length:n+1},(_,i)=>Array.from({length:n+1},(_,k)=>{
   const x=(a+i/n)*s,z=(j+k/n)*s
   return [x,island(w,x,z).y,z] as V
  }))
  if(!data.some(row=>row.some(([,y])=>y>-.5)))continue
  const id=w.part('hill'+a+':'+j,b=>{
   b.grid(n,n,(u,v)=>data[Math.round(u*n)][Math.round(v*n)],(_u,_v,p)=>colour(p.x,p.y,p.z),5,[5,5,0],true)
  })
  w.place(id,0,0,0,0,1,0)
 }
 const land=Array.from({length:4},(_,i)=>w.part('mesa'+i,b=>plateau(b,1,i,false)))
 const bg=Array.from({length:3},(_,i)=>w.part('cliff'+i,b=>plateau(b,1,i,true)))
 // Eroded limestone stacks, way beyond the circuit. Their proportions and
 // valley spacing vary to keep the skyline distinct in every direction.
 for(let i=0;i<72;i++){
  const a=turn*i/72,radius=405+r()*115
  if((cos(a)<-.5&&sin(a)>.23)||(sin(a)>.68&&cos(a)<.6)||sin(a)<-.88&&cos(a)<0)continue
  const reach=39+r()*38
  const ht=47+72*r()+33*sin(a*6.1)
  w.place(bg[i%3],153+cos(a)*radius*1.07,-13,-52+sin(a)*radius,a,[reach,ht,reach*.76],4)
 }
 for(let i=0;i<27;i++){
  const a=turn*i/27,sz=38+r()*22
  const x=151+cos(a)*307,z=-60+sin(a)*302
  if(z>121||x>337||x<-47)continue
  w.place(land[i%4],x,-21,z,a,[sz,r()*47+37,sz*.796],0)
 }
 const pineId=w.part('alpine',b=>pine(b))
 const cloud=Array.from({length:4},(_,i)=>w.part('topiary'+i,b=>hardwood(b,i)))
 const hedge=w.part('hedgerow',b=>bush(b,5))
 const globe=w.part('ornamental',b=>{
  b.drum(0,.54,0,.126,2.4,0x8e462c)
  b.bulb(0,2.25,0,1.191,1.322,1.156,rise(0xadda37,.47),12,8,0,14)
  for(let j=0;j<3;j++)for(let i=0;i<5;i++){
   const a=turn*(i+j*.267)/5,rad=[.886,1.124,.738][j],colour=j%2===0?0xff9938:0xffda43
   const x=cos(a)*rad,y=1.678+j*.733,z=sin(a)*rad
   b.bulb(x,y,z,.147,.157,.143,rise(colour,.46),6,4)
   b.bulb(x+.08,y+.143,z,.143,.085,.061,0x408731,5,3,[0,a,.442])
  }
  b.drum(0,.347,0,.603,.858,rise(0xffc382),10,1.14)
  b.drum(0,.718,0,.775,.198,cream,12)
 })
 const spire=w.part('cypress',b=>{
  b.drum(0,0,0,.35,4.216,0x723630,7,.61)
  b.bulb(0,4.4,0,1.317,4.13,1.263,(_u,v)=>tint(0x075652,0x52b53d,v),9,7,0,14)
 })
 // Gardens on both sides of the first bend.
 for(let j=-92;j<150;j+=6.47)for(const side of [-1,1]){
  const p=w.course.at(j)
  if(w.course.grass(j,side)||j>128||side>0&&j<-52)continue
  const first=w.spots.length
  const q=2.421
  if((j+92)%19.41<7&&(j<-56||j>16)&&![-44,-21,21,50,85].some(a=>abs(j-a)<6))w.at(globe,j,side*(p.width+q),.174,0,1.02,2)
  w.at(hedge,j,side*(p.width+4.48),-.123,pi*.5,1.16,1,true)
  if(r()>.664){
   w.at(spire,j,side*(p.width+7),-1.1,0,.83+r()*.56,1)
  }
  if(r()>.51)w.at(cloud[r()>.21?0:3],j,side*(p.width+13),-2.24,0,1.75+r()*.64,1)
  // Keep the orchard's baked shade on the grid, but group these
  // foreground trees with the stands that move out of the photo lens.
  if(side>0&&abs(j)<=45)for(let i=first;i<w.spots.length;i++)w.spots[i].hideInPhoto=true
 }
 // Two islets below the palace and two families of orchard trees.
 for(const s of [-1,1]){
  w.place(land[s+1],s*32,-12,s<0?-85:-140,.72,[15,29,14],0)
  w.place(land[s+1],s*66,-10,s<0?-112:-149,1,[13,24,12],0)
 }
 w.place(land[2],0,-13,-205,.4,[62,31,53],0)
 for(let i=0;i<142;i++){
  const x=-85+r()*362,z=-303+r()*356
  const {y,d}=island(w,x,z)
  if(y<2||d<36||d>114||x<69&&x>-38&&z<-155)continue
  w.place(r()>.45?pineId:spire,x,y-2,z,r()*pi,1.39+r()*1.85,1)
 }
 for(let s=269;s<606;s+=4.64){
  for(const side of [-1,1]){
   const gap=(s<417?5.3:11.5)+w.course.grass(s,side)
   const p=w.course.at(s)
   if(s<417||r()>.926){
    const tree=s<417?(r()>.4?pineId:cloud[3]):cloud[0]
    const d=gap+r()*4
    if(d<shoulder(w.course,s,side)-2.3)w.at(tree,s,side*(p.width+d),-1.41+knoll(w.course,s,side,d),r()*pi,(s<420?1.34:1.1)+r()*.901,1)
   }
   if(s<416&&r()>.15&&!w.course.grass(s,side)&&!w.course.grass(s+7,side)&&!w.course.grass(s-7,side))w.at(hedge,s,side*(p.width+2.8),-.396,pi*.5,.85+r()*.36,2)
   if(r()>(s<417?.577:.95))w.at(pineId,s,side*(p.width+21),-1.48,r()*pi,2.29+r()*1.387,1)
  }
 }
}

// Tiny petal clusters, clipped clover and two stands of wind-shaped trees.
// Plant from the wheel surface, never the coarse landscape height field.
function borders(w:Diorama){
 const c=w.course,r=rng(201222)
 const mint=[0xffffff,0xffdf32,0xa6db15].map((tint,i)=>w.part('verge clover '+i,b=>{
  const size=i===2?.116:.132
  for(let j=0;j<5;j++){
   const angle=j*turn/5
   b.grid(2,1,(u,v)=>[
    size*(sin(angle)*u+cos(angle)*(v-.5)*.944),
    .065+.043*sin(pi*u)+.028*u,
    size*(cos(angle)*u-sin(angle)*(v-.5)*.944)
   ],tint)
  }
  if(i<2)b.disc(0,.129,0,.066,0xffb817,0,6,[-pi*.5,0,0])
  for(let j=0;j<3;j++){
   const a=j*turn/3
   b.grid(1,1,(u,v)=>[(v-.5)*.14+cos(a)*(.159+u*.129),-.036+u*.176,sin(a)*(.159+.124*u)],
    j===1?0x72b417:0xb4d721)
  }
 }))
 const pot=w.part('millefiori',b=>{
  bush(b,3)
  for(let j=0;j<13;j++){
   const a=2.392*j,x=cos(a)*1.76
   b.bulb(x,1.163+.238*sin(j*.51),sin(a)*.882,.298,.26,.315,j%3===0?0xff516b:j%3===1?cream:0xffcc20,6,4)
  }
 })
 for(let s=52;s<1775;s+=1.46+r()*2.11){
  for(const k of [-1,1]){
   const g=c.grass(s,k)
   if(g<1.6)continue
   const road=c.at(s)
   if(r()<.251&&Math.min(c.grass(s+2,k),c.grass(s-2,k))>g-.94)
    w.at(pot,s,k*(road.width+g+2.719),turf(g)-.39,pi/2,.692+r()*.15,2)
   const gap=.96+r()*(g-1.16)
   for(let j=0;j<4;j++){
    const distance=Math.min(g-.044,gap+r()*.897),a=s+r()*1.25
    const x=k*(road.width+distance)
    if(Math.abs(a-flowerPad.s)<9&&Math.abs(x-flowerPad.d)<3.27)continue
    const pos=c.level(a,x)
    const normal=c.grade(c.at(a),x)
    const size=.66+.28*r()
    w.place(mint[Math.floor(r()*3)],pos.x,c.surface(c.at(a),x)-.03,pos.z,
     [Math.atan(normal.rise),-road.yaw,Math.atan(normal.cross)],size,3)
   }
  }
 }
 // Tiny daisies flank the worn, slightly shorter racing line. Keep the
 // chevrons clear on the inner kerb where the turf starts to rise.
 const trail=w.part('Cowslip',b=>{
  b.grid(20,2,(u,v)=>{
   const k=turn*u
   const radius=(.296+.077*cos(5*k))*v
   return [radius*sin(k),.047+v*.052,cos(k)*radius]
  },(_u,v)=>tint(0xffb928,cream,smooth(0,.44,v)),0,[1,1,0],true)
  b.bulb(0,.081,0,.125,.049,.125,rise(0xffa015),7,4)
 })
 for(let j=-10;j<=11;j++){
  const s=flowerPad.s+j*2.334-1.884
  const p=c.at(s)
  const trailMix=smooth(0,10,Math.abs(j))
  const d=mix(flowerPad.d+2.81,p.width+.75,trailMix)
  const side=c.grade(p,d)
  for(let k=0;k<2;k++){
   const x=d+.537*k,pt=c.level(s,x)
   w.place(trail,pt.x,c.surface(p,x)-.014,pt.z,[Math.atan(side.rise),-p.yaw,Math.atan(side.cross)],(k?.619:1)*(.92+.17*cos(j*7.27)),3)
  }
 }
 // Shoulders visible from the downhill jump. The ring of planting
 // joins the exposed stone quay to the first hedge of the royal garden.
 const tree=w.part('citrus',b=>hardwood(b,2,1.07))
 const knot=w.part('seaside copse',b=>{
  b.drum(0,-12.29,0,6.753,24,rise(0x9a654f),9,.89,.13,16,2,5)
  b.bulb(0,-1.63,0,6.97,3.673,6.59,rise(0x79b73b),10,6,0,5)
 })
 for(const side of [-1,1]){
  for(let j=0;j<9;j++){
   const s=1717.23+6.82*j,p=c.at(s),g=c.grass(s,side)
   const reach=Math.max(g,c.grass(s+3.99,side),c.grass(s-3.99,side))
   const d=side*(p.width+reach+8.38)
   const y=-2.872-1.19*r()
   w.at(knot,s,d,y,turn*r(),.866+r()*.278,1)
   if(j<3||side<0&&j%3===2)w.at(tree,s,d,y+1.05,turn*r(),.956+r()*.59,1)
   w.at(pot,s,side*(p.width+reach+3.83),-.71,pi/2,1.09+r()*.4,1)
  }
 }
}
