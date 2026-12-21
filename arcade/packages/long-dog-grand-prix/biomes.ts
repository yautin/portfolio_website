import {type Batch,cream,red,lemon,pi} from './vinyl'
import * as T from 'three'
import {rng} from '../platform/math'
export const palette=[
 // Tarmac, kerb, horizon, zenith, water, distant land
 ['#818b99','#19bcc9','#fbe5bb','#4abaf4','#23c6d0','#61af92'],
 ['#bc8d79','#cb334c','#ffe6d3','#85c9ed','#66c2bd','#55ad91'],
 ['#9acee8','#3375dc','#eaffff','#5b95d6','#65bedf','#d9f3ff'],
 ['#474467','#ff4652','#a77aba','#241c56','#326ea1','#534871'],
 ['#d59265','#ff672d','#ffd89b','#4abbef','#42cad2','#c15c3c'],
 ['#5badc3','#4d5fb8','#a3eee7','#386293','#206eab','#9ffaff'],
 ['#b4885a','#ffbe36','#fae89e','#50bdca','#35a797','#40976b'],
 ['#54405a','#ff6b1d','#f99154','#602647','#fd4121','#652d40'],
 ['#eabff9','#854be8','#fff8d7','#69bbfe','#f5eeff','#ffffff'],
 ['#678188','#ffb118','#fed181','#297d9b','#198c99','#555485'],
 ['#ffbe9d','#fa4880','#fff7b7','#80d5fc','#78e7ed','#ffa7c5'],
 ['#79b8ba','#ef3f42','#fff6be','#69c1f9','#20a9e7','#99ce78'],
 ['#a67a65','#fe7828','#ffda99','#ed8d5e','#eea461','#ed6e37'],
 ['#a8a0c4','#eab524','#534c8b','#120e3d','#2a2c67','#554878'],
 ['#375173','#37eceb','#686ad4','#12143f','#25214e','#484184'],
 ['#73ba9c','#ec3159','#ffebbc','#79d7e9','#73ccc3','#7bca9f']
]
export const nocturne=(i:number)=>[3,7,13,14].includes(i)
export function finishMap(id:number){
 // Six metres per repeat. The colour tile carries grain and narrow aggregate
 // seams. The winding and the diffuse response stay on the actual road mesh.
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const g=canvas.getContext('2d')!,r=rng(128+id)
 g.fillStyle='#f5f5f5';g.fillRect(0,0,512,512)
 for(let i=0;i<29000;i++){
  g.fillStyle=r()>.5?'#ffffff94':'#37264d22'
  g.fillRect(r()*512,r()*512,r()*2+.36,r()*3+.3)
 }
 if([1,6,9,11,14].includes(id)){
  for(let j=0;j<8;j++){
   g.fillStyle='#21253744';g.fillRect(0,j*64,512,2)
   g.fillStyle='#fff';g.fillRect(0,j*64+2,512,2)
   for(let k=0;k<4;k++){
    g.fillStyle='#15131a50'
    g.fillRect(k*128+j%2*64,j*64,1.42,64)
   }
  }
 }else if([2,5,13].includes(id)){
  for(let i=0;i<130;i++){
   g.fillStyle='#ffffff88';g.fillRect(r()*512,r()*512,1.37,r()*104)
  }
 }
 const map=new T.CanvasTexture(canvas)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}

