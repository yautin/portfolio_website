import * as T from 'three'
import {clamp,smooth,rng} from '../../platform/math'
import {mod,cannons,type Kingdom} from './course'
import type {Frame} from './display'
import type {Rider} from './stable'

// One streaming draw. Particles, speed lines, the contact strips on the road
// and flares share premultiplied ink. None of them participates in the solver.
const capacity=1536
const v=()=>new T.Vector3()
type Vec=T.Vector3
const inks=new Map<number,T.Color>()
function color(c:number){
 if(!inks.has(c))inks.set(c,new T.Color(c))
 return inks.get(c)!
}
const stages=[0xfff9ca,0x1be6ff,0xff9f16,0xff43f5]
const cyan=0x6eefff,lemon=0xffee68,white=0xfffdf0
const tau=Math.PI*2
export enum Brush {Line,Flash,Star,Dot,Chip,Puff,Dash,Flare,Petal}
function buffer(size:number){
 return new T.BufferAttribute(new Float32Array(capacity*4*size),size).setUsage(T.DynamicDrawUsage)
}
export class Pen {
 geo=new T.BufferGeometry()
 pos=buffer(3);rgba=buffer(4);bristle=buffer(4)
 count=0
 material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
  attribute vec4 ink, brush;
  varying vec4 paint;
  varying vec2 st;
  varying float style;
  void main(){
   paint=ink;style=brush.z;st=uv;
   vec4 eye=modelViewMatrix*vec4(position,1.);
   vec2 d=uv*brush.xy;
   float c=cos(brush.w),s=sin(brush.w);
   eye.xy+=vec2(c*d.x-s*d.y,s*d.x+c*d.y);
   gl_Position=projectionMatrix*eye;
  }`,
  fragmentShader:`
  varying vec4 paint;
  varying vec2 st;
  varying float style;
  void main(){
   vec4 c=paint;
   vec2 q=abs(st);
   float r=dot(st,st);
   float a=clamp(1.-r,0.,1.);
   if(style<.5)c.a*=1.-smoothstep(.54,1.,q.x);
   else if(style<1.5){ c.a*=a*a; c.rgb+=pow(a,8.)*.69; }
   else if(style<2.5){
     float e=sqrt(q.x)+sqrt(q.y);
     c.a*=1.-smoothstep(.897,1.01,e);
     c.rgb+=(1.-smoothstep(.23,.89,e))*.62;
   }else if(style<3.5)c.a*=1.-smoothstep(.68,1.,r);
   else if(style<4.5){
     float shape=q.x+.71*q.y+.34*st.y;
     c.a*=1.-smoothstep(.42,.83,shape);
     c.rgb+=smoothstep(.49,.98,1.-shape)*.44;
   }
   else if(style<5.5){
     c.a*=1.-smoothstep(.47,1.,r);
     c.rgb*=1.+.29*st.y-.187*q.x;
   }else if(style<6.5)c.a*=a;
   else if(style<7.5){
     c.a*=1.-smoothstep(.36,1.,r);
     c.rgb+=vec3(.81,.8,.54)*a*a*a;
   }else{
     c.a*=1.-smoothstep(.61,.89,r+st.y*.29);
     c.rgb*=1.-.22*st.x;
   }
   gl_FragColor=c;
   #include <colorspace_fragment>
  }`
 })
 mesh=new T.Mesh(this.geo,this.material)
 constructor(){
  const index=new Uint16Array(capacity*6),uv=new Float32Array(capacity*8)
  for(let i=0;i<capacity;i++){
   const k=i*4
   index.set([k,k+1,k+2,k,k+2,k+3],6*i)
   uv.set([-1,-1,1,-1,1,1,-1,1],8*i)
  }
  this.geo.setIndex(new T.BufferAttribute(index,1))
  this.geo.setAttribute('position',this.pos)
  this.geo.setAttribute('ink',this.rgba)
  this.geo.setAttribute('brush',this.bristle)
  this.geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  this.mesh.renderOrder=4
  this.mesh.frustumCulled=false
 }
 mark(p:Vec,c:number,a:number,x:number,y=x,brush=Brush.Flash,tilt=0){
  if(a<.003||this.count>=capacity||x<=0)return
  const ink=color(c),k=this.count++*4
  for(let j=k;j<k+4;j++){
   this.pos.setXYZ(j,p.x,p.y,p.z)
   this.rgba.setXYZW(j,ink.r,ink.g,ink.b,a)
   this.bristle.setXYZW(j,x,y,brush,tilt)
  }
 }
 stroke(p:Vec,q:Vec,width:Vec,c:number,a:number,end=a){
  if(a<.003||this.count>=capacity)return
  const ink=color(c),k=this.count++*4
  for(let j=0;j<4;j++){
   const f=j===0||j===3?-1:1
   const r=j<2?p:q
   this.pos.setXYZ(k+j,r.x+f*width.x,r.y+f*width.y,r.z+f*width.z)
   this.rgba.setXYZW(k+j,ink.r,ink.g,ink.b,j<2?a:end)
   this.bristle.setXYZW(k+j,0,0,0,0)
  }
 }
 send(){
  this.geo.setDrawRange(0,this.count*6)
  this.mesh.visible=this.count>0
  for(const buffer of [this.pos,this.rgba,this.bristle]){
   buffer.clearUpdateRanges();buffer.addUpdateRange(0,this.count*4*buffer.itemSize)
   buffer.needsUpdate=true
  }
  this.count=0
 }
 dispose(){this.material.dispose();this.geo.dispose()}
}
const createPoint=()=>({p:v(),velocity:v(),age:1,life:0,r:0,c:0,turn:0,alpha:0,style:Brush.Dot,gravity:0})
const makeTrack=()=>({last:v(),active:false,plume:v(),tail:v(),lit:false})
const createStrip=()=>({a:v(),b:v(),normal:v(),life:0,ink:0,opacity:0})
const createWheel=()=>({l:makeTrack(),r:makeTrack(),stage:0,thrust:0,badge:0,wobble:0,landing:0,splash:false,plunge:0})
const p=v(),q=v(),n=v()
function socket(out:Vec,d:Frame,x:number,y:number,z:number){
 const ca=Math.cos(d.yaw),sa=Math.sin(d.yaw)
 return out.set(d.x+x*ca-z*sa,d.y+y+d.bank*x-d.tilt*z,d.z+z*ca+x*sa)
}

// Pipe centre in body space (out, up, aft), followed by rise and splay
// per metre. The two flames follow the suspension and the bike's lean.
const outlets=[
 [.431,.463,1.333,.074,0],  // trumpet pipes
 [.28,.977,1.01,.074,0],    // bass ports
 [.385,1.492,1.042,.226,0], // stacks
 [.68,1.068,1.463,.18,.076],// lunar engines
 [.36,.28,1.413,.011,0],    // tram bumper
 [.299,.696,1.236,.262,.095],// scrolls
 [.715,1.085,1.343,.294,.187]// piping nozzles
] as const

export class Effects{
 pen=new Pen()
 last=-100
 random=rng(114)
 points=Array.from({length:348},createPoint)
 next=0
 marks=Array.from({length:396},createStrip)
 trail=0
 cars=Array.from({length:6},createWheel)
 low=false;quiet=false
 launchers:ReturnType<typeof cannons>
 constructor(readonly track:Kingdom){this.launchers=cannons(track)}
 reset(){
  this.last=-100;this.random=rng(114)
  this.cars.forEach(w=>Object.assign(w,createWheel()))
  for(const dot of this.points)dot.life=0
  for(const line of this.marks)line.life=0
 }
 private spark(origin:Vec,dx:number,dy:number,dz:number,size:number,ink:number,style:Brush,life:number,opacity=1,gravity=14){
  const dot=this.points[this.next++%this.points.length]
  dot.age=0;dot.life=life;dot.p.copy(origin);dot.turn=this.random()*6.28;dot.r=size
  dot.velocity.set(dx,dy,dz);dot.c=ink;dot.style=style;dot.alpha=opacity;dot.gravity=gravity
 }
 private burst(origin:Vec,intensity:number,c:number,cloud=false){
  const random=this.random
  const count=Math.round(intensity*(this.low?9:16))
  for(let j=0;j<count;j++){
   const angle=(j+random())*tau/count,rad=(3+random()*6)*intensity
   this.spark(origin,Math.cos(angle)*rad,(1.87+random()*5)*intensity,Math.sin(angle)*rad,
    cloud?.196+random()*.332:.053+random()*.139,j%3?c:white,cloud?Brush.Puff:j%3===1?Brush.Star:Brush.Chip,
    .26+random()*.233,cloud?.47:1,cloud?6:19)
  }
 }
 private contact(d:Frame){
  const side=Math.sign(d.wobble)
  if(d.offRoad<.08||d.y-d.ground>.2){
   this.burst(socket(p,d,side,.563,.018),.68,0xffbf25)
   return
  }
  // Shake the flowering verge loose at the point of impact. The leaves
  // tumble back towards the tyres, with a few light petals drifting up.
  const random=this.random,s=Math.sin(d.yaw),c=Math.cos(d.yaw)
  const total=this.low?7:13
  for(let j=0;j<total;j++){
   const flower=j%4===0
   socket(p,d,side*(1.08+.22*random()),.48+.32*random(),random()-.5)
   const across=-side*(.5+3.9*random()),back=5.8*random()-1.9
   this.spark(p,c*across-s*back,1.65+random()*4.3,s*across+c*back,.075+.09*random(),
    flower?white:j%2?0x68ae2d:0xd5ed55,Brush.Petal,flower?.63:.446,1,flower?10:18)
  }
 }
 private tyre(d:Frame,i:number,sign:number,dt:number,car:Rider){
  const state=this.cars[i]
  const bike=car.family===1
  const quad=car.family===2
  const x=Math.abs(car.rearAxle.x)*sign
  const z=car.rearAxle.z
  const wheel=sign===1?state.r:state.l
  const stage=clamp(Math.round(d.stage),0,3),ink=stages[stage]
  const hot=Math.abs(d.side)>.57&&d.y-d.ground<.08&&d.speed>7
  const scoring=d.thrust>.26
  const grass=d.offRoad>.08&&d.speed>6&&d.y-d.ground<.12
  const show=hot||d.brake>.35&&d.speed>7
  const rng=this.random
  socket(p,d,x,.049,z)
  if((!bike||sign===1)&&!this.quiet){
   if(wheel.active&&dt>0&&show&&p.distanceToSquared(wheel.last)<7.84){
    const line=this.marks[this.trail++%this.marks.length]
    line.ink=grass?0x305f2d:0x382649;line.life=grass?.5:1.45;line.opacity=i?.3:.43
    line.normal.set(Math.cos(d.yaw),d.bank,Math.sin(d.yaw)).multiplyScalar(quad?.203:.143)
    line.a.copy(wheel.last);line.b.copy(p)
   }
   wheel.last.copy(p);wheel.active=show
   if(grass){
    const rate=(i?28:78)*(this.low?.55:1)*d.offRoad*clamp(d.speed/18)
    // A short wake of cut grass makes lost grip visible even on mute.
    for(let j=0;j<Math.floor(rate*dt+rng());j++){
     const kick=(1.53+3.68*rng())*sign
     const dust=rng()<.24,back=1.13+rng()*4.22
     const dx=kick*Math.cos(d.yaw)-back*Math.sin(d.yaw)
     const dz=kick*Math.sin(d.yaw)+back*Math.cos(d.yaw)
     this.spark(p,dx,1.94+rng()*3.5,dz,dust?.144+rng()*.152:.045+rng()*.068,
      dust?0xf7ed9a:rng()<.49?0x76b124:0xc3f13c,dust?Brush.Puff:Brush.Petal,
      .221+.145*rng(),dust?.32:1,dust?4:19)
    }
   }
  }
  if(hot){
   const k=i?.68:1
   const flare=clamp(Math.abs(d.slide)*2)
   socket(p,d,x+.088*sign,.212,z+.194)
   if(stage>0||!i){
    this.pen.mark(p,ink,.43+.52*flare,.535*k,.489*k)
    this.pen.mark(p,white,.96,.235*k,.55*k,Brush.Star,sign*.22)
   }
   if(!this.quiet){
    const intensity=dt*60*k*(sign===Math.sign(d.side)?.85:1.39)*(this.low?.64:1)
    for(let j=0;j<Math.floor(intensity*1.62+rng());j++){
     const step=(.82+rng()*7)*sign
     const dx=step*Math.cos(d.yaw),dz=step*Math.sin(d.yaw)
     const puff=rng()<.318
     this.spark(p,dx,1+rng()*(puff?1.7:4.59),dz,
      puff?.092+.159*rng():.017+rng()*.045,puff?0xf7e8d7:rng()<.36?white:ink,
      puff?Brush.Puff:Brush.Chip,.134+.128*rng(),puff?.36:.94,puff?3:12)
    }
   }
  }
  if(scoring){
   const [out,up,aft,rise,splay]=outlets[car.vehicle]
   const u=d.thrust
   const flame=d.boostStage>2.5?0xff40ea:d.boostStage>=1.5?0xff691e:0x15ceff
   const size=u*(i?.72:1)*(this.quiet?.73:1)
   for(let j=0;j<5;j++){
    const radius=(.223-.045*j)*size*(1+.08*Math.sin(this.last*48+sign))
    const travel=j*.256*size
    p.set(sign*(out+travel*splay),up+rise*travel,aft+travel).applyMatrix4(car.body.matrixWorld)
    this.pen.mark(p,flame,.72,radius*2.17,radius*1.88)
    this.pen.mark(p,j<2?white:flame,1,radius,radius*.75,Brush.Flare)
   }
   if(!this.quiet&&rng()<dt*42){
    this.spark(p,rng()*2.6-1.3,rng()*1.15,0,.023+rng()*.033,rng()>.6?white:flame,Brush.Chip,.129,.96,3)
   }
  }
  if(!this.quiet&&d.flight>.36){
   // Contrails stay attached to the actual folded wingtips.
   const wing=car.kite.wings[sign>0?1:0]
   wing.tip.getWorldPosition(p)
   if(!wheel.lit||p.distanceToSquared(wheel.plume)>44){
    wheel.plume.copy(p);wheel.tail.copy(p)
   }
   wheel.tail.lerp(wheel.plume,1-Math.exp(-dt*15))
   wheel.plume.lerp(p,1-Math.exp(-dt*20))
   wheel.lit=true
   const intensity=smooth(.36,.89,d.flight)
   n.set(0,.033,0)
   this.pen.stroke(p,wheel.plume,n,white,.94*intensity,.41*intensity)
   this.pen.stroke(wheel.plume,wheel.tail,n,white,.41*intensity,0)
   this.pen.mark(p,white,.89*intensity,.119,.261,Brush.Star,.25*sign)
  }else wheel.lit=false
 }
 private racer(d:Frame,i:number,dt:number,car:Rider){
  const prev=this.cars[i]
  if(d.thrust>.26)car.body.updateWorldMatrix(true,false)
  this.tyre(d,i,-1,dt,car);this.tyre(d,i,1,dt,car)
  if(!this.quiet){
   const splash=d.plunge>0&&d.y<.9
   if(splash&&!prev.splash){
    const here=p.set(d.x,1,d.z)
    this.burst(here,1.396,0x76eaff,true)
    this.burst(here,1.391,0xeaffff)
   }
   if(!d.plunge&&prev.plunge>.4)this.burst(socket(p,d,0,.079,.091),1.176,0xbfffff,true)
   prev.splash=splash;prev.plunge=d.plunge
   const raised=Math.round(d.stage)
   if(raised>prev.stage)this.burst(socket(p,d,0,.233,1.191),i?.68:1,stages[raised])
   if(d.badge>prev.badge+.04)this.burst(socket(p,d,0,1.03,0),.916,lemon)
   if(d.thrust>.25&&prev.thrust<=.25)this.burst(socket(p,d,0,.296,1.327),i?.6:.883,0xffa422)
   if(d.landing>prev.landing+.04)this.burst(socket(p,d,0,.084,.78),.78,0xffefd5,true)
   if(Math.abs(d.wobble)>prev.wobble+.39)this.contact(d)
   if(i===0&&(d.thrust>.31||d.slipstream>.1||d.flight>.5)){
    const a=Math.max(d.thrust,d.slipstream,d.flight*.41)
    for(let b=0;b<23;b++){
     const u=b*2.41
     const k=mod(this.last*3.24+b*.449,1)
     const x=Math.cos(u)*6.4,y=3.2+Math.sin(u)*2.917
     socket(p,d,x,y,4.76-14.32*k)
     socket(q,d,x,y,7.01-14.32*k)
     this.pen.stroke(p,q,n.set(.018*Math.sin(u),.018*Math.cos(u),0),white,a*.76*Math.sin(Math.PI*k),0)
    }
   }
   prev.stage=raised;prev.wobble=Math.abs(d.wobble);prev.thrust=d.thrust
   prev.badge=d.badge;prev.landing=d.landing
  }
  if(d.horn>0){
   const wave=1-d.horn/.49,rad=1+wave*12,opacity=smooth(.98,.42,wave)
   for(let i=0;i<56;i++){
    const a=tau*i/56,b=tau*(i+1)/56
    p.set(d.x+rad*Math.sin(a),d.y+.58+wave,d.z+rad*Math.cos(a))
    q.set(d.x+rad*Math.sin(b),p.y,d.z+rad*Math.cos(b))
    this.pen.stroke(p,q,n.set(0,.39,0),lemon,.81*opacity)
    this.pen.stroke(p,q,n.set(0,.12,0),white,opacity)
   }
  }
 }
 private cannons(left:number,t:number){
  // Fire the three pairs in sequence as the player approaches the last
  // stripe. Bursts open out along the rail, away from the passing line.
  if(left>83||left<0)return
  const count=this.low?15:38
  for(const {depth,side:sign,lip} of this.launchers){
   const time=(depth+39-left)/39
   if(time<=0||time>1.62)continue
   const h=lip.y
   if(time<.22){
    p.set(lip.x,h+.096,lip.z)
    this.pen.mark(p,lemon,1-time/.22,1.38)
    this.pen.mark(p,white,1-time/.22,.716,1.066,Brush.Star,sign*.354)
   }
   for(let j=0;j<count;j++){
    const a=j*5.178+sign*.9+depth
    const u=time-(j%6)*.041
    if(u<=0)continue
    const vx=Math.sin(a)*5.7,vy=9.68+4.66*Math.sin(a*3.14),vz=Math.cos(a)*5.749
    const side=vx*u*(1-.29*u)-1.765*u
    const y=h+vy*u-8.671*u*u
    if(y<lip.y-2.3||side< -6.26)continue
    p.set(lip.x+sign*side,y,lip.z+u*vz)
    const phase=t*13.21+a
    const c=j%4===0?0xff3161:j%4===1?0xffcf21:j%4===2?0x16cdfa:white
    const alpha=smooth(1.62,.64,u)
    this.pen.mark(p,c,alpha,.097+.073*Math.abs(Math.sin(phase)),.219,j%5?Brush.Dash:Brush.Star,phase*.42)
    if(j%9===0)this.pen.mark(p,c,.31*alpha,.557)
   }
  }
 }
 // Daffodil's two stacks breathe in alternation. Sample the ferry position
 // at emission so the old wisps drift away when the paddle wheel reverses.
 private vapour=v()
 private steam(t:number){
  const p=this.vapour
  for(const side of [-1,1])for(let j=0;j<5;j++){
   const age=mod(.414*t+.046*side+j/5,1)
   const when=t-age/.414
   const x=-21.27+9.76*Math.sin(when*.184)-3*age-6.4*age*age
   const y=17.18+Math.sin(when*1.87)*.168+age*9.19
   const z=220+side*3.114+age*(2.25+Math.sin(when*3.159))
   p.set(x,y,z)
   const r=.713+2.91*age
   const opacity=.69*smooth(0,.125,age)*smooth(.99,.21,age)
   this.pen.mark(p,0xfff3e4,opacity,r,r*.888,Brush.Puff,when*.63)
   if(!this.low){
    p.x+=r*.513;p.z+=side*r*.42;p.y+=r*.22
    this.pen.mark(p,0xfffdf6,opacity*.81,r*.721,r*.663,Brush.Puff,when*.44)
   }
  }
 }
 private floaters(me:Frame,t:number){
  const u=mod(me.s,this.track.length)
  const forest=u>199&&u<424
  const fall=u>918&&u<1108
  const party=(u<47||u>this.track.length-68)&&(t<2.62||me.s>this.track.length*2.924)
  if((!party&&!forest&&!fall)||this.quiet)return
  if(party)this.cannons(this.track.length*3-me.s,t)
  const count=this.low?27:73
  for(let j=0;j<count;j++){
   const phi=j*1.38
   const side=j%2?1:-1
   if(party){
    const k=mod(j*.436+t*.481,1)
    p.set(Math.cos(phi)*12+k,16.12+14*(1-k),Math.sin(j*1.711)*22+t%1*.01)
    this.pen.mark(p,[0xffd916,cyan,white,0xfb2954][j%4],.862,.116,.065*Math.abs(Math.cos(t*7+phi)),Brush.Dash,phi+t*4)
   }else if(forest){
    const k=.54+.4*Math.cos(phi+t*3.45)
    p.set(164+17*Math.sin(j*.916),11+14*Math.cos(phi*.175)+.513*Math.sin(t+phi),-150-j*1.54+Math.sin(phi+t))
    this.pen.mark(p,j%2?lemon:cyan,k,.374)
    this.pen.mark(p,white,k,.094,.094,Brush.Dot)
   }else{
    const k=mod(phi+t*.79,1)
    p.set(199-80*mod(j*.713,1),1.1+36*(1-k*k),94+(18-5*k+Math.sin(phi)*2.3)*side)
    this.pen.mark(p,white,.539*Math.sin(k*3.14159),.33,.63,Brush.Flash)
   }
  }
 }
 draw(frames:Frame[],t:number,low:boolean,reduce:boolean,cars: Rider[]){
  this.quiet=reduce;this.low=low
  if(t<this.last||t>this.last+.196)this.reset()
  const dt=clamp(t-this.last,0,.079)
  this.last=t
  const me=frames[0]
  if(!reduce){
   for(const m of this.marks){
    if(m.life<=0)continue
    m.life-=dt
    this.pen.stroke(m.a,m.b,m.normal,m.ink,m.opacity*clamp(m.life*1.79))
   }
   this.floaters(me,t)
   const station=mod(me.s,this.track.length)
   if(station>935&&station<1666)this.steam(t)
  }
  for(let i=0;i<frames.length;i++){
   if(cars[i]?.root.visible&&frames[i]&&Math.abs(frames[i].s-me.s)<(low?31:55))this.racer(frames[i],i,dt,cars[i])
  }
  if(!reduce){
   for(const b of this.points){
    if(b.age>=b.life)continue
    b.age+=dt;b.p.addScaledVector(b.velocity,dt);b.velocity.y-=dt*b.gravity
    const f=clamp(b.age/b.life),puff=b.style===Brush.Puff
    const size=b.r*(puff?.83+f:1.1-f*.639)
    const opacity=b.alpha*smooth(1,.34,f)
    if(b.style===Brush.Chip){
     const length=.12+size*6
     const angle=Math.atan2(b.velocity.y,Math.cos(me.heading)*b.velocity.x+Math.sin(me.heading)*b.velocity.z)
     this.pen.mark(b.p,b.c,opacity,size*.97,length*.49,b.style,angle+Math.PI*.5)
    }else this.pen.mark(b.p,b.c,opacity,size,size*(puff?.96:1.81),b.style,b.turn+b.age*5)
    if(!puff&&b.style!==Brush.Petal&&!low)this.pen.mark(b.p,b.c,.38*(1-f),size*2.1)
   }
  }
  this.pen.send()
 }
 dispose(){this.pen.dispose()}
}
