import {both,pi,type Part,type Point,type Pose} from './sculpt'

export const ink=0x201934, white=0xfffdf7, ivory=0xffe5bc, honey=0xffb522, gold=0xffd552, copper=0xdd621b
export const navy=0x133852, petrol=0x075962, teal=0x10c3b5, mint=0x6effee, pink=0xff8087, ruby=0xd83c61
export const flat:Point=[-pi/2,0,0]
export function beat(p:Pose,rate:number,offset=0){return p.reduce?0:Math.sin(p.time*rate+offset)}
export function impulse(p:Pose){return (p.reduce?.24:1)*(p.attack*p.attack-p.anticipation*.7)}
export function spin(p:Pose,rate:number){return p.reduce?0:(p.time*rate)%(pi*2)}

export function eye(part:Part, color:number, w=3,h=w*1.24, mood:'bright'|'glad'|'fierce'|'sad'='bright', side=1){
  if(mood==='glad'){
    part.tube(ink,[[-w,-.16,0,.48],[0,h*.6,.44,h*.34],[w,-.14,0,.5]],0)
    return
  }
  part.oval(ink,[0,0,0],[w,h,w*.58],undefined,0)
  part.oval(color,[0,-h*.1,w*.29],[w*.77,h*.78,w*.42],undefined,0)
  part.oval(ink,[0,h*.09,w*.52],[w*.49,h*.59,w*.28],undefined,0)
  part.oval(white,[-w*.3,h*.41,w*.69],[w*.32,w*.32,w*.17],undefined,0)
  part.dot(white,[w*.3,-h*.43,w*.63],w*.15,0)
  if(mood!=='bright'){
    const dir=side*(mood==='sad'?-1:1)
    part.tube(ink,[[-w*dir*1.12,h*.56,w*.4,w*.33],[0,h*.85,w*.4,w*.42],[w*dir*1.36,h*1.32,.1,.12]],0)
  }
}

export function smile(p:Part,w:number,h:number,fangs=false){
  p.oval(ink,[0,0,0],[w,h,1.1],undefined,0)
  p.oval(0x721f44,[0,-h*.1,.24],[w*.88,h*.72,1],undefined,0)
  p.oval(0xff7695,[0,-h*.45,.59],[w*.55,h*.36,.64],undefined,0)
  if(fangs)for(const s of both)p.rod(white,[w*.51*s,h*.66,.72],[w*.45*s,h*.14,1.05],w*.15,.18,0)
}

export function buttonNose(p:Part,color=ink) {
  p.oval(color,[0,0,0],[2.1,1.42,1.05],undefined,0)
  p.oval(white,[-.61,.52,.83],[.52,.27,.26],undefined,0)
  for(const s of both)p.tube(ink,[[0,-.97,-.03,.4],[s*1.6,-2.06,-.31,.4],[s*3.2,-1.29,-.85,.25]],0)
}

export function cheek(p:Part,center:Point,s:number,shade=pink){
  p.oval(shade,center,[2.6,1.35,.76],[0,s*.46,.13*s],0)
}

export function jewel(p:Part,center:Point,r:number,c=teal,ring=honey) {
  p.oval(ring,center,[r*1.3,r*1.3,r*.55])
  p.oval(c,[center[0],center[1],center[2]+.4*r],[r,r,r*.84],undefined,.3)
  p.dot(white,[center[0]-.3*r,center[1]+.34*r,center[2]+1.1*r],r*.24,0)
}

export function diamond(p:Part,c:number,w:number,h:number,z:number,depth=1.2){
  p.frame([0,0,z]).plate(c,[[0,h],[w,0],[0,-h],[-w,0]],depth,.24,.42)
}

export function star(p:Part,c:number,count:number,r:number,inside=.52){
  p.plate(c,Array.from({length:count*2},(_,i)=>{
    const a=i*pi/count, size=r*(i%2?inside:1)
    return [Math.sin(a)*size,Math.cos(a)*size] as [number,number]
  }),1.3,.37,.5)
}

/** Anticipation pulls weight back along the creature's actual heading.
 * The contact impulse falls away before the recovery rebound. */
export function chest(p:Part,height:number,z:number,bounce=1,stride=1) {
  return p.joint('chest',[0,height,z],(o,f)=>{
    const breath=beat(f,2.7)*bounce
    const hit=impulse(f)
    const lift=f.reduce?0:Math.sin(f.evolve*pi)
    o.position.y+=breath-.95*hit+3.4*lift
    o.position.z+=hit*stride*3.6
    o.rotation.x+=hit*.1-breath*.035
    o.rotation.z+=f.reduce?0:lift*.12
    o.scale.y+=breath*.026-hit*.08+lift*.15
    o.scale.x+=hit*.065+lift*.1
    o.scale.z+=hit*.03+lift*.08
  })
}
export function toe(p:Part,color:number,spot:Point,s:number) {
  const t=p.frame(spot,[0,s*.23,0])
  t.oval(color,[0,0,0],[4,2.8,4])
  for(const d of [-1,0,1])t.oval(color,[d*2.4,.15,3.1-Math.abs(d)],[1.63,1.95,2.76],undefined,.34)
}
