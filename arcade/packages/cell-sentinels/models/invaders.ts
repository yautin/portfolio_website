import type {Counter,Kind} from '../content'
import {beat,buttonNose,cheek,chest,copper,eye,flat,gold,honey,ink,ivory,mint,navy,pink,ruby,smile,star,teal,white} from './features'
import {both,pi,type Part} from './sculpt'

const lime=0xb8e822, lemon=0xe8fc58, tangerine=0xff8b19, dusk=0x52236f, plum=0x872da1, lilac=0xcb8af4, water=0x80eafb
function bean(p:Part,angry=false) {
  const face=p.frame([.7,1,1],[-1.06,0,.1])
  face.tube(lime,[[-9,-5,0,2.3],[-5,-4.5,0,7.65],[.35,-3,0,9.7],[2,3,0,9.46],[1,7,-.5,6.97],[0,9,0,3.55]],.97)
  face.oval(lemon,[-4,-6,6.42],[4,2.5,2.9],[0,.3,.22],0)
  face.oval(white,[-3.41,6.11,6.64],[3.22,1.21,1.43],[0,.45,.58],0)
  face.oval(ivory,[-4.23,-6.55,8.77],[2.12,1.21,.69],[0,.23,.59],0)
  face.ring(lime,[.16,14,-.51],3.91,1.91)
  face.dot(lemon,[-1.26,15.82,.76],1.5,0)
  for(const s of both) {
    if(angry)eye(face.frame([s*4+1,3,8.32]),0x682632,1.58,2.58,'fierce',s)
    else face.oval(ink,[s*4+1,3.6,8.57],[1.26,2.52,1.04],[0,s*.33,.09],0)
    face.oval(pink,[s*5.71+1,.74,8.08],[1.75,1.12,.72],[0,s*.46,.16],0)
  }
  smile(face.frame([1,-.19,9.23]),2.33,2.73)
  for(const s of both)p.joint('shoe'+s,[s*7.5,-6.7,9.65],(o,f)=>{
    o.position.z+=beat(f,15,s)*f.move*3.7
    o.position.y+=beat(f,15,s)*f.move*2.31
  }).oval(0xffa12d,[0,0,0],[4.21,3.37,5.54],[0,s*.45,s*.17])
}

function skate(p:Part) {
  const face=p.frame([0,1,2],[-.97,0,.1])
  for(const s of both){
    face.tube(gold,[[s*2,6,-3,6],[s*6,11,-4,4.71],[s*10,14,-5,2.86],[s*16,14,-6,.16]])
    face.oval(ivory,[s*8,-11,-3],[4,4.24,4.42])
    face.dot(copper,[s*8,-10.81,.42],2.33)
  }
  const slice=face.frame([0,0,-3])
  slice.plate(tangerine,[[-17,3],[14,9],[16,3],[15,-2],[10,-7],[2,-9],[-6,-8],[-13,-4]],10,1.42)
  slice.frame([0,0,6]).plate(ivory,[[-15,3],[13,8],[15,3],[14,-1],[9,-6],[2,-8],[-6,-7],[-12,-3]],.5,.54,.27)
  slice.frame([0,0,6.8]).plate(tangerine,[[-13,2.7],[12.4,7.2],[13.54,3],[13,-1],[8,-5],[1.9,-6.6],[-5,-5.8],[-10.4,-2.5]],.34,.36,0)
  for(const x of [-9,-3,4,10])slice.rod(gold,[.3,4.1,7.23],[x,-4.8+Math.abs(x)*.12,7.33],.51,.41,0)
  face.oval(white,[-6.3,1.57,4.57],[2.79,.71,.46],[0,0,.39],0)
  face.oval(pink,[-3.6,-2,4.71],[1.81,1.1,.44],undefined,0)
  for(const s of both)eye(face.frame([s*4.74+3,.88,4.87]),ivory,2.25,2.74,'fierce',s)
  face.oval(ink,[4.8,-3.3,4.97],[3.6,1.86,.74],undefined,0)
  face.oval(white,[4.8,-3.28,5.46],[3.07,1.21,.54],undefined,0)
}

