import * as T from 'three'
import {rng} from '../platform/math'
import type {Track} from './routes'
import {Block} from './scenery'

/** The elevated line only runs alongside open lengths of Central. */
export function viaduct(track:Track,s:number){
  return track.area(s)===1&&!track.tunnel(s)&&!track.bridge(s)
}
export function highLine(b:Block,s:number){
  const line=(d:number,x:number,y:number)=>b.at(s+d,13+x,y)
  for(const sign of [-1,1]){
    b.beam(line(0,sign*.792,2.09),line(8,sign*.792,2.09),.163,.19,'bbbbc7')
    b.beam(line(0,sign*2.177,1.599),line(8,sign*2.177,1.599),.27,.23,'9888b7')
    b.beam(line(0,sign*2.24,1.616),line(8,sign*2.24,1.616),.095,.09,'ed8662',1)
  }
  b.beam(line(0,0,1.253),line(8,0,1.253),4.277,1.08,'574960')
  if(s%32===0){
    b.beam(line(0,0,.9),line(0,0,-24),1.43,2.7,'504559')
    b.beam(line(0,2,1.51),line(0,2,9.31),.18,.19,'a38998')
    b.beam(line(0,2,9.26),line(0,-1,9.26),.13,.13,'a58695')
    b.beam(line(0,0,9.1),line(32,0,9.1),.045,.053,'151021')
  }
  // Frequent cantilevered signs and footbridges, with gaps over the market.
  if((s-24)%288===0){
    const p=(a:number,h:number,d=0)=>b.at(s+d,a,h)
    b.beam(p(-23,12),p(25,12),5.73,3.84,'484567',0,true)
    b.beam(p(-22,10),p(25,10),6.1,.68,'575473',0,true)
    b.beam(p(-22,13.92),p(25,13.92),6,.67,'2e293b',0,true)
    b.beam(p(-22,9.54,-2.7),p(25,9.54,-2.7),.18,.14,'ffad8b',1)
    for(let i=-19;i<23;i+=2){
      b.beam(p(i,11.99,-2.928),p(i+1.68,11.99,-2.928),.12,2.387,i%3===0?'bd8e77':'efd6ad',1,true)
      b.beam(p(i,11.46,-3),p(i+1.68,11.46,-3),.106,.33,'534567')
    }
    b.glow(p(0,9.348,-2.916),1.9,'e86248',3)
  }
  for(const side of [-1,1]){
    if((s+(side===1?80:0))%160===0){
      const u=side*(side>0?18:11.34)
      const base=9+Math.sin(s*8)*2
      const at=(x:number,y:number)=>b.at(s,u+x*side,base+y)
      const index=(Math.floor(s/160)+12)%4
      const hue=['e96968','85e2e6','ffbe57','c17dff'][index]
      b.beam(at(1,6),at(1,-25),.39,.39,'474566')
      b.beam(at(.2,7),at(4,7),.15,.12,'625769')
      b.beam(at(.2,-5),at(4,-5),.15,.12,'625769')
      b.box(s,u,base,3.31,12,.44,'0d1728')
      b.box(s-.26,u,base,3.18,11.84,.133,hue,1)
      b.box(s-.341,u,base,2.97,11.63,.11,'231631')
      for(let i=0;i<4;i++){
        const x=u-1.348,y=base+2.8-i*2.89
        b.panel(b.at(s-.443,x,y),b.at(s-.443,x+2.7,y),b.at(s-.443,x+2.7,y+2.7),b.at(s-.443,x,y+2.7),'ffffff',24+index*4+i)
        b.glow(b.at(s-.572,u,y+1.3),3.35,hue,.89)
      }
    }
  }
}
export function express(track:Track,mat:T.ShaderMaterial,glow:T.ShaderMaterial){
  const carriage=new Block(track)
  carriage.box(0,0,1.94,2.91,2.873,12.54,'a8a6b5')
  carriage.box(0,0,1.2,2.97,.42,12.6,'a2162e')
  carriage.box(0,0,.463,2.62,.514,12.304,'242434')
  carriage.box(0,0,3.39,2.67,.145,12.326,'c7c0c8')
  carriage.box(0,0,3.58,1.99,.38,4.23,'656977')
  carriage.box(0,0,2.334,2.978,1.16,12.58,'252639')
  carriage.box(-6.305,0,2.39,2.414,.881,.064,'383953')
  for(const sign of [-1,1]){
    carriage.box(-6.34,sign*.953,1.189,.422,.164,.09,'ff3741',1)
    carriage.glow(new T.Vector3(sign*.953,1.189,6.47),.997,'ff3541')
    for(let i=-5;i<=5;i++){
      const doors=Math.abs(i)===3
      if(doors)carriage.box(i,sign*1.553,1.98,.044,2.48,1.73,'6e6f82')
      else carriage.box(i,sign*1.507,2.331,.097,.884,.897,'d5ae92',1)
      if(doors)for(let k=0;k<2;k++){
        carriage.box(i-.399+.8*k,sign*1.593,2.3,.034,.953,.59,'f2c4a7',1)
        carriage.box(i-.399+.8*k,sign*1.611,1.326,.029,.839,.593,'9a95ac')
      }
      if((i+5)%3===0)carriage.box(i,sign*1.569,2.214,.018,.635,.147,'514456')
      if(i%3===1)carriage.box(i,sign*1.566,2.02,.07,.463,.252,'4c4250')
      if(Math.abs(i)===3)carriage.box(i,sign*1.58,1.86,.031,2.47,.096,'57586b')
    }
  }
  const wagon=carriage.mesh(mat,glow)
  const group=new T.Group()
  for(let i=0;i<5;i++)group.add(wagon.clone())
  return {
    group,update:(elapsed:number,dist:number)=>{
      const start=track.course.transfers?.[0]||0
      const position=183+elapsed*22.5+(start?start*.406:0)
      for(let i=0;i<group.children.length;i++){
        const c=group.children[i]
        const s=position-i*12.915
        c.visible=s>dist-69&&s<dist+219&&viaduct(track,s)
        if(c.visible){
          const p=track.at(s,13)
          c.position.set(p.x,p.y+2.12,p.z)
          c.rotation.set(p.grade,-p.h,0,'YXZ')
        }
      }
    }
  }
}


