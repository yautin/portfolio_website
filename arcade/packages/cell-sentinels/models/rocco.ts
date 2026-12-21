import type {Build} from '../content'
import {both,pi,type Part} from './sculpt'
import {beat,chest,copper,diamond,eye,flat,gold,honey,impulse,ivory,jewel,mint,navy,petrol,spin,teal,white} from './features'

const cobalt=0x2956e4,shadow=0x152568,glaze=0x3d76fd,steel=0x20284a,blue=0x193392

function bolt(p:Part,s:number,a:number,b:number){
  const length=8+(b?7:0)+(b===5?4:0)
  p.rod(navy,[0,0,-2],[0,0,length-4],3.57,3.33)
  p.rod(petrol,[0,0,length-4],[0,0,length+5],4.22,.16)
  p.rod(mint,[-.4,1.14,length-4],[-.4,.16,length+5],3.55,.15,.27)
  if(a>=2){
    for(const d of both){
      const barb=b===5?10.73:7.44
      p.rod(honey,[0,0,length+1],[d*barb,0,length-5],2.77,.31)
    }
  }
  if(b>=2){
    p.rod(navy,[s*2.62,0,-1.5],[s*5.78,0,length-3.41],2.5,2.31)
    p.rod(mint,[s*5.78,0,length-4],[s*6.22,0,length+3.3],2.44,.17)
  }
  if(b>=3){
    const brace=p.frame([s*4.37,1.23,2.13],flat)
    brace.plate(navy,[[0,5],[s*12,1],[s*8,-5],[s*2,-8]],2.76)
    brace.rod(gold,[s*1.48,2.67,1],[s*9.84,.26,1],1.72,1.47)
  }
  if(b>=4){
    for(const d of both)p.rod(ivory,[d*4.66,2,-7],[d*5.42,1,length-7],1.78,1.44)
    p.rod(gold,[-4.81,2,length-8],[4.82,2,length-8],1.53)
  }
  if(b===5){
    const spear=p.joint('Leviathan'+s,[0,0,length-8],(o,f)=>{o.position.z+=impulse(f)*5})
    spear.frame([0,3,0],flat).plate(gold,[[-6,6],[0,3],[6,6],[4,-4],[0,-15],[-4,-4]],3.24)
    spear.frame([0,5,0],flat).plate(teal,[[-3.8,4],[0,1],[3.8,4],[0,-12]],1.35)
  }
}

function cannon(body:Part,s:number,[a,b,c]:Build){
  const base=body.joint(s<0?'handL':'handR',[s*17,10,1.15],(o,f)=>{
    const blast=a<5?impulse(f):Math.max(0,impulse(f))*(s===1?1:.37)
    o.position.z+=beat(f,2.76,s)*.61-blast*4.71
    o.rotation.x-=blast*.18
    if(a===5)o.rotation.y+=s*beat(f,3.41)*.15
  },[-.15,s*.04,0])
  base.oval(blue,[0,-2,0],[8.58,6.33,12.67])
  base.rod(steel,[0,0,-9],[0,0,9],6.41)
  base.rod(ivory,[0,0,-7],[0,0,8],7.22)
  base.ring(honey,[0,0,-6],6.74,1.25)
  base.ring(white,[0,0,7.81],6.71,1.04)
  base.ring(petrol,[0,0,9.09],5.52,1.54)
  base.rod(gold,[0,6.74,-4],[0,6.74,2.54],2.15)
  const muzzle=base.joint(s<0?'tool':'tube',[0,0,9.54],(o,f)=>{o.position.z+=impulse(f)*-1.84})
  if(s<0)muzzle.joint('attackOrigin',[0,0,b?17:11])
  bolt(muzzle,s,a,b)
  if(a>=1){
    const crank=base.joint('crank'+s,c>=3?[s*7.24,7.41,-14.47]:[0,5.4,-11.62],(o,f)=>{
      o.rotation.z+=spin(f,.7)+impulse(f)*1.26
    },flat)
    crank.oval(copper,[0,0,0],[5.79,5.77,2.37])
    crank.ring(honey,[0,0,1.64],4.23,1.71)
    crank.rod(navy,[-4.19,0,3],[4.19,0,3],1.67)
    crank.dot(white,[4,0,3.13],1.87)
  }
  if(a>=3){
    const battery=base.joint('battery'+s,[s*7,1,-3],(o,f)=>{
      o.rotation.y+=s*beat(f,3.5)*.15
      o.position.z-=s<0?impulse(f)*5.84:impulse(f)*3.22
    },[0,s*.18,0])
    battery.rod(navy,[0,0,-7],[0,0,8],4.13)
    battery.rod(honey,[0,0,-1],[0,0,6],4.25)
    battery.rod(teal,[0,0,8],[0,0,15],3.81,.13)
    if(a>=4)for(let i=0;i<5;i++){
      battery.ring(gold,[s*Math.sin(i*pi/4)*3.17,2.67,-7+i*3.36],2.01,.8,[pi/2,0,i%2?pi/2:0],.42)
    }
    if(a===5){
      battery.rod(ivory,[s*6,0,-7],[s*6,0,8],3.98)
      battery.rod(navy,[s*6,0,7],[s*6,0,10],3.98)
      battery.rod(mint,[s*6,0,10],[s*6,0,17],3.84,.15)
      battery.oval(cobalt,[s*4,2,-7],[7.33,6.54,8.24])
      battery.rod(honey,[s*4,7,-9],[s*4,7,-4],1.83)
    }
  }
}

