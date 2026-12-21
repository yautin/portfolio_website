import {type Batch,cream,lemon,red,ink,pi} from './vinyl'
import {type Course,mod} from './track'

// Scenery lives in world space. The drift, landing and gate feedback always
// have priority over non-interactive movement on the low and reduced tiers.
export function festival(b:Batch,c:Course,s:number,t:number,low:boolean,reduce:boolean){
 const f=b.part.bind(b),id=c.id
 if(reduce)t=0
 if([0,4,6,8,10,11,13,14,15].includes(id)){
  const swatches=[red,'#08c6d6','#ff9b33']
  for(let j=0;j<(low?2:4);j++){
   const p=c.at(c.length*(j*.248+.118),(j%2?-65:52)+6*Math.sin(t*.22+j))
   b.place(p.x,p.y+27+6*Math.sin(t*.42+j*2)+j*4,p.z,p.angle+t*.052,.054*Math.sin(t+j))
   const col=swatches[j%3]
   if(id===13||id===14){
    f('loaf',ink,0,0,0,7,3.65,4)
    for(const m of [-1,1]){
     f('tin',cream,m*4,0,0,.48,4,.48,0,0,pi/2)
     for(let k=0;k<3;k++)f('box',k%2?'#14dce1':'#87cfff',m*(6.3+k*3),0,0,2.73,5.63,.33,-t*.46)
    }
    f('round',lemon,0,1.85,0,1.38)
   }else{
    const bob=j%2?lemon:col
    for(let k=0;k<10;k++){
     const a=k*pi/5
     f('round',k%2?cream:bob,4.7*Math.sin(a),0,4.7*Math.cos(a),4.5,14,4.5)
    }
    f('round',bob,0,.7,0,12.39,14.5,12.39)
    f('cap',bob,0,-5,0,11.42,8,11.42,pi)
    for(const m of [-1,1])f('tin',ink,m, -9.6,0,.14,3,.14)
    f('loaf','#ad573b',0,-11.4,0,3,2.11,3)
    f('box',cream,0,-10.51,0,3.12,.35,3.12)
   }
  }
 }
 if(id===9){
  for(const island of c.islands){
   const p=c.at(island,0)
   b.place(p.x,p.y+15,p.z,p.angle,-t*.78)
   f('hoop',lemon,0,0,0,9,9,14)
   for(let i=0;i<12;i++){
    const a=i*pi/6
    f('box',lemon,4.75*Math.sin(a),4.75*Math.cos(a),0,1.12,1.54,1.4,0,0,-a)
    if(i%2===0)f('box',lemon,1.98*Math.sin(a),1.98*Math.cos(a),0,.69,4.28,.8,0,0,-a)
   }
   f('tin',red,0,0,0,2.38,1.49,2.38,pi/2)
  }
 }
 if(low||reduce)return
 const snow=id===2||id===5,fire=id===7
 if(snow||fire||id===1||id===12){
  const colors=snow?['#ffffff','#ddf8ff']:fire?[lemon,'#ff7227']:id===1?['#ffeff5','#ff98ac']:['#ffb937','#e64725']
  for(let i=0;i<310;i++){
   const z=(i*73.14)%c.length
   if(mod(z-s+12,c.length)>102)continue
   const phase=mod(i*.716+t*(snow?.19:.35),1)
   const x=Math.sin(i*771)*13+Math.sin(t+i)*2.2
   const p=c.at(z,x)
   b.place(p.x,p.y+12*(fire?phase:1-phase),p.z,i+t)
   const size=(snow?.185:fire?.247:.464)*Math.sin(phase*pi)**.5
   f('small',colors[i%2],0,0,0,size,snow?size:.41*size,snow?size:.65*size,t+i,i,2.1*t)
  }
 }
}
