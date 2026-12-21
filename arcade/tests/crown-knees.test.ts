import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {SkinnedMesh,Texture,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {cast,machines} from '../packages/long-dog-grand-prix/crown/fleet'
import {decodeModel} from '../packages/long-dog-grand-prix/crown/model-codec'
import {fitKnees} from '../packages/long-dog-grand-prix/crown/showroom-fit'
import {Poses} from '../packages/long-dog-grand-prix/crown/showroom-poses'
import {Rider,Stable} from '../packages/long-dog-grand-prix/crown/stable'

test('standing knees flex over planted shoes without modifying any riding mesh',async()=>{
 const stable=new Stable(),loader=new GLTFLoader()
 stable.coats=new Texture()
 const models=[...machines.map(m=>m.key),...cast.map(n=>n.toLowerCase()),'gliders']
 for(const [i,name] of models.entries()){
  if(i>0&&i<machines.length)continue
  const art=new URL('../../public/arcade/long-dog-grand-prix/crown/'+name+'.glbz',import.meta.url)
  const bytes=Uint8Array.from(gunzipSync(Uint8Array.from(await readFile(art))))
  stable.models[i]=(await loader.parseAsync(decodeModel(bytes.buffer),'')).scene
 }
 const v=new Vector3(),mid=new Vector3(),anchor=new Vector3()
 for(const [i,name] of cast.entries()){
  const rig=new Rider(stable,0,0,false,i)
  const mesh=rig.pilot.getObjectByProperty('isSkinnedMesh',true) as SkinnedMesh
  const source=mesh.geometry,bind=mesh.skeleton.boneInverses,material=mesh.material
  const poses=new Poses(rig,true)
  poses.stand(0,true)
  assert.notEqual(mesh.geometry,source)
  assert.equal(mesh.material,material)
  assert.equal(mesh.skeleton.bones.length,bind.length+8)
  assert.ok(mesh.skeleton.bones.length<=36,name+' bone texture')
  const {skinIndex,skinWeight}=mesh.geometry.attributes
  const {Spine,FootL,FootR}=rig.bones
  const legs=[FootL,FootR].map((foot,j)=>{
   const sign=j?1:-1
   foot.position.set(sign*.22,-.157,.079)
   foot.rotation.set(-.093,-sign*.042,-sign*.125)
   const first=mesh.skeleton.bones.findIndex(b=>b.name==='Knee'+(j?'R':'L')+'0')
   const ids=[]
   for(let k=0;k<skinIndex.count;k++)if(skinIndex.getX(k)===first){
    const sum=skinWeight.getX(k)+skinWeight.getY(k)+skinWeight.getZ(k)+skinWeight.getW(k)
    assert.ok(Math.abs(sum-1)<1e-6)
    ids.push(k)
   }
   assert.equal(ids.length,11*14)
   return {sign,foot,ids,home:foot.position.clone()}
  })
  const sample=(height:number)=>{
   Spine.position.set(0,-.17,height)
   Spine.rotation.set(0,0,0)
   fitKnees(rig)
   rig.pilot.updateMatrixWorld(true)
   return legs.map(({sign,foot,ids,home})=>{
    assert.ok(foot.position.equals(home),name+' planted')
    const ring=(row:number)=>{
     const centre=new Vector3()
     for(let k=0;k<14;k++)centre.addScaledVector(mesh.getVertexPosition(ids[row*14+k],v),1/14)
     return centre
    }
    const hip=ring(0),knee=ring(5),ankle=ring(10)
    for(const id of ids.slice(70,84)){
     const radius=mesh.getVertexPosition(id,v).distanceTo(knee)
     assert.ok(radius>.1&&radius<.13,name+' knee volume')
    }
    foot.localToWorld(anchor.set(0,-.009,.058))
    assert.ok(mesh.localToWorld(v.copy(ankle)).distanceTo(anchor)<1e-6,name+' ankle')
    mid.lerpVectors(hip,ankle,.5)
    return {out:sign*(knee.x-mid.x),forward:mid.z-knee.z}
   })
  }
  const tall=sample(.39),squat=sample(.245)
  for(const [j,knee] of squat.entries()){
   assert.ok(knee.out>tall[j].out+.02&&knee.out<.08,name+' turnout')
   assert.ok(knee.forward>tall[j].forward+.055&&knee.forward<.16,name+' bend')
  }
  assert.deepEqual(sample(.39),tall,name+' return to standing')
  // Exercise the showroom hook as well as the controlled bends above.
  for(const t of [.15,.46,.73,1.5,2.4,3.125]){
   poses.stand(t,false,t)
   rig.pilot.updateMatrixWorld(true)
   for(const {foot,ids} of legs){
    mid.set(0,0,0)
    for(const id of ids.slice(-14))mid.addScaledVector(mesh.getVertexPosition(id,v),1/14)
    foot.localToWorld(anchor.set(0,-.009,.058))
    assert.ok(mesh.localToWorld(mid).distanceTo(anchor)<1e-6,name+' moving ankle')
   }
  }
  poses.dispose()
  const seated=new Rider(stable,0,0,false,i)
  const ridingMesh=seated.pilot.getObjectByProperty('isSkinnedMesh',true) as SkinnedMesh
  assert.equal(ridingMesh.geometry,source)
  assert.equal(ridingMesh.skeleton.bones.length,bind.length)
  assert.ok(ridingMesh.skeleton.bones.every(b=>!b.name.startsWith('Knee')))
  seated.dispose()
 }
 stable.dispose()
})
