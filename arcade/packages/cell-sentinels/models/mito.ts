import type {Build} from '../content'
import {both,type Part} from './sculpt'
import {beat,buttonNose,cheek,chest,copper,diamond,eye,flat,gold,honey,impulse,ink,ivory,mint,navy,petrol,pink,teal,white} from './features'

const ginger=0xf9aa54,syrup=0xdf7126,bean=0xff8518,sun=0xffb52c,plum=0x892951,rubyBrown=0x88332a
const wells=[[-11,-17],[.5,-21],[13,-19.3],[23.7,-12.9]]

function courier(p:Part,n:number) {
  const chute=p.frame([22,4,1],[-1.37,0,-.18])
  chute.plate(petrol,[[-6,-9],[9,-8],[10,4],[4,8],[-6,5]],4)
  chute.frame([0,0,2.7]).plate(ivory,[[-4,-8],[7,-7],[8,3],[3,6],[-4,4]],1)
  if(n>=2){
    for(const s of both)chute.rod(gold,[s*7,-7,4],[s*7,5,3],1.62,1.66)
    chute.rod(teal,[-4,2,4],[6,2,4],1.45)
  }
  if(n>=3){
    const hatch=chute.joint('advance',[0,-4,3],(o,f)=>{o.rotation.x+=impulse(f)*.75})
    hatch.plate(copper,[[-8,0],[-6,-9],[8,-9],[9,0]],2)
    hatch.oval(gold,[0,-5,1.85],[4.12,3.23,1.67])
    if(n>=4)for(const s of both){
      const vane=chute.frame([s*4,0,5.3],[0,0,-s*.41])
      vane.plate(white,[[0,0],[s*8,2],[s*12,13],[s*2,8]],1.93)
      vane.rod(teal,[0,1,1.2],[s*8,8,1.2],1.24,.73)
    }
    if(n===5){
      const letter=chute.joint('letter',[0,-6,8],(o,f)=>{
        o.position.y+=beat(f,4)*2.82-impulse(f)*8
        o.rotation.z+=beat(f,3)*.18
      })
      letter.plate(white,[[-8,-5],[8,-5],[8,5],[-8,5]],2.5)
      for(const s of both)letter.rod(copper,[0,-2,1.5],[s*7.6,4.4,1.6],.7,.51,0)
      letter.dot(plum,[0,-1,1.76],2.71)
    }
  }
}

function vault(p:Part,n:number){
  const safe=p.frame([20,5,5],[-1.28,0,.15])
  safe.plate(copper,[[-7,-6],[7,-6],[7,7],[-7,7]],4,.92)
  safe.frame([0,0,2.73]).plate(navy,[[-6,-5],[6,-5],[6,6],[-6,6]],2)
  safe.oval(gold,[0,1,4],[4,4,2.26])
  safe.dot(ink,[0,1.3,6.22],1.36)
  safe.rod(ink,[0,1,6.03],[0,-1.42,6.03],.67,1.25,0)
  if(n>=2)for(const s of both){
    safe.rod(gold,[s*7.66,-7,.41],[s*7.66,8,.41],1.95)
    safe.dot(ivory,[s*7.66,7.81,.6],2.65)
  }
  if(n>=3){
    const drawer=safe.joint('drawer',[0,-6,1],(o,f)=>{
      o.position.y-=impulse(f)*2+beat(f,3.41)*.89
      if(f.spent)o.position.y-=3.74
    })
    drawer.plate(petrol,[[-9,-9],[9,-9],[8,3],[-8,3]],4.6)
    drawer.rod(gold,[-8.44,-8.45,3],[8.44,-8.45,3],1.76)
    if(n>=4){
      for(const d of both)drawer.rod(honey,[d*5,-9,3.72],[d*5,-1,3.72],1.38)
      drawer.oval(0xcbe6f7,[0,-3.3,2.58],[3.68,2.81,2.2])
    }
    if(n===5){
      drawer.plate(navy,[[-8,-4],[8,-4],[9,-12],[5,-15],[-5,-15],[-9,-12]],2.64)
      drawer.rod(gold,[-7,-13,1.71],[7,-13,1.71],1.72)
      const dial=safe.joint('dial',[0,1,7],(o,f)=>{o.rotation.z+=beat(f,1.85)*.74+impulse(f)*1.6})
      dial.ring(gold,[0,0,0],8.1,1.63)
      dial.dot(plum,[0,0,0],4.57)
      for(let i=0;i<4;i++)dial.frame([0,0,2],[0,0,i*Math.PI*.5]).rod(ivory,[0,0,0],[0,8,0],1.35,1.51)
      dial.dot(gold,[0,0,3.57],2.27)
    }
  }
}

