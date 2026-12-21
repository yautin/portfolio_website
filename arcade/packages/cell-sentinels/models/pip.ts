import type {Build} from '../content'
import {both,pi,type Part} from './sculpt'
import {beat,chest,copper,eye,gold,honey,impulse,ink,ivory,jewel,mint,navy,petrol,star,teal,toe,white} from './features'

const chestnut=0x803a23,cocoa=0x593033,caramel=0xb86635,tan=0xd18c55
const sky=0x6edaff,violet=0x7254d6,rose=0xe64a61

function owlet(back:Part,s:number){
  const owl=back.joint('satellite'+s,[s*25.6,8,-12],(o,f)=>{
    o.position.x+=beat(f,2.1)*4
    o.position.y+=beat(f,3.6,s)*2
    o.position.z+=s*beat(f,2.1,pi*.5)*7+impulse(f)*4.12
    o.rotation.z+=s*beat(f,3.2)*.19
  },[-.97,0,.21*s])
  owl.oval(teal,[0,0,0],[8.11,8.67,6.26])
  for(const d of both){
    owl.rod(petrol,[d*4,3,0],[d*7,9,-.4],3,.17)
    owl.oval(white,[d*3,1,4],[3.87,4.45,3])
    owl.oval(ink,[d*3,1,6.67],[1.97,2.79,1.65],undefined,0)
    owl.dot(white,[d*3-.61,2,8.13],.86,0)
    owl.oval(petrol,[d*8,0,0],[2.17,4.37,1.9],[0,0,d*.54])
  }
  owl.rod(gold,[0,-1,6],[0,-3.73,7],1.68,.27)
}

function memory(back:Part,n:number,satellites:boolean){
  if(!n)return
  const bookmark=back.frame(satellites?[-21,9,8]:[-15,8,-7],[-1.1,0,.25])
  bookmark.plate(violet,[[-3,4],[3,4],[3,-6],[0,-4],[-3,-6]],2.7)
  star(bookmark.frame([0,1,1.72]),gold,4,2.34)
  if(n>=2){
    const quill=bookmark.frame([-3,5,0],[0,0,satellites?1.28:.45])
    quill.oval(sky,[0,3,0],[4.41,8.14,1.83])
    quill.rod(white,[0,-3,1.42],[0,8,1.42],.62,.24,0)
  }
  if(n>=3){
    for(const s of both){
      const fan=back.joint('Recall fan'+s,[s*5,6,-4],(o,f)=>{
        o.rotation.z+=s*(.38*impulse(f)+beat(f,2.23)*.07)
        if(n===5)o.rotation.x+=.16*beat(f,3.42,s)+.37*impulse(f)
      },[-1.31,0,-s*.31])
      const count=n===5?5:n===4?3:1
      for(let i=0;i<count;i++){
        const quill=fan.frame([0,0,-i*.6],[0,0,-s*(i*.32+.07)])
        quill.oval(violet,[0,10,0],[4.38,11.69,2.4])
        quill.oval(i%2?mint:sky,[0,12,1],[3.51,9.1,2])
        quill.rod(white,[0,3,2.63],[0,18,2.63],.75,.31,0)
        if(n===5)quill.dot(gold,[0,20,1.31],1.96,.41)
      }
      jewel(fan,[0,0,1],3.2,sky)
    }
  }
}
function launcher(wing:Part,a:number,b:number){
  wing.rod(chestnut,[2,1,4],[11.4,6.84,13.91],3.83,3.56)
  wing.dot(caramel,[11.87,7.36,14.16],4.4)
  const fork=wing.joint('tool',[12.32,9.21,9.34],(o,f)=>{
    o.rotation.z+=.31*impulse(f)
    o.position.z+=impulse(f)*2.16
  },[-1.35,.12,-.12])
  fork.rod(ivory,[0,-11,0],[0,3,0],2.28,2.36)
  fork.rod(petrol,[0,-9,0],[0,-2,0],2.72)
  fork.dot(honey,[0,-10.25,0],2.68)
  for(const s of both){
    fork.tube(ivory,[[0,2,0,2.33],[s*6.31,7,0,2.37],[s*7,12.69,0,2.3]])
    fork.dot(honey,[s*7,12.07,0],3.18)
    fork.dot(teal,[s*7,14.28,0],3.19)
    fork.dot(white,[s*7-.91,15.63,2.49],1.02,0)
    if(a>=1){
      fork.rod(petrol,[s*6,8.37,0],[s*10.03,9.42,0],1.56)
      fork.dot(mint,[s*12.34,10.72,.53],3.47)
    }
  }
  fork.joint('attackOrigin',[0,12.2,0])
  if(a>=3){
    fork.rod(honey,[0,3.73,0],[0,14,.23],1.92)
    jewel(fork,[0,16.17,0],3.92,mint,petrol)
    if(a>=4)fork.tube(gold,[[-11,13,-.71,1.42],[-8,20,-.5,1.63],[0,24,-.8,2.03],[8,20,-.5,1.63],[11,13,-.71,1.42]])
  }
  if(b>=2)fork.tube(rose,[[0,-10,0,2.55],[.76,-16,0,2.67],[-6,-16,0,2],[-8,-9,.52,.14]])
}

