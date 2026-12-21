import {Clay,Diorama,pi,turn,cream,shade,rise,tint,type V} from './clay'
import {coast} from './coast'
import {bloom,leaf,lathe} from './foliage'
import {rng,mix,smooth,clamp} from '../../packages/platform/math'
import {lane,offset,turf,flowerPad,type Kingdom} from '../../packages/long-dog-grand-prix/crown/course'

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
 if(y<1)return 0x98846d
 const v=.39+.13*sin(x*.17-z*.091)+.13*cos(z*.32+x*.064)+.17*sin(x*.085+z*.155)
 const shade=smooth(72,144,x)*smooth(237,197,x)*smooth(-110,-163,z)
 const ripe=smooth(180,247,x)*smooth(-58,-148,z)
 const green=tint(0x90c960,0xfff3ac,v)
 return tint(tint(green,0x62d6b7,.536*shade),0xffde71,ripe*(.2+.21*v))
}
// One continuous profile for the verge, trees and flower fields. Its far lip
// rolls below the island mesh so the rider never sees a raised cutout edge.
// The seed determines individual trees, never whether a window or its
// little tiled roof gets a branch through it. Plan the houses first.
export function nestPlots(c:Kingdom){
 return Array.from({length:8},(_,i)=>{
  const s=280+i*17.379,sign=i%2?1:-1
  const p=c.at(s),d=sign*(p.width+4.58+c.grass(s,sign))
  const {x,z}=offset(p,d)
  return {s,sign,d,x,z}
 })
}
export function planting(c:Kingdom){
 const plots=nestPlots(c)
 return (s:number,side:number,gap:number,space:number)=>{
  if(s>=429)return gap
  const p=c.at(s)
  for(let j=0;j<20;j++,gap+=.5){
   const a=offset(p,side*(p.width+gap))
   if(!plots.some(o=>(o.x-a.x)**2+(o.z-a.z)**2<space*space))return gap
  }
  return Infinity
 }
}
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
 return tint(tint(0xe6dca3,0xffffff,clamp(d*.27)),colour(x,5,z),smooth(4.9,20,d))
}
// The orchard is pruned to an unequal fork with three low boughs. Warm
// yellow-green crowns over a cooler skirt separate the overlapping trees
// on the downhill flight. Evergreen trees outside the wood follow suit.
export function hardwood(b:Clay,seed:number,h=1){
 const r=rng(seed+1212)
 const x=(r()-.5)*.68
 const light=seed===2?0x83ce36:seed===3?0x41c68e:0x99da38
 const dark=seed===3?0x0b5154:0x146148
 b.strut([0,-1.17,0],[x,h*2.39,0],.486,rise(0x9b5234,.4),8,.63)
 for(let i=0;i<3;i++){
  const a=i*turn/3+.17
  b.strut([x*.64,1.45,0],[x+cos(a)*1.31,h*3.43,sin(a)*1.31],.288,0x8b4933,6,.5)
  b.strut([0,.67,0],[cos(a)*.75,-.14,sin(a)*.75],.22,0x773e2d,5,.68)
 }
 const tufts=[
  [0,3.44,1.29,1.63,1.22,1.1],[2.27,3.8,1.42,1.49,1.42,1],
  [4.32,3.47,1.26,1.67,1.32,.93],[5.4,4.07,1.39,.93,1.07,1],
  [1.12,4.56,1.36,1.18,1.07,1],[3.17,4.97,1.26,1.37,1.21,.94],
  [5.17,5.31,.43,1.876,1.617,1.06]
 ]
 for(const [i,[a,y,d,width,height,shadeBy]] of tufts.entries()){
  const X=x+cos(a)*d,Z=sin(a)*d,Y=h*(y+r()*.29)
  const col=shade(light,shadeBy*(i<3?.89:1))
  const base=i<3?dark:tint(dark,light,.31)
  b.bulb(X,Y,Z,width,height*h,width*.96,
   (u,v)=>tint(base,col,smooth(.128,.87,v+.046*cos(turn*3*u+i))),i===6?11:8,i===6?7:5,[.053,a,.166],14)
  if(i===0||i===2||i===4||i===6){
   const angle=pi/2-a,distance=width*.62
   const tx=X+cos(a)*distance,tz=Z+sin(a)*distance,ty=Y+.589*height*h
   leaf(b,tx,ty,tz,angle-.77,.7,.57,.42,tint(col,0xfffa72,.39))
   leaf(b,tx,ty,tz,angle+.46,.82,.33,.49,tint(col,0xffff82,.18))
  }
 }
}
export function pine(b:Clay){
 b.drum(0,.5,0,.34,4.07,0x80472c,8,.61)
 // Each skirt turns half a lobe relative to the next. A rolled lip and
 // shaded lower face replace the old hard trim rings.
 const hem=[[.08,-.2],[.85,-.15],[1,.014],[.79,.631],[.24,2.04],[0,2.44]]
 for(let j=0;j<4;j++){
  const radius=2.026-.34*j
  const top=j===3,rows=top?5:4
  const c=tint(0x1b956e,0xa6df44,j/3)
  lathe(b,12,rows,(a,v)=>{
   const [f,y]=hem[Math.round(v*rows)]
   const scallop=cos(5*a+j*2.38)
   const r=radius*f*(1+f*(.071*scallop+.046*sin(3*a+j)))
   return [r*sin(a)+.058*j,1.58+1.314*j+y+(.115*scallop+.076*sin(2*a+j))*f,r*cos(a)]
  },(a,v)=>tint(0x095454,c,.14+.837*smooth(.21,.62,v)+.067*cos(5*a+j*2.38)-(top?0:.39)*smooth(.62,.93,v)),14,[2,1,0])
 }
}
export function bush(b:Clay,n:number,c=0x74c92b){
 for(let j=0;j<n;j++){
  const a=.42+j*2.71,x=(j-(n-1)*.5)*1.28,y=.61-.119*sin(a)
  const h=j%2?1.269:1.07
  const light=tint(c,0xe3fa54,.15+.15*sin(j*.79))
  b.bulb(x,y,.096*cos(a),1.07,h,1,
   (u,v)=>tint(0x146542,light,smooth(.21,.83,v+.059*sin(u*turn*3))),8,5,[.111,0,.153*sin(a)],14)
  if(j%2===0){
   leaf(b,x-.14,y+h*.76,.293,a,.73,.45,.384,light)
   leaf(b,x-.14,y+h*.76,.293,a+1.9,.53,.622,.394,0xc0e832)
  }
 }
}

