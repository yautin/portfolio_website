import assert from 'node:assert/strict'
import {after,before,test} from 'node:test'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {portrait} from '../packages/long-dog-grand-prix/crown/expression'
import {cast,machines,signature} from '../packages/long-dog-grand-prix/crown/fleet'
import {decodeModel} from '../packages/long-dog-grand-prix/crown/model-codec'
import {releaseSalute,salute} from '../packages/long-dog-grand-prix/crown/salute'
import {atRest,Rider,Stable} from '../packages/long-dog-grand-prix/crown/stable'

const stable=new Stable()
before(async()=>{
 const files=[...machines.map(m=>m.key),...cast.map(n=>n.toLowerCase()),'gliders']
 stable.coats=new T.Texture()
 stable.models=await Promise.all(files.map(async name=>{
  const bytes=await readFile(new URL('../../public/arcade/long-dog-grand-prix/crown/'+name+'.glbz',import.meta.url))
  return (await new GLTFLoader().parseAsync(decodeModel(Uint8Array.from(gunzipSync(bytes)).buffer),'')).scene
 }))
})
after(()=>stable.dispose())

const drive={...atRest(),s:13,speed:18,lean:.21,steer:.37}
const sample=(bones:T.Bone[])=>bones.flatMap(b=>[...b.position.toArray(),...b.quaternion.toArray(),...b.scale.toArray()])

test('podium performances have individual gestures, blinks and a replayable open-eyed photograph',()=>{
 const signatures=new Set<string>(),firstBlinks=new Set<number>()
 for(const [i,name] of cast.entries()){
  const rig=new Rider(stable,signature[i],0,false,i)
  const {PawL,PawR,Head,Spine,EarL,EarR}=rig.bones
  const {uniforms}=portrait(rig)
  const lids=uniforms.lids.value as T.Vector2
  const face=uniforms.acting.value as T.Vector3
  function frame(t:number,place:number,reduce=false){
   rig.pose(drive,8.3+t,reduce)
   salute(rig,t,place,reduce)
   return [...sample([PawL,PawR,Head,Spine,EarL,EarR]),lids.x,lids.y,face.x,face.y]
  }
  for(const place of [1,2,3]){
   frame(.72,place)
   assert.deepEqual(lids.toArray(),[1,1],name)
   assert.ok(face.y>.23&&face.x<.24,name)
   rig.pose(drive,16)
   salute(rig,11.5,place,false)
   const photo=sample([PawL,PawR,Head,Spine,EarL,EarR])
   rig.pose(drive,16)
   salute(rig,12,place,false)
   assert.deepEqual(sample([PawL,PawR,Head,Spine,EarL,EarR]),photo,name)
   assert.deepEqual(lids.toArray(),[1,1],name)
  }
  const gesture=frame(2.06,1)
  const awards=[1,2,3].map(place=>frame(2.06,place).join())
  assert.equal(new Set(awards).size,3,name)
  const gestureHands=sample([PawL,PawR])
  signatures.add(gestureHands.map(v=>v.toFixed(3)).join())
  let blinks=0,shut=false,surprise=0
  for(let k=54;k<=720;k++){
   frame(k/60,1)
   surprise=Math.max(surprise,face.y)
   const blink=lids.x<.1&&lids.y<.1
   if(blink&&!shut){
    if(!blinks)firstBlinks.add(k)
    blinks++
   }
   shut=blink
   assert.ok(Math.min(lids.x,lids.y)>=0&&Math.max(lids.x,lids.y)<=1,name)
  }
  assert.ok(blinks>=3,name)
  assert.ok(surprise>.35&&face.y<=.1&&face.x>.88,name)
  assert.deepEqual(lids.toArray(),[1,1],name)
  assert.deepEqual(frame(2.06,1),gesture,name)
  for(const place of [1,2,3,4]){
   const still=frame(0,place,true)
   assert.deepEqual(frame(2.1,place,true),still,name)
   assert.deepEqual(frame(12,place,true),still,name)
   assert.deepEqual(lids.toArray(),[1,1],name)
  }
  rig.dispose()
 }
 assert.equal(signatures.size,cast.length)
 assert.equal(firstBlinks.size,cast.length)
})

test('on all 49 chassis and driver pairs, wrists stay within reach and return to their moving grips',()=>{
 const wrist=new T.Vector3(),inverse=new T.Quaternion()
 for(const [i,name] of cast.entries())for(const [j,car] of machines.entries()){
  const rig=new Rider(stable,j,0,false,i)
  const {Spine,Saddle,Grip,PawL,PawR,FootL,FootR}=rig.bones
  rig.pose(drive,0)
  const feet=sample([FootL,FootR]),grips=sample([PawL,PawR])
  const label=name+' on '+car.name
  const gloves=['L','R'].map(side=>{
   const paw=rig.bones['Paw'+side]
   const sleeve=Array.from({length:6},(_,k)=>rig.bones['Sleeve'+side+k].position)
   return {paw,sleeve,rest:paw.position.clone(),size:paw.scale.x}
  })
  // Measure against the actual sleeve anchor and the rotating grip.
  const inSpine=(p:T.Vector3)=>wrist.copy(p).applyQuaternion(Grip.quaternion).add(Grip.position)
   .sub(Saddle.position).sub(Spine.position).applyQuaternion(inverse)
  let free=0,total=0
  for(const place of [1,2,3])for(let k=9;k<=144;k++){
   const t=k/12
   rig.pose({...drive,steer:.58*Math.sin(t),lean:.4*Math.cos(t)},t)
   salute(rig,t,place,false)
   inverse.copy(Spine.quaternion).invert()
   for(const {paw,sleeve,rest,size} of gloves){
    const span=sleeve[0].distanceTo(sleeve[5])
    assert.ok(inSpine(paw.position).distanceTo(sleeve[5])<1e-6,label)
    // A far grip can exceed a half-unit on a turn. The arm may only
    // reach that far while it travels to or from that same grip.
    const held=inSpine(rest).distanceTo(sleeve[0])
    assert.ok(span<=Math.max(.5,held)+1e-6,label)
    // The glove opens to full size when it leaves the controls.
    if(paw.scale.x>1.1*size){
     assert.ok(span<.5,label)
     free++
     total+=span
    }
   }
  }
  assert.ok(free>100&&total/free>.34&&total/free<.46,label)
  assert.deepEqual(sample([FootL,FootR]),feet,label)
  assert.notDeepEqual(sample([PawL,PawR]),grips,label)
  releaseSalute(rig)
  assert.equal(portrait(rig).uniforms.acting.value.x,0,label)
  assert.deepEqual(sample([PawL,PawR]),grips,label)
  for(const place of [4,5,6]){
   rig.pose(drive,2.24)
   salute(rig,2.24,place,false)
   assert.deepEqual(sample([PawL,PawR]),grips,label)
  }
  rig.dispose()
 }
})