function pulse(p:Part,n:number){
  const count=n<2?1:n<4?2:3
  const bracket=p.frame([19,6,4],flat)
  bracket.oval(navy,[0,0,0],[9,7,3.5])
  if(n>=3)bracket.ring(0x7155bc,[0,0,2],10.13,2.45)
  for(let i=0;i<count;i++){
    const r=(i-(count-1)*.5)*.84
    const lamp=bracket.joint('Pulse lamp '+i,[0,0,3],(o,f)=>{
      o.rotation.z+=beat(f,2,i)*.084
      if(n===5)o.scale.y+=beat(f,3.3,i)*.14+impulse(f)*.22
    },[0,0,r+.67])
    lamp.rod(teal,[0,0,0],[0,-12,0],2.16)
    lamp.oval(navy,[0,-12,0],[4.52,6,2.3])
    diamond(lamp.frame([0,-12,2.73]),mint,3.44,5.22,0)
    if(n===5){
      lamp.rod(white,[0,-11,3],[0,-20,2.35],1.71,.41,0)
      lamp.ring(0xb1ffff,[0,-12,1.85],5.46,.79)
    }
  }
}

export function mito(base:Part,[a,b,c]:Build){
  const pod=chest(base,8,3,1.2,0)
  const back=pod.joint('back',[0,2,0])
  const tail=pod.joint('tail',[-22,2,5],(o,p)=>{o.rotation.y+=beat(p,3)*.18})
  tail.tube(ginger,[[0,0,0,2.47],[-5,0,-4,2.13],[-10,0,0,1.8],[-9,1,9,1.55],[-4,2,11,.3]])
  const outline:[number,number][]=[
    [-29,-9],[-27,2],[-23,11],[-16,19],[-8,23.5],[1,26.67],[12,26],[21,23],[28,18],
    [31,12],[31.37,6],[29,2],[24,-1],[16,-2],[9,-4],[5,-8],[3,-14],[-2,-20],
    [-7,-23],[-13,-24],[-20,-22],[-25,-18],[-28,-14]
  ]
  for(const [color,y,r,h,round] of [[copper,-4,.93,4,1.71],[ivory,-1,.98,2,1.62],[bean,2,1,4,1.81],[sun,5,.93,4,2.24]]){
    back.frame([0,y,0],flat,[r,r,1]).plate(color,outline,h,round,.68)
  }
  const cockpit=pod.frame([-12,6,10])
  cockpit.oval(copper,[0,0,0],[17.76,7.89,17.58])
  cockpit.ring(ivory,[0,2.61,0],15.82,2.91,flat)
  const head=pod.joint('head',[-11,13,9],(o,f)=>{
    o.rotation.z+=beat(f,2.8)*.071
    o.position.y+=impulse(f)*2.61
  },[-.81,.21,.03])
  head.oval(ginger,[0,0,0],[12.91,12,12.9])
  head.oval(ivory,[0,-3.44,3.52],[12.77,8.25,10.11])
  for(const s of both){
    const ear=head.joint('ear'+s,[s*10,7,-1],(o,f)=>{o.rotation.z+=s*beat(f,5.25)*.12},[0,s*.2,0])
    ear.oval(ginger,[0,0,0],[7.45,7.63,4.75])
    ear.oval(syrup,[0,0,1.35],[6.54,6.31,4.31])
    ear.oval(pink,[0,0,3.17],[5.82,5.73,2.7],undefined,.2)
    eye(head.frame([s*5.21,1.15,11.77]),ink,2.72,2.75,'glad')
    cheek(head,[s*8.2,-1.17,10.61],s,0xff836e)
    const paw=pod.joint(s<0?'handL':'handR',[-10+s*9,13.15,23.81],(o,f)=>{o.position.y+=impulse(f)*2.8})
    paw.oval(ginger,[0,0,0],[3.91,4.32,4.83])
    paw.rod(syrup,[0,3.69,1.74],[0,2.18,4.48],.51,.37,0)
    head.oval(white,[s*.92,-4.2,13.53],[1.1,1.66,.77],undefined,.3)
  }
  buttonNose(head.frame([0,-1.51,13.12]),rubyBrown)
  const tray=back.joint('tool',[0,11,0])
  tray.joint('attackOrigin',[14,4,-14])
  wells.forEach(([x,z],i)=>{
    const port=tray.frame([x,0,z],[-1.39,0,0])
    port.oval(navy,[0,0,0],[6.32,6.32,3.61])
    port.ring(ivory,[0,0,2.26],5.49,1.16)
    if(a){
      port.oval(petrol,[0,0,2.84],[4.97,4.91,2.17])
      port.rod(mint,[-2,0,4.73],[2,0,4.76],.93,.93,.2)
    }else{
      const pearl=port.joint('pearl'+i,[0,0,3.47],(o,f)=>{
        // Collapse the mesh entirely. The recessed well stays visible.
        const filled=i<f.pearls&&!(f.spent&&i===0)
        o.scale.setScalar(filled?1:.0001)
        if(!filled)o.position.z-=2.54
      })
      pearl.dot(gold,[0,0,0],4.96,.55)
      pearl.oval(white,[-1.76,1.71,3.86],[1.31,1.14,1.13],undefined,0)
      if(b>=3&&i===0){
        const ring=port.joint('spent',[0,0,4.35],(o,f)=>{
          if(!f.spent){o.scale.setScalar(.0001);o.position.z-=3.72}
        })
        ring.ring(plum,[0,0,0],3.45,1.53)
        ring.rod(white,[-3.43,3.43,1.18],[3.43,-3.43,1.18],1.17,1.17,.21)
      }
    }
  })
  if(a)courier(back,a)
  else if(b)vault(back,b)
  else if(c)pulse(back,c)
}