function plateau(b:Clay,seed:number,distant:boolean){
 const random=rng(seed*28977+199)
 const n=distant?11:13
 const bump=Array.from({length:n},()=>.87+random()*.24)
 // Continuous limestone profile with an undercut turf ledge. Shared
 // rim coordinates avoid slivers of sky between the grass and stone.
 const wall=distant?
  [[1.38,-.04],[1.27,.25],[1.04,.68],[.96,.72],[.88,.78],[.809,.916]]:
  [[1.029,-.04],[.912,.237],[.869,.595],[.892,.627],[.831,.668],[.796,.914]]
 const lip=[[.775,.919],[.826,.923],[.846,.968],[.765,1.022],[.393,1.07],[0,1.085]]
 const curve=(a:number,y:number,d:number):V=>{
  const f=bump[Math.round(n*a/turn)%n]*d*(1+.059*sin(3*a+6*y))
  return [sin(a)*f+.133*y,y+f*(cos(a+.1*seed)*.05+.028*sin(5*a+seed)),cos(a)*f]
 }
 const profile=(p:number[][],a:number,v:number)=>{
  const [radius,y]=p[Math.round((p.length-1)*v)]
  return curve(a,y,radius)
 }
 lathe(b,n,wall.length-1,(a,v)=>profile(wall,a,v),(_a,v)=>tint(distant?0x427aab:0x745572,
  distant?0x94cec4:0xffba84,.75*v+(v===.6?.239:0)),distant?0:16,[4,3,0])
 lathe(b,n,lip.length,(a,v)=>v===0?profile(wall,a,1):profile(lip,a,(lip.length*v-1)/(lip.length-1)),
  (_a,v)=>tint(distant?0x5daba6:0x297350,distant?0xc4e4bf:0xb3db47,smooth(.19,.77,v)),distant?0:5,[4,1,0])
}

