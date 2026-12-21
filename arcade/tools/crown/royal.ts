import {Clay,Diorama,cream,gold,red,white,navy,pi,turn,shade,rise,tint} from './clay'

const porcelain=0xfff5e1,taupe=0xc78a73,brass=0xe88621,scarlet=0xde254b,cornflower=0x116bea
export function banner(b:Clay,x:number,y:number,z:number,w:number,h:number,c=scarlet,big=true){
 b.at(x,y,z,0,()=>{
  b.drum(0,.214,.093,.072*w,1.45*w,gold,8,1,[0,0,pi/2])
  for(const s of [-1,1]){
   b.bulb(s*.762*w,.21,.093,.095*w,.095*w,.095*w,gold,7,4)
   b.box(s*.438*w,-h*.5,.146,.051*w,h,.038,gold)
  }
  b.face(0,-.493*h,.111,w,h*1.021,c)
  b.grid(2,1,(u,v)=>[(u-.5)*w,-h-.31*w*(1-Math.abs(2*u-1))*(1-v),.115],c)
  if(big)b.crest(0,-h*.38,.17,.354*w)
  else b.disc(0,-h*.38,.176,.342*w,white,10,16)
 })
}
export function flag(b:Clay,x:number,y:number,z:number,scale:number,color=red){
 b.at(x,y,z,0,()=>{
  b.drum(0,1.43,0,.052,3.28,0xba681c,8)
  b.bulb(0,3.11,0,.144,.174,.144,gold,8,6)
  b.wind=75
  b.grid(7,2,(u,v)=>[u*2.28,2.459+.92*(v-.5)*(1-.627*u)+.146*Math.sin(u*6)-u*.037,.198*Math.sin(4.6*u)],
    (u,v)=>v===0&&u>.5?shade(color,.77):color)
  b.wind=0
 },[scale,scale,scale])
}
export function lancet(b:Clay,x:number,y:number,z:number,w:number,h:number,colour=navy){
 const r=w*.5,H=h-r
 b.box(x,y+.5*H,z,w+.236,H+.092,.168,0xffdd9c)
 b.disc(x,y+H,z+.087,r+.118,0xffdd9c,0,14)
 b.disc(x,y+H,z+.104,r,colour,0,14)
 b.face(x,y+H*.5,z+.109,w,H,colour)
 // One continuous sheet over the backing, behind the raised glazing bars.
 // Using a second disc here would double the reflection at the join.
 b.wind=239
 b.grid(12,1,(u,v)=>{
  const a=(u-.5)*pi
  return [x+r*Math.sin(a),y+v*(H+r*Math.cos(a)),z+.137]
 },white)
 b.wind=0
 b.box(x,y-.02,z,w+.49,.186,.301,cream)
 b.box(x,y+H*.512,z+.164,w*.073,H+.039,.092,0xffbb64)
 b.box(x,y+H*.781,z+.167,w,.076,.116,0xffbb64)
}
function knuckle(b:Clay,y:number,r:number,n:number,c=cream){
 b.drum(0,y,0,r,.139*r,c,n)
 b.drum(0,y-.102*r,0,r*.93,.084*r,taupe,n,1.061)
 b.drum(0,y+.064*r,0,r*1.024,.056*r,gold,n)
}
export function tower(b:Clay,x:number,y:number,z:number,r:number,h:number,col=cornflower,detail=true){
 b.at(x,y,z,0,()=>{
  const n=detail?16:10
  b.drum(0,h/2,0,r,h,rise(porcelain,.31),n,1,0,6,Math.max(2,r*.85),h/7)
  knuckle(b,h*.627,r*1.077,n)
  b.drum(0,h*.836,0,r*1.056,h*.311,0xffeecb,n)
  if(detail)for(let i=0;i<8;i++){
   b.at(0,0,0,i*pi/4,()=>{
    lancet(b,0,h*.716,r*1.046,.488*r,h*.213,0x1a498e)
    b.box(0,h*.68,r*1.027,r*.072,.129*r,.426,brass)
   })
  }
  knuckle(b,h-.04,r*1.199,n)
  const cap=h*.42+r*.63
  // Bell-shaped roof ending in a gilded crown and a forked standard.
  let R=r*1.377,L=h
  for(const [i,h1] of [.116,.355,.729,.92,1].entries()){
   const rad=[.967,.65,.29,.125,.022][i]*r,H=h+cap*h1-L
   b.drum(0,L+H/2,0,R,H,rise(col,.32),n,rad/R,0,4,Math.max(2,Math.round(R*1.21)),Math.max(.48,H/4))
   if(i===0||i===2||i===4)b.drum(0,L,0,R*1.019,r*.083,gold,n)
   R=rad*1.06;L+=H
  }
  b.bulb(0,L,0,r*.151,r*.195,r*.151,gold,9,6)
  flag(b,0,L,0,.236*r)
 })
}
export function crown(b:Clay,x:number,y:number,z:number,sz:number){
 b.at(x,y,z,0,()=>{
  b.drum(0,.264,0,.921,.484,gold,20,1.071)
  b.ring(0,.16,0,.969,.107,0xffe266,20,[pi/2,0,0])
  b.grid(24,2,(u,v)=>{
   const a=u*turn,r=1+v*.245
   return [Math.sin(a)*r,.436+v*(.508+.372*Math.cos(a*6)),Math.cos(a)*r]
  },(_u,v)=>tint(0xff8922,0xffdf53,v))
  for(let i=0;i<6;i++)b.at(0,0,0,i*pi/3,()=>{
   b.bulb(0,1.278,1.242,.132,.144,.132,0xffcf47,8,5)
   b.bulb(0,.442,1.036,.13,.189,.123,i%2?0x196bdb:red,6,4)
  })
 },[sz,sz,sz])
}
export function span(b:Clay,x:number,y:number,z:number,w:number,h:number,depth:number,stone=porcelain,inner=0xf5bd6a){
 // Open circular-headed arch. The voussoirs and the sill are actual relief.
 const r=w*.5,H=h-r
 b.at(x,y,z,0,()=>{
  for(const s of [-1,1]){
   b.box(s*(r+1),H*.5,0,2,H,depth,rise(stone),0,6,2)
   b.box(s*(r+.938),H-.291,0,2.84,.695,depth+.9,inner)
   b.box(s*(r+.938),.55,0,2.74,1.42,depth+.75,taupe)
  }
  const n=22
  b.grid(n,1,(u,v)=>[Math.cos(u*pi)*r,H+Math.sin(u*pi)*r,(v-.5)*depth],shade(inner,.86),6,[7,1,0])
  for(const s of [-1,1]){
   b.grid(n,1,(u,v)=>{
    const rad=r+1.76*v
    return [Math.sin(pi*(u-.5))*rad,H+Math.cos(pi*(u-.5))*rad,s*depth/2]
   },stone,6,[5,.52,0],s<0)
   b.grid(n,1,(u,v)=>[Math.cos(u*pi)*(r-.094+.38*v),H+Math.sin(u*pi)*(r-.094+.38*v),s*(depth*.5+.06)],inner)
   for(let i=-8;i<=8;i++){
    const a=i*pi/17
    b.box(Math.sin(a)*(r+.731),H+Math.cos(a)*(r+.731),s*depth*.5,(r+.83)*pi/17-.09,i===0?2.42:1.46,.44,i===0?gold:cream,[0,0,-a])
   }
  }
 })
}
export function palace(world:Diorama){
 // The palace is far enough behind the market to be a fixed landmark across the valley.
 const main=world.part('bell palace',b=>{
  const roof=0x2055b8
  for(const s of [-1,1]){
   b.box(24*s,10,0,31,34,23,rise(porcelain,.32),0,6,5)
   b.box(24*s,26.72,0,32,1.014,24,gold)
   for(let j=0;j<8;j++){
    b.box((10+j*3.9)*s,28,11.1,2.36,2.74,1.73,cream)
    if(j%2===0)banner(b,(11.9+j*3.9)*s,25,11.58,3.7,11.5,scarlet,false)
   }
   tower(b,s*39,-8,6,6.9,37,roof)
   tower(b,s*26,18,-9,5.7,29,0x7a46be,false)
   tower(b,s*14,26,-2,3.6,33,cornflower,false)
   tower(b,s*16,0,12,5.1,29,0x1f91dd)
   b.box(6.4*s,23,14,2.2,42,2,porcelain)
  }
  b.box(0,20,5,21,48,19,0xffe8af,0,6,5)
  b.box(0,43,6,22,2.4,19,gold)
  for(let i=-2;i<=2;i++)b.box(i*4.28,45.4,14,2.85,3.3,2.3,cream)
  b.box(0,28,14.47,13.64,22,.92,0xffedbe)
  b.crest(0,33,15,5.99,9)
  b.disc(0,17,15.08,6.39,0x2f2553,0,26)
  b.box(0,9,15,12.74,16.28,1.13,0x3e2547)
  for(let i=0;i<7;i++)b.box((i-3)*1.82,9,15.63,1.63,14,.36,0x713936)
  span(b,0,1,14,12.73,22.3,3.54)
  tower(b,0,39,-3,8.33,26,cornflower)
  crown(b,0,43.7,13,3.94)
 })
 world.place(main,-2,18.64,-205,.016,.789,0)
 const outer=world.part('west guard',b=>{
  tower(b,0,-6,0,4.72,28,0x1567c9)
  banner(b,0,11.12,4.71,3.21,8.3)
 })
 for(const s of [-1,1]){
  world.place(outer,s*32,15.5,s<0?-85:-140,-.398*s,.815,0)
  world.place(outer,s*66,13,s<0?-112:-149,-.053*s,.92,0)
 }
 // The entrance to the players' castle is oversized around the driving line.
 const gate=world.part('racing drawbridge',b=>{
  for(const s of [-1,1]){
   tower(b,s*18.26,-6,0,6.3,34.5,0x264cdf)
   banner(b,s*18.26,15,6.31,4.36,11,scarlet)
   tower(b,s*9.41,18,-2,3,12.19,0x8328bb)
  }
  b.box(0,19,0,26,6,5.1,porcelain,0,6,3)
  b.box(0,22.15,0,26,1.56,6.6,gold)
  for(let j=-3;j<4;j++)b.box(j*3.72,23.52,0,2.65,2.99,5.8,cream)
  span(b,0,-5,0,22,22.12,6)
  b.crest(0,19.42,3.21,2.71)
  crown(b,0,24.9,0,2.32)
 })
 world.at(gate,636,0,-.8,0,1,0)
 world.at(gate,908,0,-.8,pi,1,0)
}

