import type {Build} from '../content'
import {both,pi,type Part} from './sculpt'
import {beat,buttonNose,cheek,chest,copper,diamond,eye,flat,gold,honey,impulse,ink,ivory,jewel,mint,navy,petrol,pink,ruby,spin,teal,white} from './features'

const sable=0x88472b,fur=0xc1794a,cream=0xfff2d6,ice=0x76dafe,sky=0x498fdf
function fan(back:Part,n:number){
  const lamp=back.joint('tool',[0,6,-2],(o,f)=>{
    o.rotation.z+=beat(f,2.13)*.11+impulse(f)*.27
  },[-1.05,0,0])
  lamp.rod(navy,[0,-7,0],[0,4,0],2.92)
  lamp.joint('attackOrigin',[0,2,5])
  for(let i=-2;i<=2;i++){
    const vane=lamp.joint('ray'+i,[0,0,0],(o,f)=>{
      o.rotation.z+=i*(.035*beat(f,2.54)+impulse(f)*.12)
    },[0,0,i*.54])
    vane.plate(copper,[[-1,4],[-4.52,15.43],[-3.54,18],[0,19],[3.54,18],[4.52,15.43],[1,4]],2.25,.72)
    vane.frame([0,0,1.36]).plate(honey,[[-.47,4],[-3.82,15.44],[-2.91,17],[0,18.24],[2.91,17],[3.82,15.44],[.47,4]],.95,.39,.29)
    vane.oval(gold,[0,12,2.32],[2.3,5.3,.82],undefined,0)
    vane.rod(white,[0,9,2.93],[0,16,2.92],.28,.71,0)
  }
  lamp.ring(petrol,[0,0,0],5.3,1.57)
  jewel(lamp,[0,0,2.19],3.82,mint,navy)
  if(n>=1){
    lamp.rod(gold,[0,15,0],[0,22,0],1.6)
    lamp.dot(teal,[0,21.81,1],3.97)
  }
  if(n>=2)for(const s of both)lamp.dot(teal,[s*14,8,1],3.99)
  if(n>=3){
    for(const j of [-1,0,1]){
      const vane=lamp.joint('tether'+j,[0,0,-1.54],(o,p)=>{
        o.rotation.z+=.19*beat(p,2.6,j*1.4)+.22*impulse(p)
        if(n===5)o.position.y+=2*beat(p,3.28,j)-4.61*impulse(p)
      },[0,0,j*1.21])
      vane.rod(navy,[0,8,0],[0,23,0],1.83)
      vane.oval(teal,[0,19,0],[4.34,7.78,1.92])
      if(n>=4){
        vane.ring(gold,[0,21.26,2.67],4.72,1.18)
        vane.dot(white,[0,22,3.43],1.88)
      }
      if(n===5){
        vane.plate(ivory,[[-2,13],[-9,23],[0,30],[9,23],[2,13]],2.66)
        diamond(vane.frame([0,22,2]),teal,5.42,6.21,1.11)
        diamond(vane.frame([0,22,2]),mint,2.91,3.84,2.18)
      }
    }
  }
}

function coolant(wing:Part,s:number,n:number){
  if(!n)return
  const cold=wing.frame([s*10,2,1],flat)
  cold.oval(sky,[0,0,0],[6,4,2.46])
  cold.dot(mint,[0,0,1.4],3.41)
  if(n>=2){
    cold.rod(petrol,[0,-2,0],[s*6,-7,0],1.82)
    cold.dot(ice,[s*6,-7,0],3.56)
  }
  if(n>=3){
    for(let i=0;i<n-1;i++){
      const fin=cold.joint('fin'+s+'-'+i,[s*i*2,-i*3,0],(o,p)=>{
        o.rotation.z+=s*(beat(p,3.5,i)*.11+impulse(p)*.27)
        if(n===5)o.rotation.x+=.18*beat(p,5.37,i)+.37*impulse(p)
      },[0,0,-s*(.87+.4*i)])
      fin.plate(navy,[[-3,1],[-4,10],[0,16],[3,13],[3,2]],2.41)
      fin.frame([0,0,1.74]).plate(i%2?sky:ice,[[-2,2],[-3,10],[0,14],[2,12],[2,2]],1.1,.28)
      if(n===5)fin.tube(mint,[[0,3,2.36,.83],[0,11,2.52,1.86],[0,18,2.35,.36]],.13)
    }
  }
}