export function prop(b:Batch,id:number,r:()=>number,variant:number){
 const f=b.part.bind(b),v=variant%3,h=7+r()*15
 if(id===1||id===12){
  if(v){
   f('tin','#76412d',0,2,0,1.33,11,1.33)
   const leaves=id===1?['#ffbdd5','#ff98bb','#ffdae6']:['#d44622','#ff922c','#ffd54d']
   for(let j=0;j<8;j++){
    const a=pi*j/4
    f('round',leaves[j%3],3.3*Math.sin(a),6+2*Math.sin(a*3),3.3*Math.cos(a),6,5.3,5.3)
   }
   f('round',leaves[1],0,9,0,7)
  }else{
   for(let k=0;k<4;k++){
    const w=9-k*1.1,y=4*k
    f('box',cream,0,y,0,w,4,w)
    for(const m of [-1,1]){
     f('box',red,m*w*.39,y,0,.65,4.4,w*1.01)
     f('box','#294157',0,y+2,m*w*.35,w*1.37,.67,w*.87,.34*m)
    }
   }
   f('cap',lemon,0,17,0,1,6,1)
  }
 }else if(id===2||id===5){
  if(id===2&&v){
   f('tin','#785048',0,1,0,1,7,1)
   for(let j=0;j<4;j++){
    f('cap','#17636e',0,j*2.7+5,0,8-j,8,8-j)
    f('cap',cream,0,j*2.7+5.73,0,6.76-j,6.94,6.76-j)
   }
  }else for(let j=-1;j<2;j++){
   const y=h+Math.cos(j*2)*6
   f('cap',id===5?'#5bdde8':'#7c9acc',j*4,1,0,12,y*2,10,0,0,j*.12)
   f('cap','#edffff',j*4,1+y*.7,0,3.82,y*.63,3.1,0,0,j*.11)
  }
 }else if(id===3||id===14){
  const y=h*(id===14?2.6:1.57)
  const glow=id===3?['#ffc864','#ff795b','#ffbad0']:['#28f7e3','#ff65cc','#aa92ff']
  f('box',id===3?'#402c58':'#212446',0,y*.5-3,0,13,y+6,12)
  for(let j=0;j<y-1;j+=4){
   f('box',glow[v],0,j+.6,0,13.1,id===14?.4:.21,12.18)
   if(id===3)for(let k=-2;k<3;k++)f('box',glow[(k+2)%3],k*2.42,j+2.56,6.11,1.36,1.81,.22)
  }
  if(id===3){
   for(const m of [-1,1]){
    f('round',red,4*m,4,7.13,2.5,3,2.4)
    f('tin',lemon,4*m,4,7.13,2.59,.5,2.59)
   }
  }else f('tin',glow[2],0,y,0,.35,10,.35)
 }else if(id===4||id===7){
  if(v===1&&id===4){
   for(let j=-1;j<2;j++){
    f('loaf','#45914d',j*2.2,j===0?4:5,0,1.67,j===0?12:5,1.57)
    f('loaf','#539f48',j,3,0,2.9,1.5,1.56)
   }
  }else{
   const cols=id===4?['#c25636','#e27b4c','#f2a861']:['#402939','#71383d','#ff582c']
   for(let i=0;i<6;i++)f('tin',cols[i%3],0,i*h*.18-2,0,15-i*1.2,h*.23,13-i,0,i*.6)
   if(id===7)for(let i=0;i<5;i++)f('cap',lemon,2*i-4,h+2,0,2,h*.52,2,.22,0,i*.2-.4)
  }
 }else if(id===8||id===13){
  f('pearl',id===8?cream:lemon,0,9,0,12)
  if(id===13)for(let j=-2;j<=2;j++)f('round','#ee9847',j*2,9+2*Math.cos(j*3),5.36-.29*j*j,2.63,1.93,1.47)
  for(let i=0;i<4;i++)f('ring',[red,lemon,'#45e5b8','#589aff'][i],0,9,0,21-i,21-i,3,id===13?1.21:0)
 }else if(id===9){
  f('tin','#39455e',0,1,0,8,14,8)
  f('ring',lemon,0,8,0,10,10,6)
  f('tin',red,0,8,0,4.5,2.5,4.5,pi/2)
  for(let i=0;i<12;i++){
   const a=i*pi/6
   f('box',lemon,4.77*Math.sin(a),8+4.77*Math.cos(a),0,1.66,2,1.3,0,0,-a)
  }
 }else if(id===10){
  f('cap','#e19647',0,4,0,7,12,7,pi)
  for(let j=0;j<3;j++)f('round',['#69eac0','#fff6e3','#fe7aab'][j],0,10+j*3,0,8-j)
  f('round',red,0,18,0,1.97)
 }else{
  for(let i=0;i<4;i++){
   const color=[lemon,red,'#21a5ee','#47be72'][(v+i)%4]
   f('loaf',color,0,3.38*i,0,7.8,3.41,7.9)
   if(i===3)for(const x of [-2,2])for(const z of [-2,2])f('tin',color,x,12.35,z,2.16,1.09,2.16)
  }
 }
}
