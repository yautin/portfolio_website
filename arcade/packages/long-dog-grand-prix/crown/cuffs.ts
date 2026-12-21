import {Quaternion,Vector3,type Bone} from 'three'
import {smooth} from '../../platform/math'

type Bones=Record<string,Bone>
const seams=['L','R'].map(side=>Array.from({length:6},(_,i)=>'Sleeve'+side+i))
const forward=new Vector3(0,1,0)
const toShoulder=new Quaternion()
const reach=new Vector3(),fold=new Vector3(),along=new Vector3()

/**
 * The six cross sections of a sleeve live under Spine. Work in that space
 * so the rig can also be posed off scene. Gloves track the real steering
 * controls independently. Bending the fabric through the elbow keeps a
 * rotated wrist from wringing out the whole forearm.
 */
export function fitSleeves(bones:Bones){
 const {Saddle,Spine,Grip,PawL,PawR}=bones
 if(!bones.SleeveL0)return // mixed cache during an art update
 toShoulder.copy(Spine.quaternion).invert()
 for(let side=0;side<2;side++){
  const names=seams[side],root=bones[names[0]].position
  reach.copy((side?PawR:PawL).position).applyQuaternion(Grip.quaternion).add(Grip.position)
   .sub(Saddle.position).sub(Spine.position).applyQuaternion(toShoulder).sub(root)
  const length=reach.length()
  // The elbow tucks down and out, easing toward straight at full lock.
  // Limit curvature when the two mittens come in for a clap.
  fold.set(side?.71:-.71,-.11,-.82)
  fold.addScaledVector(reach,-fold.dot(reach)/Math.max(.001,length*length))
   .multiplyScalar(Math.min(.108-.071*smooth(.34,.59,length),.78*length*length))
  for(let j=0;j<6;j++){
   const joint=bones[names[j]],u=j*.2
   if(j)joint.position.copy(root).addScaledVector(reach,u).addScaledVector(fold,4*u*(1-u))
   along.copy(reach).addScaledVector(fold,4-8*u).normalize()
   joint.quaternion.setFromUnitVectors(forward,along)
  }
 }
}
