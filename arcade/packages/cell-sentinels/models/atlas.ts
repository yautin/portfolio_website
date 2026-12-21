import type {Build} from '../content'
import {both,pi,type Part} from './sculpt'
import {beat,buttonNose,cheek,chest,diamond,eye,flat,gold,honey,impulse,ink,ivory,jewel,mint,navy,petrol,ruby,spin,teal,white} from './features'

const fern=0x43cb90,sage=0x73e5aa,leaf=0x29896a,jade=0x125b4b
function antler(head:Part,s:number,a:number,signal:boolean){
  const horn=head.joint(s<0?'tool':'radar',[s*7,8.35,-4],(o,f)=>{
    o.rotation.z+=s*(.056*beat(f,2.9)+impulse(f)*.23)
  },[-.78,0,0])
  horn.tube(ivory,[[0,0,0,2.64],[s*5,8,0,2.61],[s*10,12,0,2.49],[s*13,18,0,2.32]])
  horn.tube(ivory,[[s*8,11,0,2.16],[s*4,13,0,2.38],[s*2,18,0,2.25]])
  for(const x of [2,13]){
    horn.dot(honey,[s*x,18,0],3.45)
    horn.dot(gold,[s*x-.7,18.78,1.36],2.39,.27)
    horn.dot(white,[s*x-1.2,19.78,3.17],.84,0)
  }
  horn.dot(jade,[s*2,2.7,0],3.41)
  if(s<0)horn.joint('attackOrigin',[s*7.5,14,0])
  if(a>=1){
    const tip=signal?16.27:8.72
    horn.rod(ivory,[s*8.1,11.76,0],[s*tip,26.27,1.67],2.09)
    horn.dot(honey,[s*tip,26.27,1.67],3.82)
  }
  if(a>=2){
    horn.tube(ivory,[[s*11,13,0,1.89],[s*18,12.6,0,2.15],[s*22,15.61,0,1.92]])
    horn.dot(gold,[s*22,15.61,0],3.23)
  }
  if(a>=3){
    const dish=horn.joint('dish'+s,[s*11,15,3.4],(o,f)=>{
      o.rotation.y+=s*(beat(f,2.44)*.5+impulse(f)*.4)
      o.rotation.x-=.42*impulse(f)
    },[.25,-s*.41,0])
    dish.oval(petrol,[0,0,0],[8.81,8.91,4.37])
    dish.oval(teal,[0,0,1.3],[8.19,8.38,4.25])
    dish.ring(honey,[0,0,2.77],8,1.16)
    dish.rod(ivory,[0,0,3],[0,0,9.54],1.72,1.34)
    dish.dot(gold,[0,0,10],2.58)
    if(a>=4){
      dish.ring(white,[0,0,4.81],9.11,1.18,[.19,0,0])
      for(const d of both)dish.dot(gold,[0,d*9,5],2.2)
    }
    if(a===5){
      const rotor=dish.joint('array'+s,[0,0,6],(o,f)=>{o.rotation.z+=s*(spin(f,2)+impulse(f)*1.2)})
      rotor.ring(navy,[0,0,0],11.63,2.12)
      for(let i=0;i<4;i++){
        const pin=rotor.frame([0,0,0],[0,0,i*pi*.5])
        pin.oval(mint,[0,11.84,1],[4.23,1.47,1.54],undefined,.27)
      }
    }
  }
}
function flags(back:Part,n:number,dishes:boolean){
  if(!n)return
  jewel(back.frame([0,5,-4],flat),[0,0,0],4.37,ruby)
  if(n>=2)for(const s of both){
    const reach=dishes?32:20.41
    back.rod(navy,[s*3,3,-5],[s*reach,4,-5],1.93)
    back.oval(gold,[s*reach,4,-5],[4.18,4.25,7.77],[0,-s*.39,0])
  }
  for(const s of both){
    if(n<(s===-1?3:4))continue
    const flag=back.joint('flag'+s,[s*7,8.35,-4],(o,f)=>{
      o.rotation.z+=s*(beat(f,3)*.1+.41*impulse(f))
      if(n===5)o.rotation.x+=beat(f,4.73,s)*.29+impulse(f)*.34
    },[-1.41,0,-s*.36])
    flag.rod(navy,[0,-4,0],[s*3,20,0],1.52)
    flag.dot(gold,[s*3,20,0],2.71)
    flag.plate(ruby,[[s*3,18],[s*15,17],[s*21,19],[s*17,13],[s*23,8],[s*10,6],[s*2,7]],1.9)
    diamond(flag.frame([s*9,12,0]),white,2.7,4.12,1.5)
    if(n===5){
      flag.frame([0,-4,-2]).plate(gold,[[s*2,9],[s*13,9],[s*20,6],[s*25,-1],[s*13,0],[s,4]],1.61)
      flag.rod(ivory,[s*4,18,1],[s*14,17,1],1.24,1.42,.34)
    }
  }
}

