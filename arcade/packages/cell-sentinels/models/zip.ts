import type {Build} from '../content'
import {both,pi,type Part} from './sculpt'
import {beat,buttonNose,chest,copper,eye,flat,gold,impulse,ivory,jewel,mint,navy,petrol,pink,spin,teal,white} from './features'

const chalk=0xfff5f0, orange=0xff7611, smoke=0x4c4b69, butter=0xffd450, blue=0x3d61ce

function exhaust(p:Part,n:number){
  p.rod(navy,[0,0,0],[0,1,-5],2.56,3.6)
  p.ring(gold,[0,1,-5],3.48,1.2)
  p.rod(copper,[0,.31,-4],[0,1,-8],3.52,3.73)
  p.oval(orange,[0,1.61,-9.61],[3.22,2.71,5.27])
  p.oval(gold,[0,2.78,-10.2],[1.82,1.72,4.31],undefined,.21)
  if(n>=2){
    p.ring(copper,[0,-2.47,0],4.21,1.71,flat)
    p.rod(gold,[0,3,-4],[0,8.27,-1],2.63,2.12)
  }
}
function tailFins(body:Part,n:number){
  const tail=body.joint('tail',[0,2,-13],(o,p)=>{
    o.rotation.y+=beat(p,4.2)*(.12+.13*p.move)+impulse(p)*.32
    o.rotation.x+=beat(p,3.31)*.067+impulse(p)*.19
  })
  tail.tube(chalk,[[4,0,5,5.97],[6,1,-2,6.45],[0,2,-7,6.31],[-9,3,-10,6.91],[-14,5,-16,7.32],[-11,6,-21,7.41],[-3,6,-24,6.25],[6,5,-24,4.91],[13,4,-19,.12]])
  tail.tube(orange,[[1,5.89,-24.1,5.94],[3,5.68,-24.1,5.83],[6.43,5.18,-23.92,5.03]],.34)
  tail.tube(orange,[[-2,12.01,-23.62,.15],[2,11.27,-24.45,1.47],[6.5,9.81,-23.54,.72]],0)
  if(n>=3){
    for(const s of both){
      const fan=body.frame([s*13,5,-8],flat)
      fan.plate(copper,[[0,-7],[s*11,-1],[s*14,12],[0,5]],3)
      fan.frame([0,0,2]).plate(orange,[[s,-5],[s*10,0],[s*12,9],[s,4]],1)
      if(n>=4)fan.frame([s*4,0,3.4]).plate(gold,[[s*4,-4],[s*11,4],[s*17,16],[s*13,15],[s,6]],1.24)
    }
  }
  if(n===5){
    const flame=tail.joint('comet',[0,2,-3],(o,f)=>{
      o.scale.z=1+.08*beat(f,11)+impulse(f)*.21
    },flat)
    flame.tube(orange,[[-12,7,8,7],[-7,15,9,9.4],[6,20,9,8.33],[14,25,11,3.2],[15,29,11,.16]])
    flame.tube(gold,[[-17,9,12,3.8],[-8,17,15,6.44],[-2,22,15,4.31],[-1,30,14,.21]])
    flame.tube(ivory,[[-17,10,17,2.86],[-9,16,20,2.81],[-6,21,19,.28]],0)
  }
}

function loom(reel:Part,n:number,coil:boolean){
  for(const s of both){
    if(n>=1){
      const spool=reel.frame(coil?[s*21,-7.81,2.37]:[s*12.27,0,-2.3])
      if(coil)reel.rod(navy,[s*8,-4,1],[s*21,-7.81,2.37],1.77)
      spool.rod(ivory,[0,-5,0],[0,5,0],2.97)
      for(const d of both)spool.dot(copper,[0,d*5,0],3.45)
      if(n>=2){
        spool.ring(teal,[0,0,0],3.81,1.74,flat)
        reel.tube(gold,[[s*11,-5,0,1.08],[s*10,-11,4.63,1.63],[0,-13.4,3.72,1.58]],.44)
      }
    }
    if(n<3)continue
    const panel=reel.joint('loom'+s,[s*10,0,-2.3],(o,f)=>{
      o.rotation.z+=s*(.62*impulse(f)+beat(f,3.1)*.055)
      if(n===5)o.rotation.y+=s*(.15*beat(f,3.73)+.74*impulse(f))
    },[0,0,-s*.24])
    const wide=n>=5?24:17.3
    const high=n>=5?10:7
    for(const d of both){
      panel.rod(petrol,[0,d*high,0],[s*wide,d*high,0],1.76)
      panel.dot(gold,[s*wide,d*high,0],2.69)
      for(let i=1;i<5;i++){
        const t=i/5
        if(d===1)panel.rod(ivory,[s*wide*t,-high,0],[s*wide*t,high,0],.54,.54,0)
        if(d===1)panel.rod(ivory,[0,(t*2-1)*high,0],[s*wide,(t*2-1)*high,0],.54,.54,0)
        if(n>=4)panel.rod(orange,[s*wide*t,d*high,0],[s*wide*t,d*(high+4),0],1.94,.24)
      }
    }
    panel.rod(teal,[s*wide,-high,0],[s*wide,high,0],1.3)
  }
}