function twins(p:Part){
  p.rod(0x4f9ef7,[-6.1,1,0],[6.1,1,0],6.8,6.8,.7)
  for(const s of both){
    const twin=p.joint('twin'+s,[s*10.91,.25,0],(o,f)=>{
      o.position.y+=s*beat(f,5.9,pi*.55)
      o.position.z+=s*beat(f,4.8)*1.5
    },[-1.17,0,-s*.11])
    twin.dot(s<0?0x36d3fd:0x6d80ff,[0,0,0],10.25)
    twin.oval(white,[-3,5.7,7.8],[2.7,1.09,.88],[-.4,0,.61],0)
    for(const d of both){
      eye(twin.frame([d*4,1.79,9.03]),ink,1.68,2.42,s===-1?'glad':'sad',d)
      twin.oval(pink,[d*6,-.95,8.12],[1.69,1.12,.76],[0,d*.69,0],0)
    }
    smile(twin.frame([0,-2.6,9.88]),s<0?2.57:1.33,s<0?2.26:1.8)
  }
}
function puff(p:Part) {
  const orb=p.frame([0,2,0],[-1.1,0,0])
  orb.oval(lilac,[0,0,0],[15,16.7,14.5],undefined,1,true)
  orb.oval(0xce78ec,[0,.8,-3.2],[14.9,15.95,10.6])
  orb.ring(dusk,[0,0,-1],15.5,.69)
  for(const s of both){
    eye(orb.frame([s*4.7,9.31,8.92],[0,0,pi]),ink,3.13,2.35,'glad')
    orb.oval(pink,[s*7.5,7.13,8.88],[1.77,.79,.67],undefined,0)
  }
  orb.tube(ink,[[-1.85,7.87,10.03,.35],[0,6.61,10.64,.6],[1.85,7.87,10.03,.35]],0)
  for(const i of [-1,0,1]){
    const bud=orb.joint('seed'+i,[i*7.72,-6.66+6*Math.abs(i),4.8],(o,f)=>{o.position.y+=beat(f,3.31,i*1.84)*1.23})
    bud.dot(lime,[0,0,0],5.86)
    for(const d of both)bud.oval(ink,[d*1.5,1.2,5.26],[.66,1.43,.58],undefined,0)
  }
  orb.oval(white,[-6.7,9.45,10],[3.16,1.39,.62],[-.5,0,.8],0)
  orb.rod(plum,[0,-14,-1],[0,-21,-1],1.61,4.45)
  orb.ring(dusk,[0,-16,-1],2.92,1.25,flat)
}

function slime(p:Part){
  const face=p.frame([0,1,3],[-1.13,0,0])
  p.oval(plum,[0,-3,1],[17,5.6,13])
  for(let i=0;i<6;i++){
    const f=i*pi/3
    p.oval(plum,[Math.sin(f)*14,-4,Math.cos(f)*10],[8,4.2,7],undefined,.55)
  }
  const trail=p.joint('drip',[8,0,-6],(o,f)=>{o.rotation.y+=beat(f,4.2)*.31})
  trail.tube(0xb640c3,[[0,0,0,6.1],[6,3,-5,5],[5,5,-12,3.84],[2,6,-14,2.03],[-2,5,-11,.36]])
  face.oval(0x9b35ac,[0,0,0],[13,9.74,10],undefined,.25)
  face.oval(white,[-5.52,5.38,7.8],[2.9,1.05,.5],[-.68,0,.4],0)
  p.oval(lilac,[-10,1.21,10.7],[3.5,.69,1.22],[0,-.23,0],0)
  p.oval(lilac,[15,-.23,3.23],[1.51,.77,1.69],undefined,0)
  for(const s of both){
    face.oval(white,[s*5,-.56,8.96],[3.61,2.36,.84],undefined,.36)
    face.oval(ink,[s*4,.27,9.38],[1.7,1.59,.7],undefined,0)
    face.rod(ink,[s*1.44,.46,10],[s*8.57,2.1,9.21],.88,.7,0)
  }
  face.tube(ink,[[-2.28,-4.77,8.8,.36],[0,-3.24,9.41,.7],[2.28,-4.77,8.8,.36]],0)
}

function worm(p:Part,segment:number) {
  const r=14-segment*1.41
  p.dot(segment%2?0x0dbc98:0x23e4a2,[0,0,0],r)
  const face=p.frame([0,0,0],[-.83,0,0])
  face.oval(mint,[0,6.7,-.82],[r*.78,r*.65,r*.76],undefined,.37)
  face.oval(white,[-.28*r,.6*r,.78*r],[3.4,1.54,1.06],[-.56,0,.38],0)
  if(segment===0){
    for(const s of both){
      face.tube(dusk,[[s*3.5,5,6,.92],[s*5.45,12,3,.76],[s*10,16,1,.76],[s*11.75,14.7,0,.36]],.55)
      face.dot(dusk,[s*11.5,14.4,0],1.55)
      eye(face.frame([s*5,1.58,12.57]),0x614539,1.91,3,'fierce',s)
      cheek(face,[s*8.3,-1.61,11.45],s)
    }
    smile(face.frame([0,-3,13.3]),3.45,3.2)
  }
}

