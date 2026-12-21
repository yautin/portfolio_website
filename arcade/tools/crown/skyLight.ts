import * as T from 'three'
import {shoreline} from './surf'
import type {Diorama} from './clay'

/** Offline sky-occlusion bake. The same casting at a hedge or beneath an arcade
 * gets different indirect light. Repeated meshes still occupy a single slot in
 * the asset. Only one quantized occlusion sample is stored for each placed vertex.
 * Each hemisphere pass follows the sun down to a height field in light space. */
export function bake(w:Diorama){
 const n=w.spots.reduce((v,i)=>v+w.parts[i.i].positions.length/3,0)
 const faces=w.spots.reduce((v,i)=>v+w.parts[i.i].indices.length,0)
 const coords=new Float32Array(n*3),normals=new Float32Array(n*3),index=new Uint32Array(faces)
 const m=new T.Matrix4(),v=new T.Vector3(),nm=new T.Matrix3(),angle=new T.Euler()
 let k=0,f=0
 for(const spot of w.spots){
  const b=w.parts[spot.i]
  const r=spot.r,rotation=typeof r==='number'?angle.set(0,r,0):angle.set(...r,'YXZ')
  m.makeRotationFromEuler(rotation).scale(v.set(...spot.k)).setPosition(...spot.p)
  nm.getNormalMatrix(m)
  if(spot.t!==4&&spot.t<5)for(const i of b.indices)index[f++]=k+i
  for(let i=0;i<b.positions.length;i+=3){
   v.fromArray(b.positions,i).applyMatrix4(m).toArray(coords,k*3)
   v.fromArray(b.normals,i).applyMatrix3(nm).normalize().toArray(normals,k++*3)
  }
 }
 const size=2048
 const z=new Float32Array(size*size),u=new Float32Array(n),v0=new Float32Array(n)
 const total=new Float32Array(n),occ=new Float32Array(n)
 const rays=process.env.FAST?3:14
 // The final light-space pass is shared by far scenery and the phone tier.
 // One byte per texel transmitted as horizontal deltas. No runtime bake.
 const depth=new Uint8Array(size*size)
 for(let j=0;j<=rays;j++){
  const direct=j===rays
  const scale=size/(direct?638:778)
  const a=(j+.21)*2.4
  const r=Math.sqrt((j+.31)/rays),y=Math.sqrt(1-r*r)
  const nx=Math.sin(a)*r,nz=Math.cos(a)*r
  const dx=direct?-.655/.89:nx/y,dz=direct?.26/.89:nz/y
  z.fill(-500)
  for(let i=0;i<n;i++){
   const offset=i*3,h=coords[offset+1]-19
   u[i]=(coords[offset]-106-h*dx)*scale+size*.5
   v0[i]=(coords[offset+2]+36-h*dz)*scale+size*.5
  }
  for(let i=0;i<f;i+=3){
   const a=index[i],b=index[i+1],c=index[i+2]
   const x=u[a],y=v0[a],bx=u[b]-x,by=v0[b]-y,cx=u[c]-x,cy=v0[c]-y
   const det=bx*cy-by*cx
   if(Math.abs(det)<.09)continue
   const start=Math.max(0,Math.ceil(Math.min(x,u[b],u[c])))
   const end=Math.min(size-1,Math.floor(Math.max(x,u[b],u[c])))
   const low=Math.max(0,Math.ceil(Math.min(y,v0[b],v0[c])))
   const high=Math.min(size-1,Math.floor(Math.max(y,v0[b],v0[c])))
   const ht=coords[3*a+1],ab=coords[3*b+1]-ht,ac=coords[3*c+1]-ht
   for(let iy=low;iy<=high;iy++)for(let ix=start;ix<=end;ix++){
    const p=((ix-x)*cy-(iy-y)*cx)/det,q=((iy-y)*bx-(ix-x)*by)/det
    if(p<0||q<0||p+q>1)continue
    const val=ht+p*ab+q*ac,slot=iy*size+ix
    if(val>z[slot])z[slot]=val
   }
  }
  if(direct){
   let last=0
   for(let k=0;k<depth.length;k++){
    const val=Math.max(0,Math.min(255,Math.round((z[k]+2)*2.5)))
    depth[k]=val-last;last=val
   }
   break
  }
  for(let i=0;i<n;i++){
   const x=Math.round(u[i]+normals[i*3]*.77),v=Math.round(v0[i]+normals[i*3+2]*.77)
   if(x<0||x>=size||v<0||v>=size)continue
   const strength=Math.max(.26,normals[3*i]*nx+normals[3*i+1]*y+normals[3*i+2]*nz+.185)
   total[i]+=strength
   const above=(z[v*size+x]-coords[i*3+1])/y
   if(above>.29)occ[i]+=strength*(.61+.39*Math.min(1,4.5/above))
  }
 }
 const sky=Uint8Array.from(occ,(o,i)=>Math.round(15*Math.min(1,o/(total[i]+.01)))*17)
 return {sky,depth,size,...shoreline(coords,index.subarray(0,f))}
}
