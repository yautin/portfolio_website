import * as T from 'three'
import {smooth} from '../../platform/math'
import type {Rider} from './stable'

const rings=[.073,.11,.125,.124,.115,.117,.112,.103,.088,.067,.045]
const count=14
const knees=new WeakMap<T.Bone,T.Bone[]>()
const down=new T.Vector3(0,0,-1)
const hip=new T.Vector3(),axis=new T.Vector3(),pole=new T.Vector3(),along=new T.Vector3()

/** Match the articulated legs to the posed hips and boots in Saddle space.
 * The upward roll straightens both knees. A lighter foot can tuck farther
 * without moving the planted sole or passing its twist into the thigh. */
export function fitKnees({bones:{Spine,FootL,FootR}}:Rider){
 const joints=knees.get(Spine)
 if(!joints)return
 for(let side=0;side<2;side++){
  const sign=side?1:-1,foot=side?FootR:FootL
  hip.set(sign*.151,.003,.228).multiply(Spine.scale).applyQuaternion(Spine.quaternion).add(Spine.position)
  axis.set(0,-.009,.058).multiply(foot.scale).applyQuaternion(foot.quaternion).add(foot.position).sub(hip)
  const length=axis.length()
  axis.normalize()
  // Aim a little outside the toe and turn partway with the hips.
  pole.set(sign*.45-.71*Spine.quaternion.z,1,0)
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  const flex=smooth(.498,.248,length)
  const depth=Math.min(.036+.127*flex,.485*length)
  const slope=Math.min(3*depth/Math.max(length,.01),1.95*length)
  for(let j=0;j<4;j++){
   const joint=joints[4*side+j],u=j/3
   // Both inner controls lift the centre by 3/4 of their displacement.
   const inside=j===1||j===2
   joint.position.copy(hip).addScaledVector(axis,u*length)
   if(inside)joint.position.addScaledVector(pole,4*depth/3)
   along.copy(axis).addScaledVector(pole,(1-2*u)*slope).normalize()
   joint.quaternion.setFromUnitVectors(down,along)
   joint.scale.setScalar(inside?1+.068*flex:1)
  }
 }
}

/** Refit the two doubled-over driving legs on the solo mesh alone. Its 28
 * existing joints and eight new controls fit in the same 12 × 12 texture. */
export function standUp(mesh:T.SkinnedMesh){
 const {skeleton}=mesh,bones=skeleton.bones
 const spine=bones.findIndex(b=>b.name==='Spine')
 const feet=['FootL','FootR'].map(name=>bones.findIndex(b=>b.name===name))
 const geometry=mesh.geometry.clone()
 const {position,normal,skinIndex,skinWeight,uv1}=geometry.attributes
 const index=geometry.index!.array
 // Seed with vertices blended between pelvis and shoe. Walk the indexed
 // triangles out to the ends, which are rigidly attached to just one bone.
 const marks=new Uint8Array(position.count)
 for(let i=0;i<marks.length;i++){
  if(skinIndex.getX(i)===spine&&skinWeight.getY(i)>0)
   marks[i]=feet.indexOf(skinIndex.getY(i))+1
 }
 let growing=true
 while(growing){
  growing=false
  for(let j=0;j<index.length;j+=3){
   const a=index[j],b=index[j+1],c=index[j+2]
   const label=marks[a]||marks[b]||marks[c]
   if(label&&(!marks[a]||!marks[b]||!marks[c])){
    marks[a]=marks[b]=marks[c]=label
    growing=true
   }
  }
 }
 const legs=[[] as number[],[] as number[]]
 marks.forEach((label,i)=>{if(label)legs[label-1].push(i)})
 if(legs.some(ids=>ids.length<rings.length*count))return
 const faces=new Uint16Array(index.length+12*count*(rings.length-1))
 let cursor=0
 for(const id of index)if(!marks[id])faces[cursor++]=id
 for(const [leg,ids] of legs.entries()){
  const start=bones.length+4*leg
  for(const [row,radius] of rings.entries()){
   // Four cubic weights make each cross section follow one continuous
   // curve. Quantize cumulative weights so the byte sum stays exactly 255.
   const t=row/(rings.length-1)
   const a=Math.round(255*(1-t)**3),b=Math.round(255*t*t*(3-2*t)),c=Math.round(255*t**3)
   const slope=((rings[row+1]??radius)-(rings[row-1]??radius))/.092
   const factor=1/Math.hypot(1,slope)
   for(let n=0;n<count;n++){
    const angle=2*Math.PI*n/count,u=Math.cos(angle),v=-Math.sin(angle)
    const j=row*count+n,k=row*count+(n+1)%count,i=ids[j]
    position.setXYZ(i,radius*u,radius*v,0)
    normal.setXYZ(i,u*factor,v*factor,slope*factor)
    uv1.setY(i,.47*smooth(.47,.081,t)+.27*smooth(.67,.93,t))
    skinIndex.setXYZW(i,start,start+1,start+2,start+3)
    skinWeight.setXYZW(i,a/255,(255-a-b)/255,(b-c)/255,c/255)
    if(row<rings.length-1){
     faces[cursor++]=i
     faces[cursor++]=ids[k]
     faces[cursor++]=ids[j+count]
     faces[cursor++]=ids[j+count]
     faces[cursor++]=ids[k]
     faces[cursor++]=ids[k+count]
    }
   }
  }
 }
 geometry.setIndex(new T.BufferAttribute(faces.subarray(0,cursor),1))
 mesh.geometry=geometry
 // SkeletonUtils shares the original inverse array. Extend the private
 // skeleton with fresh arrays and a local origin for each skin control.
 const joints=Array.from({length:8},(_,i)=>{
  const bone=new T.Bone()
  bone.name='Knee'+(i<4?'L':'R')+(i%4)
  return bone
 })
 bones[spine].parent!.add(...joints)
 knees.set(bones[spine],joints)
 mesh.skeleton=new T.Skeleton([...bones,...joints],[...skeleton.boneInverses,...joints.map(()=>new T.Matrix4())])
 return geometry
}