function aurora(body:Part,n:number){
  const scarf=body.joint('scarf',[-9,8,3],(o,f)=>{o.rotation.y+=beat(f,3.54)*.1+impulse(f)*.17})
  scarf.tube(jade,[[0,0,0,3.27],[-7,-1,-6,4.21],[-12,-2,-12,4.13],[-17,0,-14,4.1],[-20,-2,-15,.33]])
  scarf.tube(leaf,[[-1,2,-1,1.12],[-7,2,-6,1.42],[-12,1,-12,1.36],[-17,3,-14,1.31]],.11)
  scarf.rod(gold,[-12.81,-1.83,-12],[-14.36,-1.36,-13.11],4.31,4.21)
  if(!n)return
  scarf.dot(teal,[-18,2.51,-12],6.53)
  scarf.dot(ivory,[-19,8.14,-12],2.81)
  if(n>=2){
    scarf.tube(mint,[[-16,3,-12,3.18],[-21,3,-16,4.51],[-19,3,-22,3.82]])
  }
  if(n>=3)for(const s of both){
    const wave=body.joint('streamer'+s,[s*10,8,-1],(o,f)=>{
      o.rotation.y+=s*.13*beat(f,4.1)+s*impulse(f)*.22
      o.rotation.x+=.1*beat(f,4,s)
      if(n===5)o.rotation.y+=beat(f,4.23,s*.61)*.18
    })
    wave.tube(0x5568cc,[[0,0,0,3.85],[s*6,0,-8,5.12],[s*3,1,-18,4.64],[s*10,4,-27,.21]])
    wave.tube(mint,[[0,3,0,1.42],[s*6,4,-8,2.21],[s*3,5,-18,1.76],[s*10,4,-27,.1]],.27)
    if(n>=4)wave.tube(0xc582fa,[[s*5,1,-6,3.73],[s*14,2,-12,3.52],[s*16,1,-21,.13]])
    if(n===5) {
      wave.tube(teal,[[s*3,0,-16,4.77],[s*7,2,-26,4.42],[0,4,-31,3.41],[-s*5,2,-35,.21]])
      for(let i=0;i<3;i++)diamond(wave.frame([s*(5+i),5,-22-3*i],flat),gold,1.82,2.78,1.21)
    }
  }
}
export function atlas(base:Part,[a,b,c]:Build){
  const body=chest(base.frame([0,0,0],[0,0,0],[1.1,1.1,1.1]),13,-4,.8,.55)
  body.oval(fern,[0,1,-3],[12.25,11,19.3])
  body.oval(sage,[0,4,-4],[11.11,9.21,16.45])
  const back=body.joint('back',[0,10,-4])
  for(const s of both){
    back.oval(ivory,[s*5,1,-4],[2.87,1.74,2.15],[0,0,-s*.29],0)
    back.oval(ivory,[s*6,1,2],[2.17,1.99,2.3],[0,0,-s*.29],0)
    for(const d of both){
      const leg=body.joint(d===1?(s<0?'handL':'handR'):'hind'+s,[s*7.45,-2,d*11.45],(o,f)=>{
        o.rotation.x+=s*beat(f,4.4,d)*.065+impulse(f)*.18
      })
      leg.rod(fern,[0,0,0],[s*2,-4,d*3],4.5,3.12)
      leg.rod(ivory,[s*2,-4,d*3],[s*5,-8,d*8],3.17,2.42)
      leg.oval(ink,[s*5,-9,d*8],[3.35,2.25,3.75])
    }
  }
  const tail=body.joint('tail',[0,2,-18],(o,f)=>{o.rotation.y+=beat(f,5.2)*.32})
  tail.oval(ivory,[0,1.3,-5],[5.26,5.61,7.66],[.61,0,.13])
  tail.oval(sage,[0,4.8,-6],[4.12,3.98,6.51],[.61,0,.13],.3)
  body.ring(jade,[0,6,7],10.9,3.74,[-1.96,0,0])
  aurora(body,c)
  const head=body.joint('head',[0,10.43,15.6],(o,f)=>{
    o.rotation.y+=beat(f,1.3)*.15
    o.rotation.x+=impulse(f)*.28
  },[-.69,0,0])
  head.oval(fern,[0,0,0],[14.3,13.3,13.34])
  head.oval(ivory,[0,-6.31,3.51],[12.7,7.58,10.49])
  for(const s of both){
    head.tube(leaf,[[s*8,3,0,3.4],[s*16,5,-1,5.62],[s*24,10,-3,.12]])
    head.tube(sage,[[s*8,3,.88,3.4],[s*16,5.4,.5,5.04],[s*24,10,-3,.12]],.27)
    head.tube(ivory,[[s*12,3.5,3,1.47],[s*16,5,3.5,3.36],[s*21,8,.58,.23]],.18)
    head.oval(white,[s*6.16,-.38,10],[4.3,4.66,3.24],[0,.38*s,0],.32)
    eye(head.frame([s*5.88,.1,12.16],[0,.38*s,0]),honey,3.19,4.01)
    cheek(head,[s*8.74,-3.71,9.13],s)
    head.dot(ivory,[s*3.96,6.77,10.32],1.7,0)
    antler(head,s,a,b>=3)
  }
  head.dot(ivory,[0,8.72,9.4],2.28,0)
  buttonNose(head.frame([0,-4.26,13.62]))
  flags(back,b,a>=3)
}