function prism(back:Part,n:number){
  if(!n)return
  if(n>=3){
    back.rod(navy,[0,6,-2],[14,10,-11],3.31)
    back.rod(gold,[8,9,-8],[17,10,-14],2.33)
  }
  const optic=back.joint('prism',n>=3?[16.46,11,-13.41]:[0,8,3],(o,f)=>{
    o.rotation.z+=n===5?spin(f,1.21):beat(f,1.83)*.14
    o.rotation.y+=beat(f,1.81)*.31+impulse(f)*.5
  },flat)
  diamond(optic,ruby,5.97,6.72,0,3.44)
  diamond(optic,pink,2.53,4.41,2.21)
  if(n>=2)optic.ring(honey,[0,0,.54],6.94,1.42)
  if(n>=3){
    optic.plate(navy,[[-11,-6],[0,13],[11,-6]],4)
    optic.frame([0,0,3.71]).plate(ice,[[-8,-4],[0,10],[8,-4]],2)
    optic.frame([0,0,5.24]).plate(mint,[[-8,-4],[0,10],[0,1]],1.03,.23,.16)
    optic.frame([0,0,5.26]).plate(0xad87f4,[[0,1],[0,10],[8,-4]],1.03,.23,.16)
    if(n>=4)for(const s of both)optic.tube(gold,[[s*7,-3,2,2.34],[s*13,-1,3,2.62],[s*17,5,1,.22]])
    if(n===5){
      optic.ring(ivory,[0,0,0],13.55,2)
      for(let i=0;i<3;i++){
        const stone=optic.frame([0,0,0],[0,0,i*2*pi/3])
        jewel(stone,[0,13,2],3.74,[ruby,teal,sky][i])
      }
    }
  }
}

export function helio(base:Part,[a,b,c]:Build){
  const body=chest(base,13,0,1.41,.52)
  body.oval(cream,[0,0,2],[11.44,8.45,17.32])
  const tail=body.joint('tail',[0,-2,-10],(o,p)=>{o.rotation.y+=beat(p,3.31)*.21+impulse(p)*.27})
  tail.tube(sable,[[0,0,3,5.33],[0,0,-7,6.17],[-4,1,-12,6.81],[-14,1,-14,6.54],[-21,3,-19,4.56],[-21,5,-27,.17]])
  tail.tube(ivory,[[0,1,4,5.56],[0,1,-6,6.05],[-5,1,-13,6.95],[-12,2,-14,6.62],[-16,3,-14,2.74]],.33)
  const head=body.joint('head',[0,7,11],(o,p)=>{
    o.rotation.z+=beat(p,2.71)*.12
    o.rotation.x+=impulse(p)*.24
  },[-.84,.12,.08])
  head.oval(cream,[0,0,0],[13.7,11.65,12.54])
  head.tube(fur,[[0,7,-9,4.12],[0,11,-2,3.82],[0,10,6,2.81],[0,6,11.29,.42]],.2)
  for(const s of both){
    head.oval(sable,[s*10.74,7.38,-1.1],[6.12,6.56,4.25],[0,s*.38,-s*.37])
    head.oval(pink,[s*10.74,7.38,1.14],[4.56,5.16,3.41],[0,s*.38,-s*.37],.3)
    head.oval(fur,[s*6,.25,9.26],[5.37,6.24,3.97],[0,s*.39,s*.37],.28)
    eye(head.frame([s*5.87,.12,12.37],[0,s*.32,0]),honey,3.27,4.17)
    cheek(head,[s*8.88,-3.87,9.51],s)
    const wing=body.joint(s<0?'handL':'handR',[s*8,0,0],(o,p)=>{
      o.rotation.z+=s*(beat(p,4.2)*.13+impulse(p)*.27)
      o.rotation.y+=s*beat(p,3)*.13
    })
    const cape=wing.frame([0,0,0],flat)
    cape.plate(copper,[[0,13],[s*5,8],[s*12,5],[s*24,3],[s*16,-5],[s*15,-15],[s*7,-12],[0,-14]],2.84,.74)
    cape.frame([0,0,1.78]).plate(gold,[[0,11],[s*6,7],[s*11,4],[s*22,3],[s*15,-5],[s*14,-13],[s*7,-11],[0,-13]],1.13,.61,.29)
    cape.rod(cream,[0,8,2],[s*22,3,2],2.83,1.85)
    cape.rod(cream,[0,-11,2],[s*14,-14,2],2.71,2.02)
    for(const [x,y] of [[22,3],[14,-14]]){
      cape.dot(pink,[s*x,y,2],2.71)
      for(const i of [-1,0,1])cape.rod(pink,[s*x,y,2],[s*(x+3.16),y+i*2.68,2.14],.89,.71,.38)
    }
    coolant(wing,s,b)
  }
  head.oval(white,[0,-3.77,10.14],[5.63,3.73,3.54],undefined,.28)
  buttonNose(head.frame([0,-2.74,13.67]),ink)
  const back=body.joint('back',[0,7,-6])
  back.rod(petrol,[0,0,0],[0,7,-4],3.65)
  fan(back,a)
  prism(back,c)
}
