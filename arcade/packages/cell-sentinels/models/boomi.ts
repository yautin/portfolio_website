import type {Build} from '../content'
import {both,type Part} from './sculpt'
import {beat,cheek,chest,copper,eye,gold,honey,impulse,ink,ivory,mint,navy,petrol,pink,ruby,teal,white} from './features'

const coral=0xff6e4c,rose=0xe5483b,peach=0xff9f74,haze=0x82edff

function cup(hand:Part,s:number,n:number){
  const launch=hand.joint(s===1?'tool':'cup',[s*8.94,3,4.1],(o,f)=>{
    o.rotation.x+=.24*impulse(f)
    o.position.z-=impulse(f)*2.33
  },[-.81,-s*.09,0])
  launch.rod(navy,[0,0,-6],[0,0,3],6,8.31)
  launch.ring(honey,[0,0,2],7.17,1.74)
  if(n>=1){
    launch.ring(ivory,[0,0,-2],7,1.71)
    launch.ring(ruby,[0,0,6],9.77,2.91)
  }
  if(n>=2){
    for(const d of both)launch.rod(honey,[d*7,0,2],[d*10.38,0,10],2.48,2.72)
    launch.ring(gold,[0,0,9.13],10.66,1.94)
  }
  const bubble=launch.joint(s===1?'attackOrigin':'shell',[0,0,n>=2?11:n>=1?9:6],(o,f)=>{
    o.position.z+=impulse(f)*3.74
    o.scale.multiplyScalar(1+impulse(f)*.14)
  })
  bubble.dot(teal,[0,0,0],8.63)
  bubble.oval(mint,[0,.76,.83],[7.7,7.58,7.84],undefined,.24)
  bubble.oval(white,[-2.91,3.27,7.17],[2.51,1.66,.96],[-.44,-.13,.32],0)
  bubble.dot(white,[2.26,-4.41,6.57],1.24,0)
  if(n>=4){
    for(const d of both){
      launch.rod(petrol,[d*5.71,0,-6],[d*10,1,4],3.12)
      launch.rod(ivory,[d*10,1,4],[d*11,2,12],1.81)
    }
  }
  if(n===5){
    const rim=launch.joint('splitter'+s,[0,0,6],(o,f)=>{o.rotation.z+=impulse(f)*.57})
    rim.ring(honey,[0,0,0],12.16,1.82)
    for(const d of both)rim.tube(coral,[[d*8,-6,3,3.74],[d*13,2,3,3.21],[d*11,9,3,.21]])
  }
}

