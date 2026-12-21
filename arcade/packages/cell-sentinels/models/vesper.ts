import type {Build} from '../content'
import {both,pi,type Part} from './sculpt'
import {beat,buttonNose,chest,diamond,eye,flat,gold,honey,impulse,ink,ivory,jewel,mint,navy,pink,spin,teal,white} from './features'

const indigo=0x393171,midnight=0x251949,iris=0x804abe,lavender=0xb682ef,wine=0x912e74
function receiver(head:Part,s:number,n:number){
  const ear=head.joint('ear'+s,[s*8,8,-2],(o,f)=>{
    o.rotation.z+=s*(beat(f,3.2,s)*.095+.27*impulse(f))
    o.rotation.y+=beat(f,2.1)*.21
  },[-.67,s*.17,-s*.34])
  ear.tube(midnight,[[0,-2,0,5.42],[0,5,0,6.2],[0,13,0,4.73],[s,21,0,.19]])
  ear.tube(wine,[[0,1,2.83,3.91],[0,7,3.14,4.56],[0,14,1.96,2.94],[s,18,1,.17]],.28)
  ear.tube(pink,[[0,3,4.74,2.58],[0,8,5.3,3.51],[0,14,3.72,1.61],[0,16,3.44,.14]],0)
  ear.dot(teal,[0,0,5.73],2.71,.38)
  if(n>=1){
    ear.tube(teal,[[s*4,1,2,1.68],[s*7,8,1,1.69],[s*4,16,1,1.49],[s*2,21,1,1.45]])
    ear.dot(mint,[s*2,21.26,1],2.63)
  }
  if(n>=2){
    ear.dot(honey,[s*5,4,3],3.91)
    ear.rod(gold,[s*6,3,3],[s*10,9,3],1.3)
  }
  if(n>=3){
    const cup=ear.joint('echo cup'+s,[s*4,8,4.4],(o,f)=>{
      o.rotation.y+=s*beat(f,2.51)*.38
      o.scale.multiplyScalar(1+impulse(f)*.11)
    },[0,s*.37,0])
    cup.oval(navy,[0,0,0],[8.58,10.42,5.77])
    cup.oval(iris,[0,0,2.57],[7.32,9.17,4.83])
    cup.ring(teal,[0,0,5.1],6.21,1.36)
    jewel(cup,[0,0,6.47],3,mint,midnight)
    if(n>=4){
      cup.rod(gold,[s*4,0,1],[s*9,3,2],2.38,1.63)
      cup.dot(honey,[s*10.26,3,2],3.47)
    }
    if(n===5){
      const wave=cup.joint('daybreak'+s,[0,0,7],(o,f)=>{o.rotation.z+=s*spin(f,1.9)})
      wave.ring(mint,[0,0,0],9.93,1.42)
      for(let i=0;i<4;i++)diamond(wave.frame([0,0,0],[0,0,i*pi/2]).frame([0,10,0]),gold,1.69,3.71,1.2)
    }
  }
}

function claws(wing:Part,s:number,n:number){
  const daggers=wing.joint(s===-1?'tool':'dagger',[s*24,-2.76,.41],(o,f)=>{
    o.position.y-=impulse(f)*4.1
    o.rotation.z+=s*.22*impulse(f)
  },[0,0,s*.39])
  if(s===-1)daggers.joint('attackOrigin',[s*3.15,-9,0])
  daggers.rod(indigo,[0,4,0],[0,-2,0],2.86,1.94)
  daggers.plate(teal,[[-s*4,5],[s*3,4],[s*3,-6],[-s*2,-10],[0,-5],[-s*3,0]],1.6)
  daggers.rod(mint,[s*2.78,3,1],[s*2,-5,1],1.21,.41,.23)
  daggers.dot(teal,[s*.08,1.71,1.79],2.29,.48)
  if(n>=1){
    daggers.rod(gold,[-s*5,1,1],[s*3,1,1],1.16)
    daggers.tube(white,[[s*2,1,1,2.07],[s*4,-7,1,2.43],[s,-16,1,.19]])
  }
  if(n>=2){
    daggers.dot(wine,[s*2,4,2],3.95)
    daggers.dot(pink,[s*2,4,5.21],2.21,.34)
  }
  for(let i=0;i<(n===5?3:n>=3?2:0);i++){
    const hook=daggers.joint('blade'+s+'-'+i,[i===2?s*3.14:-s*(i+1)*4.42,1.13,2.74+i],(o,f)=>{
      o.rotation.z+=s*(i+1)*(.12*beat(f,2.87)+.27*impulse(f))
    },[0,0,i===2?s*.34:-s*i*.27])
    if(i===2)hook.tube(white,[[0,0,2,2.34],[-s*3,-12,1,3.1],[-s*9,-20,.71,.23]])
    hook.tube(indigo,[[0,0,0,3.4],[-s*4,-7,0,4.32],[-s*9,-13,0,.37]])
    hook.tube(i%2?mint:lavender,[[0,0,2.36,2.8],[-s*3.41,-7,2.53,2.47],[-s*9,-13,0,.35]],.43)
    if(n>=4)hook.dot(gold,[0,-1,3.7],3.17)
  }
}

