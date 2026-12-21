import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Texture,Vector3} from 'three'
import {portrait} from '../packages/long-dog-grand-prix/crown/expression'
import {cast,machines} from '../packages/long-dog-grand-prix/crown/fleet'
import {decodeModel} from '../packages/long-dog-grand-prix/crown/model-codec'
import {Rider,Stable} from '../packages/long-dog-grand-prix/crown/stable'
import {Poses} from '../packages/long-dog-grand-prix/crown/showroom-poses'

test('standing on the beat, each soloist has a replayable intro, a seamless loop and a still pose',async()=>{
 const stable=new Stable()
 stable.coats=new Texture()
 const files=[...machines.map(m=>m.key),...cast.map(name=>name.toLowerCase()),'gliders']
 const loader=new GLTFLoader()
 for(const [i,file] of files.entries()){
  // All seven drivers can borrow the same vehicle for the standing rig.
  if(i>0&&i<machines.length)continue
  const art=new URL('../../public/arcade/long-dog-grand-prix/crown/'+file+'.glbz',import.meta.url)
  const bytes=Uint8Array.from(gunzipSync(await readFile(art)))
  stable.models[i]=(await loader.parseAsync(decodeModel(bytes.buffer),'')).scene
 }
 const accents=new Set<string>()
 for(const [i,name] of cast.entries()){
  const rig=new Rider(stable,0,0,false,i),poses=new Poses(rig,true)
  const {FootL,FootR,Head,Spine,PawL,PawR}=rig.bones
  const {acting,lids}=portrait(rig).uniforms
  function sample(age:number,music:number,reduce=false){
   poses.stand(age,reduce,music)
   return [FootL,FootR,Head,Spine,PawL,PawR].flatMap(b=>[...b.position.toArray(),...b.quaternion.toArray()])
    .concat(acting.value.x,acting.value.y,lids.value.x,lids.value.y).map(n=>n.toFixed(6))
  }
  const still=sample(0,0,true)
  const homes=[FootL,FootR].map(f=>f.position.clone())
  const intro=sample(.32,.32)
  accents.add(intro.join())
  assert.notDeepEqual(intro,still,name)
  assert.deepEqual(intro,sample(.32,13.92),name)
  // Eyes blink on an independent two-bar rhythm.
  assert.deepEqual(sample(2,7.39),sample(5.32,15.39),name)
  assert.deepEqual(sample(2,0),sample(8.5,8),name)
  for(const at of [.1,.375,.525,1.01,1.89,2.38,5.76]){
   const last=sample(at,at+.16)
   poses.repeat()
   assert.deepEqual(sample(0,at+.16),last,name+' should not snap on reselection')
  }
  // The user can switch reduced motion on midway through an encore.
  assert.deepEqual(sample(.031,9,true),still,name)
  assert.deepEqual(sample(55,11,true),still,name)
  assert.deepEqual(sample(.32,.32),intro,name)
  // The marching foot and the click can fall on opposite sides of a
  // beat. Transfer the weight only after the greeting has landed.
  if(name==='Biscuit')for(let phase=0;phase<96;phase++){
   for(let frame=0;frame<88;frame++){
    const t=frame/60
    poses.stand(t,false,t+phase/48)
    assert.ok(FootL.position.equals(homes[0])||FootR.position.equals(homes[1]))
   }
  }
  const peaks=[0,0],cuff=new Vector3()
  const sleeves=['L','R'].map(side=>({
   hand:rig.bones['Paw'+side],
   joints:Array.from({length:6},(_,j)=>rig.bones['Sleeve'+side+j].position)
  }))
  let pop=0,grin=0,reach=0,planted=0,lo=Infinity,hi=-Infinity,width=0
  for(let frame=0;frame<360;frame++){
   const t=frame/60
   poses.stand(t,false,t+1.79)
   if(t<1){
    pop=Math.max(pop,acting.value.y);grin=Math.max(grin,acting.value.x)
   }
   const feet=[FootL,FootR]
   if(name!=='Mallow'||t<.158||t>.535)assert.ok(feet.some((f,j)=>f.position.distanceTo(homes[j])<1e-6),name)
   if(t>1.26){
    if(feet.every((f,j)=>f.position.equals(homes[j])))planted++
    lo=Math.min(lo,Spine.position.z)
    hi=Math.max(hi,Spine.position.z)
    width=Math.max(width,Math.abs(Spine.position.x))
   }
   feet.forEach((f,j)=>{
    const lift=f.position.z-homes[j].z
    if(lift<1e-6)assert.ok(f.position.distanceTo(homes[j])<1e-5,name)
    peaks[j]=Math.max(peaks[j],lift)
   })
   for(const {hand,joints} of sleeves){
    const span=joints[0].distanceTo(joints[5])
    let arc=0
    for(let j=1;j<joints.length;j++)arc+=joints[j-1].distanceTo(joints[j])
    assert.ok(span<=.5&&arc>=span&&arc<.56,name)
    // Sleeve sections live under Spine, while standing paws use the
    // neutral grip parent. Both endpoints must meet through every lean.
    cuff.copy(joints[5]).applyQuaternion(Spine.quaternion).add(Spine.position)
    assert.ok(hand.position.distanceTo(cuff)<1e-6,name)
    reach+=span
   }
  }
  assert.ok(reach/720>=.35&&reach/720<=.44,name)
  assert.ok(hi-lo>.068&&width>.062,name+' needs a visible shift in weight')
  assert.ok(Math.max(...peaks)>.07,name)
  if(name==='Biscuit')assert.ok(planted>=70&&planted<150&&Math.min(...peaks)>.07)
  else assert.equal(planted,284,name+' keeps both shoes grounded through the groove')
  assert.ok(pop>.77&&grin>.92,name)
  assert.deepEqual(still,sample(3.12,16.31,true),name)
  poses.dispose()
 }
 assert.equal(accents.size,cast.length)
 stable.dispose()
})
