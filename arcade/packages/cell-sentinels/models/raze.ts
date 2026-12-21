import type {Build} from '../content'
import {both,pi,type Part} from './sculpt'
import {beat,buttonNose,chest,diamond,eye,flat,gold,honey,impulse,ink,ivory,jewel,mint,navy,petrol,pink,ruby,spin,teal,white} from './features'

const flame=0xf33c35, vermilion=0xb72238, fur=0xffcb83, glacier=0x22e7f8
function blade(p:Part,s:number,tier:number){
  p.rod(navy,[0,0,-1],[s*4,-2,0],2.26)
  const arc=p.frame([s*4.3,-3.6,0],[0,0,s*.07])
  arc.plate(petrol,[[0,14],[s*6,11],[s*9,6],[s*10,0],[s*9,-6],[s*5,-10],[s,-12.3],[-s*5,-12.7],[-s*10,-10.5],[-s*13,-6.3],[-s*9,-7],[-s*4,-7],[-s,-6],[s*2,-3],[s*3,2],[s*2,9]],2.7)
  arc.frame([0,0,1.92]).plate(glacier,[[s,12],[s*5,10],[s*8,5],[s*9,0],[s*8,-5],[s*4,-9],[0,-11.5],[-s*4,-11.9],[-s*9,-10.1],[-s*11,-7.4],[-s*5,-8],[-s,-7.4],[s*3,-3],[s*4,3]],.9,.32,.22)
  arc.tube(white,[[s*5,8,2.8,.2],[s*7,1,2.9,1.1],[s*5,-5,2.8,.62],[0,-9.52,2.8,.21]],0)
  if(tier>=2){
    p.dot(honey,[s*3,0,2.2],3.14)
    p.rod(white,[s*5,1,2],[s*8,4.47,2],1.52,.2)
  }
  if(tier>=4){
    arc.tube(ruby,[[s*3,6,0,2.81],[s*11,5,0,2.61],[s*16,-2,0,.2]])
    arc.tube(gold,[[s*6,-6,.66,1.99],[s*10,-10,0,1.55],[s*13,-15,0,.2]])
  }
  if(tier===5){
    const second=arc.joint('eclipse'+s,[s*6.92,0,-1.64],(o,p)=>{
      o.rotation.z+=s*.31*impulse(p)
    })
    second.tube(mint,[[0,17,0,.26],[s*6,9,0,2.74],[s*7.52,-1,0,2.86],[s*3,-9,0,2.43],[-s*6,-17,0,.2]])
    second.tube(white,[[s*6,9,2,.14],[s*7.52,-1,2.37,1], [s*3,-9,2,.14]],0)
  }
}
function wheel(p:Part,s:number,n:number){
  const disc=p.joint('edge'+s,[s*16,6,-5],(o,f)=>{
    o.rotation.z+=s*(spin(f,n===5?5:1.1)+impulse(f)*1.84)
  },flat)
  disc.oval(navy,[0,0,0],[6,6,2.5])
  for(let i=0;i<(n>=3?4:2);i++){
    const tip=disc.frame([0,0,.71],[0,0,i*(n>=3?pi/2:pi)])
    tip.plate(teal,[[-4,2],[0,4],[4,4],[5,8],[1,11],[2,8],[-3,7]],1.43)
    if(n>=4)tip.rod(white,[2,9,1],[5,13,1],1.55,.36)
    if(n===5)tip.frame([0,0,1.71]).plate(gold,[[2,9],[8,6],[11,9],[12,14],[9,12],[4,13]],1.32)
  }
  disc.dot(honey,[0,0,2.32],3.31)
  if(n===5)disc.ring(glacier,[0,0,2.82],11.72,1.7)
}

function rescue(back:Part,n:number,rotors:boolean) {
  if(!n)return
  const spool=back.frame([0,2,-4],flat)
  spool.oval(navy,[0,0,0],[8.32,8.25,3.72])
  spool.ring(white,[0,0,1.2],6.46,2.68)
  for(const d of both)spool.oval(flame,[0,6*d,1.83],[2.3,2.78,3.74])
  if(n>=2){
    for(const s of both){
      const spread=rotors?23.72:19.75, height=rotors?-14.24:13.46
      spool.tube(honey,[[s*4,0,2,1.16],[s*13,0,2,1.42],[s*spread,height*.56,1,1.41],[s*spread,height,1,1.29]])
      spool.dot(mint,[s*spread,height,1],3.81)
    }
  }
  if(n>=3)for(const s of both){
    const arm=back.joint('sling'+s,[s*6,1,-3],(o,p)=>{
      o.rotation.z+=s*impulse(p)*.27
      if(n===5)o.rotation.y+=s*(.21*beat(p,3.13)+.61*impulse(p))
    },flat)
    arm.rod(navy,[s*5,0,1],[s*18,7,1],2.28)
    arm.tube(white,[[s*13,2,2,3],[s*21,3,2,4.12],[s*23,10,2,3.4],[s*20,14,1,.31]])
    if(n>=4){
      arm.tube(teal,[[s*15,6,1,2.71],[s*16,11,1,3.38],[s*12,19,1,.12]])
      arm.dot(gold,[s*21,2,3.2],3.21)
    }
    if(n===5){
      arm.plate(white,[[s*4,1],[s*18,-2],[s*23,4],[s*23,14],[s*13,22],[s*2,14]],3.3,.72)
      arm.frame([0,0,2.15]).plate(teal,[[s*5,3],[s*17,0],[s*21,5],[s*21,13],[s*13,19],[s*4,13]],1.3)
      arm.frame([s*12,8,4]).plate(white,[[-5,-2],[-2,-2],[-2,-5],[2,-5],[2,-2],[5,-2],[5,2],[2,2],[2,5],[-2,5],[-2,2],[-5,2]],1.2)
    }
  }
}