function ballista(back:Part,n:number){
  if(!n)return
  const sight=back.joint('scope',[0,6,-11.32],(o,f)=>{o.rotation.y+=.44*beat(f,2.1)},[-.6,0,0])
  sight.rod(navy,[0,0,-8],[0,0,6],4.45)
  jewel(sight,[0,0,6],3.68)
  if(n>=2){
    sight.rod(gold,[-6,0,-8],[6,0,-8],1.34)
    for(const s of both)sight.oval(ivory,[s*6,0,-7],[2.57,2.82,4.72])
  }
  if(n>=3){
    const mount=back.joint('mount',[0,5,-4],(o,f)=>{
      o.rotation.z+=.32*beat(f,1.83)+.2*impulse(f)
      if(n===5)o.scale.x+=.07*beat(f,2.5)-.27*impulse(f)
    },flat)
    mount.ring(honey,[0,0,0],9.13,2.47)
    mount.rod(petrol,[-15,0,0],[15,0,0],2.14)
    for(const s of both){
      mount.dot(mint,[s*14,0,0],3.56)
      mount.rod(navy,[s*11,0,0],[s*23,11,0],2.39)
      mount.oval(honey,[s*23,11,0],[4.21,4.74,3.47])
      mount.dot(mint,[s*23,11,2.64],2.58)
      if(n>=4){
        mount.rod(honey,[s*15,0,0],[s*23,-12,1.71],2.16)
        mount.rod(white,[s*23,-12,1.71],[0,-5,0],.81)
      }
      if(n===5){
        mount.tube(ivory,[[s*5,1,1,3],[s*17,6,2,4.52],[s*28,1,3,3.83],[s*31,-13,1,.71]])
        mount.tube(teal,[[s*5,1,4,1.62],[s*17,6,6,2.2],[s*28,1,6,1.77],[s*31,-13,1,.71]],.24)
        mount.rod(navy,[s*31,-13,1],[s*28,-17,1],2.76)
        mount.dot(gold,[s*28,-17,1],3.12)
        mount.rod(white,[s*28,-17,1],[0,2,3],.83)
      }
    }
  }
}

export function rocco(base:Part,build:Build) {
  const body=chest(base,12,-2,.69,.61)
  const tail=body.joint('tail',[0,0,-9],(o,f)=>{o.rotation.x+=beat(f,2.22)*.08})
  tail.oval(shadow,[0,0,-5],[13.6,9.74,11.71])
  const back=body.joint('back',[0,11,-5])
  body.oval(shadow,[0,0,0],[21.8,15.2,21.12])
  body.tube(blue,[[0,4,-23,.57],[0,12,-18,1.24],[0,16.73,-8,1.41],[0,16.49,-2,1.26],[0,11.31,6,.59]],.31)
  for(const s of both){
    body.oval(cobalt,[s*7,4,-5],[12.7,13.86,18.46],[.2,s*.05,0])
    body.oval(glaze,[s*6,9,-6],[9.06,9.41,13.75],[.2,s*.1,0],.33)
    body.oval(white,[s*8,17.01,-10],[1.76,1.89,4.1],[.18,-s*.33,0],0)
    for(let i=0;i<3;i++){
      const leg=body.joint('leg'+s+i,[s*15,-4,11-i*11],(o,f)=>{
        o.rotation.y+=s*beat(f,3.2,i)*.085+.18*impulse(f)
        o.position.z+=s*beat(f,14,i)*f.move*3
      },[0,s*(.74+.73*i),0])
      leg.rod(blue,[0,0,0],[0,3,8],3.82,4.65)
      leg.rod(cobalt,[0,3,8],[0,-3,14],4.72,3.53)
      leg.rod(ivory,[0,-1,12],[0,-3,15],3.92,3.63)
      leg.rod(navy,[0,-3,15],[0,-4,18.15],3.56,.73)
    }
    cannon(body,s,build)
  }
  const head=body.joint('head',[0,3,16.4],(o,f)=>{o.rotation.x+=impulse(f)*.24},[-.67,0,0])
  head.oval(blue,[0,-1,0],[15.07,10.1,11.71])
  for(const s of both){
    head.oval(ivory,[s*6,.46,8.73],[5.34,4.42,2.84],[0,s*.31,s*.17])
    eye(head.frame([s*5.76,.43,11.31],[0,s*.11,0]),0x467cd9,3.1,3.15,'fierce',s)
    head.oval(honey,[s*11.11,-2.43,7.29],[1.63,2.65,1.72],[0,s*.5,-s*.31])
  }
  head.oval(cobalt,[0,5,1],[14.7,7.51,11.22])
  const horn=head.frame([0,9,2],[.75,0,0])
  horn.tube(blue,[[0,-2,0,7.54],[0,5,3,5.17],[0,12,4,3.81],[0,16,4,4.89]])
  for(const s of both){
    horn.tube(blue,[[s,15,4,4.78],[s*5.79,20,4,3.67],[s*10.13,27,3,2.67],[s*7.21,38.55,2.6,.28]])
    horn.tube(glaze,[[s*.7,15,8,1.17],[s*5.79,20,7,1.46],[s*10.13,27,5.16,1.06],[s*7.4,37,3.11,.16]],.14)
  }
  if(build[1]>=3){
    back.rod(gold,[0,6,-15],[0,7,-2],2.08)
    for(const s of both)back.rod(teal,[0,7,-9],[s*8,6,-4],2.23)
    diamond(back.frame([0,9.2,-10],flat),mint,3.45,4.12,1.17)
  }
  ballista(back,build[2])
}