export function terrain(w:Diorama){
 const cloud=[0,3].map(i=>w.part('topiary'+i,b=>hardwood(b,i)))
 borders(w,cloud[0])
 coast(w)
 const r=rng(75160)
 const joins=new Map<number,{b:Clay,k:number}[]>()
 for(let a=-2;a<7;a++)for(let j=-5;j<3;j++){
  const s=78,n=24
  const data=Array.from({length:n+1},(_,i)=>Array.from({length:n+1},(_,k)=>{
   const x=(a+i/n)*s,z=(j+k/n)*s
   return [x,island(w,x,z).y,z] as V
  }))
  if(!data.some(row=>row.some(([,y])=>y>-.5)))continue
  const id=w.part('hill'+a+':'+j,b=>{
   b.grid(n,n,(u,v)=>data[Math.round(u*n)][Math.round(v*n)],(_u,_v,p)=>colour(p.x,p.y,p.z),5,[5,5,0],true)
   for(let row=0;row<=n;row++)for(let col=0;col<=n;col++){
    if(row&&row<n&&col&&col<n)continue
    const key=(a*n+col)*256+j*n+row
    if(!joins.has(key))joins.set(key,[])
    joins.get(key)!.push({b,k:3*(row*(n+1)+col)})
   }
  })
  w.place(id,0,0,0,0,1,0)
 }
 // A tile is a packet boundary only. Steep hills crossing two or four
 // tiles receive the same lighting on either side of the join.
 for(const group of joins.values()){
  if(group.length<2)continue
  const sum=[0,1,2].map(i=>group.reduce((v,{b,k})=>v+b.normals[k+i],0))
  const length=Math.hypot(...sum)
  for(const {b,k} of group)for(let i=0;i<3;i++)b.normals[k+i]=sum[i]/length
 }
 const land=Array.from({length:4},(_,i)=>w.part('mesa'+i,b=>plateau(b,i,false)))
 const bg=Array.from({length:3},(_,i)=>w.part('cliff'+i,b=>plateau(b,i,true)))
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
 // Bake the row down the road axis so its pitch follows the grade even
 // through the steeply descending flight into the gardens.
 const hedge=w.part('hedgerow',b=>b.at(0,0,0,pi/2,()=>bush(b,5)))
 const globe=w.part('ornamental',b=>{
  b.drum(0,.54,0,.134,2.4,0x8e462c,7)
  b.bulb(0,2.25,0,1.191,1.322,1.156,(_u,v)=>tint(0x176b43,0xadda37,smooth(.1,.85,v)),12,8,0,14)
  for(let j=0;j<3;j++)for(let i=0;i<5;i++){
   const a=turn*(i+j*.44)/5,rad=[.883,1.14,.764][j],colour=j%2===0?0xff9031:0xffc82d
   const x=sin(a)*rad,y=1.648+j*.734+.092*sin(3*a),z=cos(a)*rad
   b.bulb(x,y,z,.181,.18,.174,rise(colour,.46),6,4)
   leaf(b,x,y+.146,z,a+1.12,.282,.169,.196,0x229454)
  }
  b.drum(0,.347,0,.559,.858,rise(0xde7245),12,1.214)
  b.drum(0,.718,0,.747,.208,rise(cream),12)
  b.drum(0,.834,0,.647,.052,0x6d493c,12)
 })
 const spire=w.part('cypress',b=>{
  b.drum(0,0,0,.35,4.216,0x723630,7,.61)
  const profile=[[.164,.21],[1.152,.88],[1.325,2.128],[1.19,4.48],[.79,6.496],[.381,7.825],[0,8.366]]
  lathe(b,10,profile.length-1,(a,v)=>{
   const [r,y]=profile[Math.round((profile.length-1)*v)]
   const f=r*(1+.073*sin(5*a+v*4))
   return [sin(a)*f+.287*v*v,y,cos(a)*f]
  },(a,v)=>tint(0x064958,0x7fcb4d,.934*v+.112*sin(5*a+v*4)),14,[2,2,0])
  for(let j=0;j<3;j++){
   const a=turn*(j+.81)/3
   b.bulb(1.02*sin(a),1.945+j*.73,cos(a),.562,1.52,.548,
    (_u,v)=>tint(0x095050,0x44ab55,smooth(.15,.85,v)),7,5,[.122,a,.11],14)
  }
 })
 // Gardens on both sides of the first bend.
 for(let j=-92;j<150;j+=6.47)for(const side of [-1,1]){
  const p=w.course.at(j)
  if(w.course.grass(j,side)||j>128||side>0&&j<-52)continue
  const first=w.spots.length
  const q=2.421
  if((j+92)%19.41<7&&(j<-56||j>16)&&![-44,-21,21,50,85].some(a=>abs(j-a)<6))w.at(globe,j,side*(p.width+q),.174,0,1.02,2)
  const drop=smooth(-53,-72,j)*smooth(-102,-94,j)
  // Keep the orchard just behind the canopy even on the inside
  // bend, where the five seats span more than nine road metres.
  const grandstand=[-44,-21,21,50].some(a=>Math.abs(j-a)<12&&!w.course.grass(a,side))
  w.at(hedge,j,side*(p.width+(grandstand?7.713:4.48)),-.123-drop*1.066,0,1.16,1,true)
  if(r()>.664){
   w.at(spire,j,side*(p.width+(grandstand?8.63:7)),-1.1,0,.83+r()*.56,1)
  }
  if(r()>.51)w.at(cloud[r()>.21?0:1],j,side*(p.width+13),-2.24,0,1.75+r()*.64,1)
  // Keep the orchard's baked shade on the grid, but group these
  // foreground trees with the stands that move out of the photo lens.
  if(side>0&&abs(j)<=45)for(let i=first;i<w.spots.length;i++)w.spots[i].hideInPhoto=true
 }
 // Two islets below the palace and two families of orchard trees.
 for(const s of [-1,1]){
  // Leave the side windows of the first shop clear of the guard tower's
  // rock footing. The eastern islets have less space behind the façades.
  w.place(land[s+1],s*32,-12,s<0?-85:-140,.72,s<0?[15,29,14]:[10.9,29,10.4],0)
  w.place(land[s+1],s*66,-10,s<0?-112:-149,1,s<0?[13,24,12]:[9.4,24,8.3],0)
 }
 w.place(land[2],0,-13,-205,.4,[62,31,53],0)
 for(let i=0;i<142;i++){
  const x=-85+r()*362,z=-303+r()*356
  const {y,d}=island(w,x,z)
  if(y<2||d<36||d>114||x<69&&x>-38&&z<-155)continue
  const tree=r()>.45?pineId:spire,angle=r()*pi,k=1.39+r()*1.85
  // The crags along the north lip of the falls have their own treeline.
  if(x>80&&x<220&&z>8&&z<44)continue
  // Keep a clearing around the high mill and its swept sail tips.
  if(Math.hypot(x-279,z+295)<16)continue
  w.place(tree,x,y-2,z,angle,k,1)
 }
 const clear=planting(w.course)
 for(let s=269;s<606;s+=4.64){
  for(const side of [-1,1]){
   // At the start of a run-off a broad bough can hang over the next
   // station's wider shoulder. Allow for both ends of the crown.
   const verge=Math.max(...[-4,0,4].map(k=>w.course.grass(s+k,side)))
   const gap=s<417?5.84+verge:11.5+verge
   const p=w.course.at(s)
   if(s<417||r()>.926){
    const tree=s<417?(r()>.4?pineId:cloud[1]):cloud[0]
    const d=gap+r()*4
    const lip=shoulder(w.course,s,side)-2.3
    if(d<lip){
     const angle=r()*pi,k=(s<420?1.34:1.1)+r()*.901
     const depth=clear(s,side,d,2.66+(tree===pineId?2.14:1.96)*k)
     if(depth<lip)w.at(tree,s,side*(p.width+depth),-1.41+knoll(w.course,s,side,depth),angle,k,1)
    }
   }
   if(s<416&&r()>.15&&!w.course.grass(s,side)&&!w.course.grass(s+7,side)&&!w.course.grass(s-7,side)){
    w.at(hedge,s,side*(p.width+2.8),knoll(w.course,s,side,2.8)-.303,0,.85+r()*.36,2,true)
   }
   if(r()>(s<417?.577:.95))w.at(pineId,s,side*(p.width+21),-1.48,r()*pi,2.29+r()*1.387,1)
  }
 }
}