function conductor(back:Part,n:number){
  if(!n)return
  for(const s of both){
    back.rod(blue,[s*7,1,-1],[s*14,6,-8],1.82)
    back.dot(gold,[s*14,6,-8],3.57)
    if(n>=2)back.tube(mint,[[s*6,0,7,1.78],[s*18,3,2,1.59],[s*14,6,-8,1.55]])
    if(n>=3){
      const spark=back.frame([s*11,8,0],flat)
      spark.plate(gold,[[0,-4],[s*4,7],[s*11,6],[s*16,18],[s*13,4],[s*18,4],[s*12,-7]],2.1)
      if(n>=4){
        spark.rod(blue,[s*6,1,1],[s*13,4,1],3.87)
        spark.dot(mint,[s*13,4,1.8],3.17)
      }
    }
  }
  if(n===5){
    const coil=back.joint('conductor',[0,11,0],(o,f)=>{o.rotation.z=spin(f,1.75)+impulse(f)*1.5},flat)
    coil.ring(blue,[0,0,0],16.2,2.95)
    coil.ring(mint,[0,0,2],16.37,1.51)
    for(const s of both)coil.frame([0,0,4],[0,0,pi/2*s]).plate(gold,[[0,23],[-9,12],[-1,13],[-4,8],[9,19],[1,18]],1.5)
  }
}

export function zip(base:Part,[a,b,c]:Build){
  const body=chest(base,9,-1,.83,1.61)
  body.oval(chalk,[0,1,1],[11.1,8.61,19.3])
  tailFins(body,a)
  for(const s of both){
    const paw=body.joint(s<0?'handL':'handR',[s*7.3,0,8],(o,f)=>{
      o.position.z+=s*(beat(f,19)*f.move*5.8+impulse(f)*3)
    },[0,s*.11,0])
    paw.rod(chalk,[0,0,0],[s*4.77,-3,11+s*5],4.21,3.98)
    paw.oval(petrol,[s*4.91,-3,11+s*5],[4.56,4.55,2.69])
    paw.oval(chalk,[s*5.3,-3.54,14+s*5],[4.44,3.21,4.75])
    const skate=body.joint('skate'+s,[s*15.76,-2.31,-8.8],(o,f)=>{
      o.position.z+=s*beat(f,19,pi)*f.move*4.91
      o.rotation.z+=impulse(f)*.21*s
    },[.16,-s*.47,0])
    skate.rod(chalk,[-s*6.2,2,1.61],[0,.7,1.51],4.2)
    skate.oval(white,[0,.61,1.51],[5.53,4.67,7.67])
    skate.oval(orange,[0,-.37,-3],[6.64,5.92,7.87])
    skate.rod(copper,[s*4.16,.27,2.63],[s*4.52,-1.27,-8.6],1.83)
    for(const d of both){
      skate.oval(navy,[s*5.73,-2.78,-3.2+3.52*d],[2.69,3.16,3.12])
      skate.oval(ivory,[s*7.4,-2.04,-3.2+3.52*d],[1.38,1.85,1.77],undefined,.33)
    }
    if(a)exhaust(skate.frame([0,2,-7]),a)
    if(a>=2){
      const turn=paw.frame([s*5,-1,11+s*5],flat)
      turn.rod(orange,[0,0,0],[s*3,-5,1.16],2.42,2.73)
      turn.dot(gold,[s*3,-5,1.16],2.73)
    }
  }
  const head=body.joint('head',[0,4.75,12],(o,f)=>{o.rotation.x-=impulse(f)*.18},[-.72,.13,-.07])
  head.oval(chalk,[0,0,0],[13,12.6,12.3])
  for(const s of both){
    head.oval(chalk,[s*9.67,6,.34],[4.67,4.72,3.34])
    head.oval(pink,[s*10.1,6.83,2.03],[2.88,2.57,2.29])
    head.oval(smoke,[s*6.25,-.19,9.93],[5.35,4.38,2.31],[0,.4*s,.16*s],.42)
    eye(head.frame([s*5.86,.21,11.74],[0,s*.36,0]),teal,2.53,3.61,'fierce',s)
    head.oval(white,[s*2.45,-3.35,11.24],[4.16,3.13,3.42],undefined,.27)
    const goggle=head.frame([s*6,9.67,6.44],[-.68,s*.26,s*.22])
    goggle.oval(copper,[0,0,0],[6.24,6.13,3.9])
    goggle.ring(ivory,[0,0,2.88],5.2,.91)
    goggle.oval(orange,[0,0,3.47],[4.91,4.71,2.56])
    goggle.oval(butter,[-1.44,1.21,5.33],[1.74,1.45,1.03],undefined,0)
    goggle.dot(white,[-1.5,1.23,6.05],.87,0)
  }
  buttonNose(head.frame([0,-2.84,14.3]))
  const back=body.joint('back',[0,8,-7])
  back.oval(petrol,[0,0,0],[13,4.57,11.76])
  const reel=back.joint('tool',[0,4,0],(o,f)=>{o.rotation.x+=.21*impulse(f)},flat)
  jewel(reel,[0,0,0],8.33,0x1dbbaa,ivory)
  for(const d of [-1,0,1]){
    const x=d*3.57
    for(const r of [0,pi*.5])reel.frame([0,0,0],[0,0,r])
      .tube(mint,[[x,-6.51,8.68,.61],[x*.9,0,10.84-d*d*.63,.62],[x,6.51,8.68,.61]],0)
  }
  reel.joint('attackOrigin',[0,0,10.5])
  loom(reel,b,c>=3)
  conductor(back,c)
}