function soap(back:Part,s:number,n:number) {
  if(!n)return
  const fin=back.joint('foam'+s,[s*11.24,3,-3],(o,f)=>{
    o.rotation.z+=s*(beat(f,4)*.12+impulse(f)*.23)
  },[-1.13,0,-s*.26])
  fin.dot(haze,[s*3,5,0],5.36)
  fin.dot(white,[s*3-1,6.27,4.84],1.54,0)
  if(n>=2){
    fin.tube(teal,[[s*3,1,-1,4.15],[s*10,3,-1,4.79],[s*15,8,-1,.73]])
    fin.dot(white,[s*7,4,1],3.59)
  }
  if(n>=3){
    fin.oval(haze,[s*9,7,2],[7.28,7.8,6.23])
    fin.oval(white,[s*8,9.6,7],[2.7,1.36,1.76],[-.34,0,.47],0)
    fin.dot(mint,[s*3,12,1],4.13)
  }
  if(n>=4){
    for(const d of both)fin.tube(teal,[[s*9,2+d,-3,4.77],[s*17,5+d*5,-1.77,4.1],[s*22,10+d*6,-.88,.21]])
  }
  if(n===5){
    const reef=fin.joint('coral'+s,[s*9,5,-1],(o,f)=>{o.rotation.y+=s*beat(f,4.9)*.38})
    reef.tube(white,[[0,0,0,2.71],[s*7,7,0,3.43],[s*13,8,0,3.71]])
    for(const d of both){
      reef.rod(white,[s*7,7,0],[s*(9+d*5),14,0],2.58)
      reef.dot(haze,[s*(9+d*5),14,0],3.84)
    }
  }
}
function rack(tail:Part,n:number,foam:boolean){
  if(!n)return
  if(n>=3)tail.rod(navy,[-16,4,-9],[16,4,-9],2.35)
  if(n>=4)for(const d of both){
    tail.rod(petrol,[d*7,4,-9],[d*17,7,-14],2.74)
    tail.oval(honey,[d*17,7,-14],[3.92,4.17,5.11],[.11,-d*.48,0])
  }
  const count=n===5?5:n>=3?3:1
  for(let i=0;i<count;i++){
    const angle=(i-(count-1)*.5)*.63
    const spread=n===5?(i-2)*3.2:0
    const mine=tail.joint('mine'+i,[spread,n===5?8.3:4.7,foam?-8.61:n===5?-4.82:0],(o,p)=>{
      o.rotation.x+=beat(p,3.3,i)*.06+impulse(p)*.34
      o.rotation.z-=.21*impulse(p)
      if(n===5)o.position.y+=1.7*beat(p,4.24,i*1.17)
    },[-1.21,0,angle])
    mine.rod(petrol,[0,2,0],[0,14,0],1.96)
    mine.dot(ruby,[0,14,0],5.51)
    mine.dot(white,[-1.54,15,5.06],1.7,0)
    mine.rod(navy,[0,18,0],[0,21,0],1.56)
    mine.dot(gold,[0,21,0],1.87)
    if(n>=2)mine.ring(gold,[0,14,0],5.89,1.76,[-1.22,0,0])
    if(n>=4)for(const d of both)mine.rod(white,[0,9,0],[d*6.13,13.21,0],2.16,.27)
  }
}
export function boomi(base:Part,[a,b,c]:Build){
  const body=chest(base,21,0,1.54,.43)
  const head=body.joint('head',[0,0,0],(o,p)=>{
    o.scale.multiplyScalar(1+impulse(p)*.17)
    o.rotation.z+=beat(p,2.17)*.081
  },[-.76,-.28,-.19])
  head.oval(coral,[0,0,0],[21,21,21.4])
  head.oval(peach,[0,-5,2],[20.37,16.54,20])
  head.oval(ivory,[0,-8,2.12],[19.33,14.12,19.5])
  for(const s of both){
    eye(head.frame([s*8.44,2.71,19.62],[0,s*.29,0]),navy,3.91,4.45,'glad',s)
    cheek(head,[s*11.62,-1,17.92],s,rose)
    for(let i=0;i<3;i++){
      const k=head.frame([0,0,0],[0,0,s*(.34+.53*i)])
      k.rod(honey,[0,17,-5],[0,26,-5],3.84,.36)
      k.dot(rose,[0,25.24,-5],1.03)
      k.dot(gold,[0,18.47,9],2.76,.27)
    }
    head.dot(gold,[s*4.6,12.26,-16.76],2.67,.27)
  }
  head.oval(ink,[0,-1,21.19],[3.62,4.71,2.21])
  head.oval(ruby,[0,-1,22.76],[3.06,3.77,1.31],undefined,0)
  head.ring(0xffad5c,[0,-1,22.81],3.68,1.23)
  head.oval(pink,[0,-2.87,23.4],[1.79,1.41,.58],undefined,0)
  const back=body.joint('back',[0,16,-7])
  body.tube(petrol,[[-17,4,-12,3.4],[-10,15,-12,3.5],[0,21,-3,3.5],[12,17,4,3.4],[18,9,8,3.17]])
  body.tube(teal,[[-16,5,-11,1.22],[-9,16,-11,1.21],[0,23,-2,1.21],[12,19,6,1.21],[18,10,9,1.21]],.21)
  for(const s of both){
    const hand=body.joint(s<0?'handL':'handR',[s*14,1.47,3.67],(o,f)=>{
      o.rotation.y+=s*(beat(f,4)*.17+impulse(f)*.34)
    })
    for(const i of [-1,0,1])hand.oval(i===0?honey:gold,[s*9,0,i*3.84],[9.73,3.76,4.86],[.46,-s*i*.28,0],.42)
    if(s===1||a>=3)cup(hand,s,a)
    soap(back,s,b)
  }
  if(b===5)back.tube(mint,[[-14,5,-9,1.68],[-9,7,-15,2.63],[0,8,-16,2.61],[9,7,-15,2.63],[14,5,-9,1.68]])
  const tail=body.joint('tail',[0,-2,-17],(o,f)=>{o.rotation.y+=.29*beat(f,5.1)})
  for(const s of both)tail.oval(s<0?gold:copper,[s*4,0,-5],[5.47,4.33,9.67],[.26,-s*.48,0])
  rack(tail,c,b>=3)
  if(a>=4)for(const s of both)back.rod(ivory,[s*3,4,-2],[s*8,4,2],2.11,2.66)
}