function cradle(body:Part,n:number,gear:boolean){
  for(const s of both){
    const guard=body.joint('guard'+s,[s*10,gear?3:1,gear?17:7],(o,f)=>{
      o.rotation.z+=s*.43*impulse(f)
      if(n===5)o.position.x+=s*(beat(f,3.67)*1.58-impulse(f)*4.45)
    },flat)
    if(n>=1)guard.oval(iris,[s*6,-3.52,1],[4.63,7.59,3.92],[0,0,-s*.4])
    if(n>=2){
      guard.oval(lavender,[s*10,-5.18,1],[4.29,7.87,3.41],[0,0,-s*.48])
      guard.dot(teal,[s*7,-7,3.11],2.81)
    }
    if(n>=3){
      guard.plate(navy,[[s*5,3],[s*16,-1],[s*13,-8],[s*3,-15],[-s*5,-16],[s,-10]],3.21)
      guard.frame([0,0,2.11]).plate(teal,[[s*6,1],[s*14,-2],[s*10,-8],[s*2,-13],[-s*3,-15],[s*2,-9]],1.7)
    }
    if(n>=4)guard.tube(ivory,[[s*14,-3,2,2.43],[s*10,-12,3.12,1.92],[s*4,-16,3.41,1.38],[-s*6,-18,3,.71]])
    if(n===5){
      guard.tube(iris,[[s*14,2,1,4.31],[s*12,-10,1,6.62],[s*2,-19,1.51,5.11],[-s*9,-18.63,1.34,2.12]])
      guard.tube(mint,[[s*14,-3,4,1.94],[s*11,-11,6.5,2.05],[s*3,-19,5.5,2.28],[-s*8,-19,3.71,1.72]])
      guard.dot(gold,[-s*6,-18,3.75],3.27)
    }
  }
}

export function vesper(base:Part,[a,b,c]:Build){
  const body=chest(base,16,1,1.63,.78)
  body.oval(indigo,[0,0,-3],[11.41,9.24,14.36])
  body.oval(lavender,[0,-3.1,4.8],[8,7.3,9.11])
  const back=body.joint('back',[0,8.32,-6])
  back.tube(iris,[[0,-2,3,7.12],[0,0,-3,6.25],[0,-3,-10,.52]])
  const tail=body.joint('tail',[0,-4,-11],(o,f)=>{o.rotation.y+=beat(f,5.24)*.2})
  tail.plate(midnight,[[-4,1],[4,1],[0,-7]],2.38)
  const head=body.joint('head',[0,5,9],(o,f)=>{
    o.rotation.z+=beat(f,2.56)*.086
    o.rotation.y+=.16*impulse(f)
  },[-.82,0,-.1])
  head.oval(indigo,[0,0,0],[14,12.6,12.23])
  head.oval(iris,[0,-5.72,3.3],[9.75,6.53,8.91])
  for(const s of both){
    receiver(head,s,a)
    head.oval(ivory,[s*6,0,9.61],[4.71,3.87,2.45],[0,s*.35,s*.37])
    eye(head.frame([s*5.74,0,11.17],[0,s*.28,0]),s<0?pink:honey,2.83,3.44,'fierce',s)
    head.rod(ivory,[s*2.39,-5.35,11.59],[s*1.7,-8.27,11.33],.98,.13)
    const wing=body.joint(s<0?'handL':'handR',[s*7.34,2,-2],(o,f)=>{
      o.rotation.y+=s*(beat(f,5.24)*.23+impulse(f)*.38)
      o.rotation.z+=s*(beat(f,5.24,pi/2)*.08+.32*impulse(f))
    },[-1.48,0,0])
    wing.plate(midnight,[[0,-5],[s*5,5],[s*16,13],[s*21,12],[s*28,7],[s*32,0],[s*33,-7],[s*26,-4],[s*22,-5],[s*17,-12],[s*11,-7],[s*6,-9],[s*3,-13]],3.64,.79)
    wing.frame([0,0,1.64]).plate(iris,[[0,0],[s*15,11],[s*20,10],[s*27,5],[s*31,-5],[s*25,-3],[s*20,-4],[s*16,-9],[s*11,-5],[s*5,-7]],1.41)
    wing.tube(teal,[[s*5,-7,2.21,1.34],[s*11,-5,2.21,1.16],[s*17,-10,2.36,1.43],[s*22,-4,2.36,1.16],[s*27,-3,2.36,1.6],[s*32,-6,1.81,.71]],.28)
    wing.tube(teal,[[s*5,-7,-1.72,1.24],[s*11,-5,-2.32,1.22],[s*17,-10,-1.76,1.56],[s*22,-4,-2.53,1.22],[s*27,-3,-2.35,1.63],[s*32,-6,-1.74,.71]],.3)
    for(const d of [5,17,26])wing.rod(indigo,[s*15,10,2.7],[s*d,d===17?-9:-3,2.6],1.21,.66,.21)
    claws(wing,s,b)
  }
  buttonNose(head.frame([0,-3.24,12.19]),ink)
  diamond(head.frame([0,6.7,10.33]),teal,1.94,3.63,0)
  if(c)cradle(body,c,a>=3||b>=3)
}