// Tiny petal clusters, clipped clover and two stands of wind-shaped trees.
// Plant from the wheel surface, never the coarse landscape height field.
function borders(w:Diorama,tree:number){
 const c=w.course,r=rng(201222)
 const mint=[0xffffff,0xffdf32,0xa6db15].map((tint,i)=>w.part('verge clover '+i,b=>{
  const size=i===2?.111:.143
  lathe(b,15,1,(a,v)=>{
   const d=size*v*(.892-.219*cos(5*a))
   return [sin(a)*d,.077+.041*v,cos(a)*d]
  },()=>tint,0,[1,1,0],true)
  if(i<2)b.disc(0,.12,0,.056,0xffad17,0,6,[-pi*.5,0,0])
  for(let j=0;j<3;j++){
   const a=j*turn/3
   b.grid(1,1,(u,v)=>{
    const d=.077+.219*u,edge=(v-.5)*(.162-.124*u)
    return [d*sin(a)+edge*cos(a),-.04+.135*u,d*cos(a)-edge*sin(a)]
   },
    j===1?0x72b417:0xb4d721)
  }
 }))
 const pot=w.part('millefiori',b=>{
  bush(b,3)
  // Face the blooms out from the rounded hedge, in small clusters.
  for(let j=0;j<8;j++){
   const a=turn*(j+.161)/8,x=sin(a)*1.79
   const y=1.126+.512*cos(a)**2+.125*sin(j*2.52)
   b.at(x,y,cos(a)*.827,[-.683,a,j*1.317],()=>{
    bloom(b,j%3===0?0xff4c71:j%3===1?cream:0xffd022,.376+.068*cos(j*3))
   })
  }
 })
 for(let s=52;s<1775;s+=1.46+r()*2.11){
  for(const k of [-1,1]){
   const g=c.grass(s,k)
   if(g<1.6)continue
   const road=c.at(s)
   if(r()<.251&&Math.min(c.grass(s+2,k),c.grass(s-2,k))>g-.94){
    const size=.792+r()*.15
    // Bluebells and meadow rows already fill the wooded and planted banks.
    if(s<260)w.at(pot,s,k*(road.width+g+2.794),turf(g+2.794)-.468,pi/2,size,2)
   }
   const gap=.96+r()*(g-1.16)
   for(let j=0;j<4;j++){
    const pick=gap+r()*.897,a=s+r()*1.25
    const distance=Math.min(c.grass(a,k)-.15,pick)
    const x=k*(c.at(a).width+distance)
    if(Math.abs(a-flowerPad.s)<9&&Math.abs(x-flowerPad.d)<3.27)continue
    const pos=c.level(a,x)
    const normal=c.grade(c.at(a),x)
    const size=.789+.337*r()
    w.place(mint[Math.floor(r()*3)],pos.x,c.surface(c.at(a),x)-.03,pos.z,
     [Math.atan(normal.rise),-road.yaw,Math.atan(normal.cross)],size,3)
   }
  }
 }
 // Tiny daisies flank the worn, slightly shorter racing line. Keep the
 // chevrons clear on the inner kerb where the turf starts to rise.
 const trail=w.part('Cowslip',b=>{
  lathe(b,20,2,(k,v)=>{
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
   if(j<3||side<0&&j%3===2){
    const a=turn*r(),k=.956+r()*.59
    w.at(tree,s,d,y+1.05,a,[k,k*1.07,k],1)
   }
   // Root these clumps between the edge of the turf and the bank below.
   const size=1.09+r()*.4
   if(reach-g>.94)continue
   const d0=reach+3.087
   w.at(pot,s,side*(p.width+d0),turf(d0)-1.2,pi/2,size,1)
  }
 }
}