function bell(p:Part,r:number){
  const base=p.frame([0,-8,0])
  base.oval(water,[0,10,0],[r,19,r],undefined,1,true)
  base.ring(0x533071,[0,0,0],r-.76,2.48,flat)
  base.ring(0xa777da,[0,1.27,0],r-.31,1.56,flat)
  base.ring(0xdedbff,[0,7,0],r-.46,.67,flat,.4)
  base.frame([0,0,0],[0,.34,0]).tube(0xbbbee1,[[0,3,r-.86,.85],[0,18,r*.95,.75],[0,27.4,r*.47,.71],[0,29,0,.79],[0,26,-r*.54,.75],[0,17,-r*.91,.78],[0,4,-r,.88]],.27)
  base.tube(white,[[-r*.81,15,r*.51,.89],[-r*.59,23,r*.48,1.57],[-r*.29,27,r*.31,.66]],0)
  base.oval(honey,[0,2,r],[5.32,5.38,2.51])
  base.oval(copper,[0,2,r+1.28],[3.94,3.91,2.28])
  base.oval(gold,[0,2,r+3.4],[2.32,2.23,.89])
}

function wink(p:Part,covered:boolean){
  const face=p.frame([0,2,0],[-.88,0,0])
  p.oval(0x402055,[0,-1,0],[13.31,9,12.4])
  for(const s of both){
    face.tube(dusk,[[s*7,-1,-1,4.75],[s*12,7,-3,4.18],[s*10,11,-4,2.28],[s*7.25,14,-4,.89],[s*5,12,-4,.12]])
    face.tube(dusk,[[s*6,-3,-1,5],[s*13,-6,0,4.17],[s*14,-11,1,2.38],[s*10,-13,3,.85],[s*8,-11,4,.24]])
    eye(face.frame([s*4.57,-1,9]),honey,3.28,2.74,'fierce',s)
  }
  if(covered)mask(p.frame([2.51,10,3.81],[-1.3,0,.15]))
}

function mask(p:Part){
  p.plate(0xfff4ec,[[-13,11],[0,9.16],[13,11],[12,0],[9,-6],[4,-11],[0,-13],[-4,-11],[-9,-6],[-12,0]],2.8,1)
  for(const s of both){
    eye(p.frame([s*5.83,2.62,2.26]),ink,3.53,4.21,'glad')
    p.oval(pink,[s*7.16,-1.83,2.51],[2.31,1.52,.42],undefined,0)
  }
  p.frame([0,-4.11,2.36]).plate(0x452537,[[-4.62,1.26],[-2.29,.18],[0,-.18],[2.29,.18],[4.62,1.26],[3.73,-1.53],[2.1,-3.18],[0,-3.77],[-2.1,-3.18],[-3.73,-1.53]],.58,.26,0)
  p.frame([0,0,2.43]).plate(0xffdbcb,[[8,11],[7,6],[12,6]],.53,.42,.16)
}

function passenger(p:Part) {
  star(p,0xf83932,6,10.5)
  p.oval(0xfa4c42,[0,0,.46],[6.26,6.2,3.7],undefined,.28)
  for(const s of both)eye(p.frame([s*2.65,.3,3.47]),0x892243,1.22,1.91,'fierce',s)
  p.tube(ink,[[-1.35,-2.68,3.8,.23],[0,-1.77,4.16,.47],[1.35,-2.68,3.7,.23]],0)
}
function host(p:Part){
  const face=p.frame([0,2,0],[-1.18,0,0])
  face.oval(0xffb49b,[0,-3,0],[13,9.88,11.48])
  face.oval(0xffdaca,[0,0,-3],[15.7,15,11.64],undefined,1,true)
  face.ring(0xffd7b9,[0,0,-1],14.59,1.7)
  for(const s of both){
    face.oval(0xffb49b,[s*15,-3,-2],[3.67,4.48,4],[0,0,-s*.6])
    face.oval(0xffb49b,[s*7.5,-12.8,-2],[3.94,4,3.56])
    eye(face.frame([s*4.9,-5,10.6]),ink,1.48,2.15)
    face.oval(ruby,[s*7.8,-6.42,9.44],[1.74,1.06,.9],undefined,0)
  }
  face.dot(ink,[0,-7.8,10.44],1.42,0)
  passenger(face.frame([0,6.54,9.74]))
}