export function raze(base:Part,[a,b,c]:Build){
  const body=chest(base,10,-3,.9,1.57)
  body.oval(vermilion,[0,0,-2],[13,10.42,16.2])
  body.oval(flame,[0,2,0],[11.87,10.35,16.4])
  const tail=body.joint('tail',[0,1,-11],(o,f)=>{o.rotation.y+=beat(f,3.8)*.22+impulse(f)*.44})
  tail.tube(flame,[[0,0,0,6],[2,3,-7,6.6],[0,7,-12,4.04],[-4,8,-17,2.64]])
  tail.tube(ink,[[-2,7,-14,3.78],[-5,9,-17,3.94],[-8.51,12,-21,.13]])
  const head=body.joint('head',[0,9,9],(o,f)=>{
    o.position.z+=impulse(f)*3.26
    o.rotation.x+=impulse(f)*.19
  },[-.79,0,-.06])
  head.oval(flame,[0,0,0],[16.87,14,14.74])
  head.oval(ivory,[0,-6.24,2.32],[14.61,8.46,12.46])
  for(const s of both){
    const heel=body.joint('hind'+s,[s*6.41,-1,-10],(o,p)=>{
      o.rotation.y+=s*.14*beat(p,3.3)+.39*impulse(p)
      o.position.z+=s*beat(p,17)*p.move*4.15
    })
    heel.rod(flame,[0,0,0],[s*3.46,-3.68,-6.88],4.71,3.63)
    heel.oval(fur,[s*4.17,-5,-8],[3.76,3.36,4.78],[.12,-s*.47,0])
    heel.oval(ruby,[s*4.21,-4.3,-11.74],[2.14,1.98,1.56],undefined,.33)
    const ear=head.joint('ear'+s,[s*10,6,-1],(o,f)=>{o.rotation.x+=.14*beat(f,3,s)+.24*impulse(f)},[-.27,0,-s*.31])
    ear.tube(ink,[[0,0,0,8.24],[0,6,0,6.55],[s*2,15,0,.65]])
    ear.tube(fur,[[0,.22,2.4,6.71],[0,4.72,3,5.13],[s*2,13,.8,.23]],.44)
    ear.tube(ink,[[s,11,0,2.43],[s*4,17,-1,2.58],[s*8,20,-3,.13]])
    ear.tube(ink,[[s,12,0,2.11],[s*2,17,-2,1.66],[s,22,-2,.13]])
    head.tube(fur,[[s*10,-4,3,5.47],[s*15,-4.31,5,4.55],[s*19.76,-.44,6.72,.13]])
    for(const d of [0,1])head.rod(ink,[s*11.31,-5.55-2*d,10.17],[s*14.13,-4.75-2*d,8.44],.76,.64,0)
    head.oval(white,[s*7,0,10.84],[5.52,4.26,2.77],[0,s*.28,s*.13],.51)
    eye(head.frame([s*6.44,0,13.04],[0,s*.2,0]),teal,3.51,3.75,'fierce',s)
    head.rod(mint,[0,9.7,10.97],[s*5.63,6.25,11.87],1.48,1.21)
    const paw=body.joint(s<0?'handL':'handR',[s*11,0,6],(o,f)=>{
      o.rotation.y-=s*impulse(f)*.61
      o.position.z+=impulse(f)*5+beat(f,17,s)*f.move*2
      o.position.y+=impulse(f)*4
    })
    paw.rod(flame,[0,0,0],[s*7,2,10],5.6,5.36)
    paw.oval(petrol,[s*7,2,10],[6.54,6.46,5.81],[0,s*.36,0])
    paw.oval(ivory,[s*8,2.45,12],[6.13,6.1,3],[0,s*.36,0])
    if(s<0||a){
      const weapon=paw.joint(s<0?'tool':'secondBlade',[s*9.6,4,14],(o,f)=>{
        o.rotation.z+=s*impulse(f)*.95
      },[-1.12,0,s*.38])
      blade(weapon,s,a)
      if(s<0)weapon.joint('attackOrigin',[s*8,-7,0])
    }else{
      const pad=paw.frame([s*10,3,16],[-.94,0,-.19])
      pad.dot(ivory,[0,0,0],5.67)
      pad.oval(ruby,[0,0,4.36],[3.4,2.66,1.8])
      for(const x of [-1,0,1]){
        pad.dot(ivory,[x*4,4.84-Math.abs(x),0],2.41)
        pad.dot(pink,[x*4,5.1-Math.abs(x),2.02],1.63)
      }
    }
  }
  buttonNose(head.frame([0,-4.76,14.5]))
  const back=body.joint('back',[0,10,-6])
  if(a>=3){
    for(const s of both){
      back.tube(navy,[[s*7,0,7,3.73],[s*10,1,0,4.31],[s*15,2,-10,2.78],[s*15,5,-20,.21]])
      back.rod(honey,[s*12,3,-5],[s*15,4,-16],1.93,.47)
      diamond(back.frame([s*9,3,0],flat),gold,2.91,4.79,1.26)
    }
    jewel(back.frame([0,4,-4],flat),[0,0,0],3.38,glacier)
  }
  rescue(back,b,c>=3)
  if(c>=1)wheel(back,-1,c)
  if(c>=2)wheel(back,1,c)
}
