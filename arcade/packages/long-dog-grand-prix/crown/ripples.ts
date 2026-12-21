import * as T from 'three'
import {rng} from '../../platform/math'

// A periodic sea state. R and G hold the two slopes, B the swell and A the
// light concentrated by the curved surface. Advection, scale and direction
// are independent for each layer. No remote normal map or per-frame CPU work.
export function seaField(){
 const size=256,mask=size-1,area=size*size
 const at=(x:number,y:number)=>(x&mask)+(y&mask)*size
 const level=new Float32Array(area),light=new Float32Array(area)
 const data=new Uint8Array(4*area)
 const table=Float32Array.from({length:size},(_,i)=>Math.sin(2*Math.PI*i/size))
 const random=rng(67922)
 for(let j=0;j<48;j++){
  const radius=2+Math.pow(j/47,1.57)*17
  const angle=(random()-.5)*Math.PI
  const a=Math.round(radius*Math.sin(angle)*.83),b=Math.round(radius*Math.cos(angle)*1.32)
  const w=1/Math.pow(Math.hypot(a,b),1.12)
  const start=Math.floor(random()*size)
  for(let y=0,k=0;y<size;y++){
   let phase=y*b+start
   for(let x=0;x<size;x++,k++,phase+=a)level[k]+=w*table[phase&mask]
  }
 }
 const encode=(x:number)=>Math.max(0,Math.min(255,Math.round(127.5+127.5*x)))
 for(let y=0,k=0;y<size;y++)for(let x=0;x<size;x++,k++){
  const du=(level[at(x+1,y)]-level[at(x-1,y)])*1.98
  const dv=(level[at(x,y+1)]-level[at(x,y-1)])*1.98
  data[4*k]=encode(du)
  data[4*k+1]=encode(dv)
  data[4*k+2]=encode(level[k]*.444)
  // Refract a parallel beam into the shallow pool. Each sample shares its
  // energy with four neighbours and wraps, including across the tile seam.
  const u=x-du*14,v=y-dv*14,i=Math.floor(u),j=Math.floor(v)
  const r=u-i,s=v-j
  light[at(i,j)]+=(1-r)*(1-s)
  light[at(i+1,j)]+=r*(1-s)
  light[at(i,j+1)]+=(1-r)*s
  light[at(i+1,j+1)]+=r*s
 }
 for(let y=0,k=0;y<size;y++)for(let x=0;x<size;x++,k++){
  const sum=light[k]*4+light[at(x,y+1)]+light[at(x-1,y)]+light[at(x+1,y)]+light[at(x,y-1)]
  data[4*k+3]=Math.min(255,Math.round(sum*8.25))
 }
 return data
}

export function ripples(){
 const map=new T.DataTexture(seaField(),256,256)
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipMapLinearFilter
 map.generateMipmaps=true
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.needsUpdate=true
 return map
}