function prince(p:Part,protection:Counter|null,act:number){
  const deck=p.frame([0,2,4])
  deck.oval(dusk,[0,-5,0],[30,11,28])
  deck.oval(ruby,[0,0,0],[30.1,13,29.3])
  deck.ring(honey,[0,9.47,0],24.62,2.31,flat)
  deck.oval(navy,[0,1,0],[26.34,10,25.1])
  for(let i=0;i<12;i++){
    const edge=deck.frame([0,0,0],[0,i*pi/6,0])
    edge.oval(i%2?ivory:ruby,[0,.83,27.74],[8.72,9.12,5.13],[0,0,-.32])
    edge.oval(i%2?ivory:ruby,[0,7.13,26.15],[7.87,3.77,5.49],[0,.24,-.32],.25)
    if(i<3||i>9)edge.dot(honey,[0,6.34,29.55],1.48)
  }
  for(const s of both){
    for(const z of [-12,12]) {
      deck.oval(dusk,[s*26,-7,z],[6,8,8])
      deck.dot(lilac,[s*29,-6,z],4)
    }
    deck.tube(plum,[[s*6,9,-8,8],[s*24,11,-14,9],[s*31,14,-19,5],[s*39,14,-17,.28]])
    deck.rod(honey,[s*21,16,-10],[s*28,17,-21],1.47)
  }
  const royal=p.joint('head',[0,20,-9],(o,f)=>{o.rotation.z+=beat(f,3)*.085},[-.97,0,0])
  royal.oval(0xc467f3,[0,0,0],[17.4,14.7,15.2])
  for(const s of both){
    eye(royal.frame([s*6.4,.63,14.3]),0x413174,2.8,3.2,act===2?'fierce':'glad',s)
    cheek(royal,[s*9.15,-3.8,12.25],s)
  }
  buttonNose(royal.frame([0,-2.1,15.16]),dusk)
  royal.oval(0xf5b4fe,[-6.11,7.37,11.61],[3.39,1.27,.72],[-.49,-.33,.49],0)
  const crown=royal.frame([0,12,2],[.1,0,-.16])
  crown.plate(honey,[[-11,-2],[-15,9],[-7,5.23],[0,14],[7,5.23],[15,9],[11,-2]],11.68,.88)
  crown.ring(gold,[0,-2,0],12,1.81,flat)
  for(const s of [-1,0,1])crown.dot(gold,[s*15,14-Math.abs(s)*5,0],2.36)
  crown.oval(ruby,[0,5,5.48],[2.68,4.4,2.73])
  for(const s of both){
    deck.oval(lilac,[s*13.12,14,3.74],[5.46,4.11,5.5])
    for(const d of [-1,0,1])deck.oval(lilac,[s*13+d*2.9,13,7],[1.86,2.73,2.79],undefined,.43)
  }
  const prop=deck.frame([0,12,16.4])
  if(protection==='Peel')bell(prop,19)
  else if(protection==='Reveal')mask(prop.frame([0,8.34,3.15],[-1.16,0,0],[1.32,1.32,1.32]))
  else if(protection==='Extract')host(prop.frame([0,4,3],[0,0,0],[1.14,1.14,1.14]))
  else{
    const socket=prop.frame([0,.61,0],[-1.06,0,0])
    socket.oval(teal,[0,0,0],[13,9.4,4.8])
    socket.ring(gold,[0,0,3.63],7.6,1.73)
    star(socket.frame([0,0,5.69]),mint,4,6.42)
  }
}

export function invader(base:Part,kind:Kind,protection:Counter|null,act:number,segment:number) {
  const size=kind==='Prince'?1.34:kind==='Sporeball'?1.76:1
  const p=chest(base,kind==='Prince'?17:11,0,size,0)
  switch(kind){
    case 'Blip': bean(p.frame([0,0,0],[0,0,0],[1.19,1.07,1.11])); break
    case 'Dashbug': skate(p.frame([0,0,0],[0,0,0],[1.17,1.13,1.15])); break
    case 'Splitzy': twins(p); break
    case 'Sporeball': puff(p); break
    case 'Sludge': slime(p); break
    case 'Wriggles': worm(p.frame([0,0,0],[0,0,0],[1.17,1.13,1.15]),segment); break
    case 'Capsulo':
      bean(p.frame([0,-1,0],[0,0,0],[.91,.92,.91]),true)
      if(protection==='Peel')bell(p,17.73)
      break
    case 'Mimic': wink(p,protection==='Reveal'); break
    case 'Hijack':
      if(protection==='Extract')host(p)
      else passenger(p.frame([0,0,0],[-1.1,0,0],[1.35,1.35,1.35]))
      break
    case 'Prince': prince(p,protection,act); break
  }
}
