import * as T from 'three'
import {clamp} from '../../platform/math'
import type {Rider} from './stable'

const faces=new WeakMap<Rider,T.ShaderMaterial>()

// Rest-space measurements of the seven coats. Face centre height, width,
// height and depth radii, then lip height, half width, open jaw length and
// how far the lip corners tuck under the muzzle to clear the inner eyelid.
const shape=[
 [1.605,.589,.501,.464,-.066,.135,.232,.029],
 [1.609,.574,.502,.462,-.045,.131,.232,.039],
 [1.580,.529,.478,.443,-.045,.098,.132,.021],
 [1.568,.537,.475,.433,-.104,.150,.155,0],
 [1.609,.591,.492,.476,-.073,.133,.109,.025],
 [1.595,.592,.515,.451,-.066,.143,.169,.028],
 [1.606,.566,.540,.479,-.093,.165,.221,0]
]

// Only a rig being shown close up needs a portrait program. Keep shared
// meshes immutable, and retain the same program across all its gestures.
export function portrait(rig:Rider){
 const cached=faces.get(rig)
 if(cached)return cached
 const mesh=rig.pilot.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh<T.BufferGeometry,T.ShaderMaterial>
 const mat=mesh.material
 const profile=shape[rig.character]
 mat.uniforms.acting={value:new T.Vector3()}
 mat.uniforms.speech={value:0}
 mat.uniforms.coatShape={value:new T.Vector4().fromArray(profile)}
 mat.uniforms.mouthShape={value:new T.Vector4().fromArray(profile,4)}
 mat.defines.PORTRAIT=1
 mat.needsUpdate=true
 faces.set(rig,mat)
 return mat
}

/** Both weights run from zero to one. They can overlap during a laugh. */
export function expression(rig:Rider,joy:number,surprise:number){
 const cue=portrait(rig).uniforms.acting.value
 cue.x=clamp(joy)
 cue.y=clamp(surprise)
}