function pine(b:Block,base:T.Vector3,h:number,angle:number,variant:number){
  const top=base.clone()
  top.y+=h
  const w=h*.282*(Math.sin(base.x*89+base.z*7)>.24?-1:1)
  const u=new T.Vector3(Math.cos(angle)*w,0,Math.sin(angle)*w)
  const shade=['322944','231e33','3f3548'][variant]
  b.panel(base.clone().sub(u),base.clone().add(u),top.clone().add(u),top.clone().sub(u),shade,-1-variant)
}
export function mountain(b:Block,s:number){
  if(b.track.bridge(s))return
  const r=rng(11797*s+145)
  const side=Math.sin(s*.004)>0?-1:1
  for(const bank of [-1,1]){
    const profile=(t:number)=>{
      const wave=Math.sin(t*.004)
      const fall=Math.min(1,Math.max(0,wave*bank*3+.42))
      const nearOpening=b.track.bridge(t+4)||b.track.bridge(t-4)||b.track.tunnel(t+4)||b.track.tunnel(t-4)
      const rise=(10+Math.sin(t*.021)*4.5+Math.cos(t*.013)*4.9)*(1-fall)-(nearOpening?27:fall*9)
      const rock=13+Math.cos(t*.091)*1.51
      return [[8.1,-38],[8.23,Math.min(-.29,rise-1)],[rock,Math.min(1.24,rise-1)],[rock+2.6,rise-3.4],[rock+6.4,rise],[rock+11,rise+.56],[50,rise-29],[55,-46]]
        .map(([x,y])=>b.at(t,x*bank,y))
    }
    const a=profile(s),e=profile(s+8)
    for(let j=1;j<a.length;j++){
      const shade=['292737','3b3048','47394c','674854','81545a','594652','433447'][j-1]
      b.panel(a[j-1],e[j-1],e[j],a[j],shade,-10)
    }
    const q=b.track.at(s)
    for(let j=0;j<4;j++){
      if(j>0&&r()<.45)continue
      const p=a[j%2?4:5].clone().lerp(e[j%2?4:5],j*.23+.19*r())
      const high=p.y>=q.y-4
      p.y-=2.06
      pine(b,p,(high?5:2)+r()*(high?10:4),q.h+(r()-.5)*1.1,Math.floor(r()*3))
    }
    if(r()<.39&&side===bank){
      const p=b.at(s,side*11.29,-2.33)
      pine(b,p,3+r()*7,q.h+r()-.5,Math.floor(r()*3))
    }
  }
  if(s%64===0){
    const x=-side*9.4
    const at=(dist:number,h:number,u=x)=>b.at(s+dist,u,h)
    b.beam(at(0,-32),at(0,12.94),.43,.5,'574964')
    b.beam(at(0,11.82,x-1.7),at(0,11.82,x+1.7),.24,.25,'3f3551')
    for(const d of [-1.4,0,1.4]){
      const x0=x+d
      const next=-(Math.sin((s+64)*.004)>0?-1:1)*9.4+d
      if(next*x0<0||b.track.bridge(s+64)||b.track.tunnel(s+64))continue
      for(let i=0;i<4;i++){
        const h=(i:number)=>11.92-1.56*Math.sin(i*Math.PI/4)
        b.beam(at(i*16,h(i),x0),at(i*16+16,h(i+1),x0),.041,.042,'302239')
      }
    }
  }
}