function sanctuary(wing:Part,s:number,n:number) {
  const shield=wing.frame([s*5.42,6.27,-1.66],[-1,0,-s*.29])
  shield.ring(rose,[0,0,0],7.49,2.76)
  shield.ring(ivory,[0,0,2.33],6.94,1.53)
  if(n>=4)for(const d of both){
    shield.rod(rose,[s*4,d*5,.3],[s*13.32,d*5,.4],2.36,2.6)
    shield.dot(white,[s*14,d*5,.4],3.27)
  }
  if(n===5) {
    const pad=shield.joint('pad'+s,[s*6,0,4],(o,f)=>{o.rotation.y+=s*impulse(f)*.55})
    pad.plate(rose,[[-8,7],[0,11],[8,7],[10,-3],[8,-9],[0,-14],[-8,-9],[-10,-3]],3.3,.81)
    pad.oval(white,[0,0,2.27],[8.17,10.43,3.58])
    for(const r of [0,pi/2])pad.oval(rose,[0,1.17,5.45],[1.79,5.57,1.25],[0,0,r],0)
  }
}

export function pip(base:Part,[a,b,c]:Build){
  const body=chest(base.frame([0,0,0],[0,0,0],[1.1,1.1,1.1]),13,0,1.16,.77)
  body.oval(chestnut,[0,1,0],[16,15.3,16.32])
  body.oval(ivory,[0,-1,7],[13.96,12.63,12.53])
  const tail=body.joint('tail',[0,-5,-9],(o,f)=>{o.rotation.x+=impulse(f)*.21})
  for(let i=-2;i<=2;i++){
    const feather=tail.frame([i*3,0,0],[0,-i*.18,0])
    feather.oval(cocoa,[0,0,-5],[4.21,2.68,10.7])
    feather.oval(ivory,[0,.54,-5.11],[4,2.81,8.18],undefined,.23)
    feather.oval(caramel,[0,2,-3.88],[4.1,2.04,7.14],undefined,.2)
  }
  const head=body.joint('head',[0,8.74,3.22],(o,f)=>{
    o.rotation.z+=.12*beat(f,1.85)-.22*impulse(f)
    o.rotation.x+=.16*impulse(f)
  },[-.74,-.13,.04])
  head.oval(chestnut,[0,0,0],[18.53,16.89,15.27])
  for(const s of [-1,0,1])head.oval(caramel,[s*6,10,-9],[4.61,4.61,5.12],[.56,s*.46,0],.19)
  head.tube(caramel,[[0,8,-4,5.7],[0,15,-4,3.25],[2,20.73,-4,.14]])
  for(const s of both){
    toe(body,honey,[s*8,-9,15],s)
    head.tube(chestnut,[[s*8,6,-1,7.11],[s*14,8,.34,4.77],[s*17,14,0,.14]])
    head.oval(ivory,[s*7,1.21,8.1],[9.6,11.12,6.74],[0,.24*s,.11*s],.21)
    head.tube(caramel,[[s*1,11.51,9,1.72],[s*8,12.33,8.1,2.2],[s*14,9.61,7.46,.48]],.29)
    head.oval(white,[s*7.64,1.42,11.41],[7.81,9.21,4.88],[0,.26*s,.16*s],.32)
    const lens=head.frame([s*7.21,1.33,14.48],[0,.19*s,0])
    eye(lens,teal,5,6.32)
    if(s<0){
      lens.ring(honey,[0,0,.53],8.19,1.33)
      lens.tube(copper,[[-7,1,0,1.41],[-10,-6,0,1.13],[-9,-13,-1,.89],[-8,-15,-3,.31]])
      if(b>=1){
        lens.ring(navy,[0,0,2.55],8.59,1.71)
        lens.ring(mint,[0,0,4.21],8.49,.91)
        lens.oval(sky,[0,0,3.43],[8.1,8.23,2],undefined,1,true)
      }
    }
    const wing=body.joint(s<0?'handL':'handR',[s*14.34,1,0],(o,f)=>{
      const t=impulse(f)
      o.rotation.z+=s*(beat(f,2.71)*.1+t*.43)
      o.position.x+=t*s*2.96
      o.position.y+=t*5
    })
    wing.oval(cocoa,[s*1.77,0,0],[6.4,8.87,10.53],[0,0,-s*.28])
    for(let i=0;i<3;i++)wing.oval(i===0?tan:caramel,[s*(4.2+i),2.27-i*1.7,3.57-i*4.3],[3.56,8.26,4.58],[.3,0,-s*.34],.31)
    if(s>0)launcher(wing,a,b)
    if(a>=2){
      const gel=b>=3?wing.frame([s*2.41,3.82,11.62]):wing
      gel.oval(mint,[s*9.2,4.76,4.4],[4.42,7.36,5.53],[.31,0,-s*.27])
      gel.dot(white,[s*10.24,10.7,6.3],1.77,0)
    }
    if(b>=3)sanctuary(wing,s,b)
  }
  head.oval(ink,[0,-5.32,14.91],[2.91,3.36,1.87],undefined,.21)
  head.oval(rose,[0,-6.65,15.52],[2.06,1.74,1.27],undefined,0)
  head.rod(honey,[0,-2.82,16.61],[0,-6.94,18.56],2.89,.35)
  const back=body.joint('back',[0,7.82,-11])
  for(const s of [-1,0,1])back.oval(caramel,[s*6.86,1.7-1.61*Math.abs(s),0],[6.52,4.36,8.19],[.49,s*.24,0],.24)
  memory(back,c,a===5)
  if(a===5)for(const s of both)owlet(back,s)
}
