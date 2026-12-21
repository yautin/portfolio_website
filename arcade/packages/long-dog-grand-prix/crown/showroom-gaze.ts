import * as T from 'three'
import {smooth} from '../../platform/math'
import type {Rider} from './stable'
import {portrait} from './expression'

// Both corneas are painted onto the cheeks in the same skinned draw. Give
// the showroom's private material a second aim, keeping the illustrated
// rims, glints and independently animated lids on their original islands.
const aims=new WeakMap<Rider,[T.Vector2,T.Vector2,T.Vector3]>()
const lens=new T.Vector3(),centre=new T.Vector3(),ray=new T.Vector3(),inverse=new T.Matrix4()

function eyes(rig:Rider){
 const pair=aims.get(rig)
 if(pair)return pair
 const mat=portrait(rig)
 const right=new T.Vector2()
 mat.uniforms.rightGaze={value:right}
 // Ease the painted inward bias at portrait scale. Narrow the iris slightly
 // as it turns, leaving a sliver of white on the trailing side. Bosun has
 // dark, round eyes with no white ring and a wider bridge.
 mat.fragmentShader=mat.fragmentShader
  .replace('uniform vec2 gaze,lids;','uniform vec2 gaze,rightGaze,lids;')
  // Taper partial blinks into the corners without changing the wink timing.
  .replace('(.086+open);','(acting.z>.5?.084*(1.-.45*p.x*p.x)+1.097*open*sqrt(max(0.,1.-.967*p.x*p.x)):.086+open);')
  .replace(/vec2 r=p-gaze[^;]+;/,`
    $&
    if(acting.z>.5){
     vec2 aim=side<0.?gaze:rightGaze;
     r=(p-aim+vec2(side*(cub?.024:.082),.04))*vec2(1.08+.173*abs(aim.x),1.04);
    }`)
 mat.needsUpdate=true
 const result:[T.Vector2,T.Vector2,T.Vector3]=[mat.uniforms.gaze.value,right,mat.uniforms.acting.value]
 aims.set(rig,result)
 return result
}

/** Call after posing and updating world matrices. The head faces local +Y
 * and the UV islands run along X and Z. A lens point in this frame accounts
 * for any roll, lean, deck rotation and lateral movement of the camera. */
export function lookAtCamera(rig:Rider,camera:T.PerspectiveCamera){
 const {Head,EyeL,EyeR}=rig.bones
 const pair=eyes(rig)
 pair[2].z=1
 lens.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse.copy(Head.matrixWorld).invert())
 // Both eyes release together as the head turns away. This also avoids
 // angle wrapping and keeps a still frame independent of the previous pose.
 // The painted corneas sit 2 cm forward of their bones on all seven heads.
 centre.lerpVectors(EyeL.position,EyeR.position,.5)
 centre.y+=.02
 ray.subVectors(lens,centre)
 const distance=ray.length()
 const attention=distance?smooth(-.31,.48,ray.y/distance):0
 // Keep convergence subtle even if a future close-up pushes in very far.
 if(distance<5)lens.copy(centre).addScaledVector(ray.normalize(),5)
 for(let i=0;i<2;i++){
  ray.subVectors(lens,i?EyeR.position:EyeL.position)
  ray.y-=.02
  ray.normalize()
  // Match the slope through centre but give the far eye a shorter travel
  // as it narrows against the muzzle at three-quarter angles.
  const towardNose=i?ray.x<0:ray.x>0
  const reach=towardNose?.257:.397
  const pupil=i?pair[1]:pair[0]
  pupil.set(attention*reach*Math.tanh(.947*ray.x/reach),
    attention*.245*Math.tanh(2.96*ray.z))
 }
}
