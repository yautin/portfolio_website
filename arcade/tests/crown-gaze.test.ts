import {after,before,test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {cast,machines,signature} from '../packages/long-dog-grand-prix/crown/fleet'
import {decodeModel} from '../packages/long-dog-grand-prix/crown/model-codec'
import {lookAtCamera} from '../packages/long-dog-grand-prix/crown/showroom-gaze'
import {Poses} from '../packages/long-dog-grand-prix/crown/showroom-poses'
import {Rider,Stable} from '../packages/long-dog-grand-prix/crown/stable'

const assets=new Stable()
before(async()=>{
 const files=[...machines.map(m=>m.key),...cast.map(n=>n.toLowerCase()),'gliders']
 assets.coats=new T.Texture()
 assets.models=await Promise.all(files.map(async name=>{
  const bytes=await readFile(new URL('../../public/arcade/long-dog-grand-prix/crown/'+name+'.glbz',import.meta.url))
  const glb=decodeModel(Uint8Array.from(gunzipSync(bytes)).buffer)
  return (await new GLTFLoader().parseAsync(glb,'')).scene
 }))
})
after(()=>assets.dispose())

function skin(rig:Rider){
 return rig.pilot.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh<T.BufferGeometry,T.ShaderMaterial>
}
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-10,a+' ≠ '+b)

test('each standing driver aims both painted eyes at a moving lens without disturbing the gesture',()=>{
 const dolly=new T.Group(),camera=new T.PerspectiveCamera(17)
 dolly.position.set(-2,1,3)
 dolly.rotation.set(.12,-.4,.1)
 dolly.add(camera)
 for(const [i,name] of cast.entries()){
  const rig=new Rider(assets,signature[i])
  const pose=new Poses(rig,true)
  pose.stand(.39,false)
  const {Head,EyeL,EyeR}=rig.bones
  Head.updateWorldMatrix(true,false)
  const centre=EyeL.position.clone().lerp(EyeR.position,.5)
  centre.y+=.02
  const mat=skin(rig).material
  const head=Head.quaternion.clone(),lids=mat.uniforms.lids.value.clone()
  const move=(x:number,y:number,z:number)=>{
   const point=new T.Vector3(x,y,z).add(centre).applyMatrix4(Head.matrixWorld)
   camera.position.copy(dolly.worldToLocal(point))
   camera.updateWorldMatrix(true,false)
   lookAtCamera(rig,camera)
   const {gaze,rightGaze}=mat.uniforms
   return [gaze.value.clone(),rightGaze.value.clone()] as T.Vector2[]
  }
  const [left,right]=move(0,10,0)
  near(left.x,-right.x)
  near(left.y,0)
  assert.ok(left.x>0&&left.x<.03,name)
  assert.ok(move(0,.5,0)[0].x<.06,name)
  const version=mat.version
  const [far,close]=move(6,8,2)
  const opposite=move(-6,8,-2)
  near(far.x,-opposite[1].x)
  near(close.x,-opposite[0].x)
  assert.ok(far.x>.2&&close.x>far.x&&close.x<.4,name)
  assert.ok(far.y>.1&&close.y>.1&&opposite.every(p=>p.y<-.1),name)
  assert.ok(Head.quaternion.equals(head)&&mat.uniforms.lids.value.equals(lids),name)
  assert.equal(mat.version,version)
  assert.match(mat.fragmentShader,/side<0\.\?gaze:rightGaze/)
  assert.match(mat.fragmentShader,/side<0\.\?lids.x:lids.y/)
  const race=new Rider(assets,signature[i])
  assert.doesNotMatch(skin(race).material.fragmentShader,/rightGaze/)
  race.dispose()
  pose.dispose()
 }
})

test('reduced-motion kart and glider previews ease back to neutral and repeat across full turns',()=>{
 const pivot=new T.Group(),camera=new T.PerspectiveCamera(17)
 for(const [i,name] of cast.entries()){
  const rig=new Rider(assets,(signature[i]+1)%machines.length,0,false,i)
  pivot.add(rig.root)
  const pose=new Poses(rig,false)
  const {Head}=rig.bones
  const {uniforms}=skin(rig).material
  for(const wing of [0,1]){
   camera.position.set(0,wing?9:3,wing?-24:-11)
   camera.updateMatrixWorld()
   function sample(turn:number){
    pivot.rotation.y=turn
    pivot.position.x=-1.372*Math.sin(turn)*wing
    Head.updateWorldMatrix(true,false)
    lookAtCamera(rig,camera)
    return [uniforms.gaze.value.x,uniforms.gaze.value.y,uniforms.rightGaze.value.x,uniforms.rightGaze.value.y]
   }
   pose.ride(.3,true,wing,wing)
   const first=sample(0)
   let prev=first,neutral=0,travel=0
   for(let degree=1;degree<=360;degree++){
    const next=sample(degree*Math.PI/180)
    assert.ok(next.every((v,j)=>Math.abs(v-prev[j])<.024&&Math.abs(v)<(j%2?.25:.4)),name)
    if(next.every(v=>v===0))neutral++
    travel=Math.max(travel,...next.map(Math.abs))
    prev=next
   }
   assert.ok(neutral>100&&travel>.3,name)
   pose.ride(23,true,wing,wing)
   sample(Math.PI*2).forEach((v,j)=>near(v,first[j]))
  }
  pivot.clear()
  pose.dispose()
 }
})
