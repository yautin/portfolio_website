import {after,before,test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {Mesh,Texture,Triangle,Vector2,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {portrait} from '../packages/long-dog-grand-prix/crown/expression'
import {cast,machines,signature} from '../packages/long-dog-grand-prix/crown/fleet'
import {decodeModel} from '../packages/long-dog-grand-prix/crown/model-codec'
import {Poses} from '../packages/long-dog-grand-prix/crown/showroom-poses'
import {atRest,Rider,Stable} from '../packages/long-dog-grand-prix/crown/stable'

const stable=new Stable()
before(async()=>{
 const loader=new GLTFLoader()
 const names=[...machines.map(m=>m.key),...cast.map(n=>n.toLowerCase()),'gliders']
 stable.coats=new Texture()
 stable.models=await Promise.all(names.map(async name=>{
  const art=new URL('../../public/arcade/long-dog-grand-prix/crown/'+name+'.glbz',import.meta.url)
  const data=Uint8Array.from(gunzipSync(Uint8Array.from(await readFile(art))))
  return (await loader.parseAsync(decodeModel(data.buffer),'')).scene
 }))
})
after(()=>stable.dispose())

test('kart and glider previews hold a relaxed driving pose across all 49 pairings',()=>{
 for(const [i,name] of cast.entries())for(const [j,vehicle] of machines.entries()){
  const rig=new Rider(stable,j,0,false,i)
  const poses=new Poses(rig,false)
  const {Spine,Head,EarL,EarR,Grip,PawL,PawR,Tail,Plume,Silk,Tip}=rig.bones
  const acting:Vector3=portrait(rig).uniforms.acting.value
  const label=name+' / '+vehicle.key
  for(const lift of [0,1]){
   const sample=(t:number,reduce=false)=>{
    poses.ride(t,reduce,lift,lift)
    assert.equal(rig.kite.group.visible,!!lift)
    assert.ok(Math.abs(Spine.position.z-.42)<=.00181,label+' breath')
    assert.ok(acting.x>0&&acting.x<.55&&acting.y===0,label+' relaxed face')
    return [rig.root,rig.body,rig.wheelFrame,rig.wheel,...rig.wheels.map(w=>w.hub),
     Head,EarL,EarR,Grip,PawL,PawR,Tail,Plume,Silk,Tip]
     .flatMap(node=>[...node.position.toArray(),...node.quaternion.toArray()])
     .concat(Spine.quaternion.toArray(),acting.x)
   }
   const start=sample(0)
   for(const t of [.13,.34,.59,.97,1.4,2.5,3.875,6,8.32,18.91]){
    assert.deepEqual(sample(t),start,label+' steady preview')
   }
   assert.deepEqual(sample(0,true),sample(7.2,true),label+' reduced motion')
   assert.equal(Spine.position.z,.42)
  }
  poses.dispose()
 }
})

test('seated drivers blink briefly with both eyes and stay still under reduced motion',()=>{
 for(const [i,name] of cast.entries()){
  const rig=new Rider(stable,signature[i],0,false,i)
  const poses=new Poses(rig,false)
  const lids:Vector2=portrait(rig).uniforms.lids.value
  const starts:number[]=[]
  let first=-1,closed=false
  for(let frame=0;frame<=900;frame++){
   const t=frame/60
   poses.ride(t,false,0,0)
   assert.equal(lids.x,lids.y,name)
   assert.ok(lids.x>=0&&lids.x<=1)
   if(lids.x<1){
    if(first<0){first=frame;starts.push(frame)}
    if(lids.x===0)closed=true
   }else if(first>=0){
    assert.ok(closed&&frame-first>=8&&frame-first<=17,name+' blink length')
    first=-1
    closed=false
   }
  }
  assert.ok(starts.length>=3&&starts.length<=5,name+' blink frequency')
  assert.ok(starts[0]>60,name+' open on entry')
  assert.notEqual(starts[1]-starts[0],starts[2]-starts[1],name+' staggered intervals')
  poses.ride((starts[0]+5)/60,true,0,0)
  assert.deepEqual(lids.toArray(),[1,1],name+' reduced motion')
  poses.dispose()
 }
})

test('all 49 pairings keep both mittens on the controls and both boots on the footrests',()=>{
 const v=new Vector3(),target=new Vector3()
 for(const [i,name] of cast.entries())for(const [j,vehicle] of machines.entries()){
  const rig=new Rider(stable,j,0,false,i)
  const poses=new Poses(rig,false)
  const f=rig.family
  for(const [time,lift] of [[0,0],[.37,0],[1.2,0],[1.35,.5],[2.5,1],[3.5,0],[.1,0]]){
   poses.ride(time,false,lift,lift)
   rig.root.updateMatrixWorld(true)
   for(const side of [-1,1]){
    const hand=side===-1?'L':'R'
    const label=name+' / '+vehicle.key+' '+hand
    const [width,height,depth]=rig.wheel.userData.grip??[[.24,0,0],[.36,.096,.093],[.485,.065,.1]][f]
    rig.wheel.localToWorld(target.set(side*width,height,depth))
    assert.ok(rig.bones['Paw'+hand].getWorldPosition(v).distanceTo(target)<1e-9,label+' grip')
    assert.ok(rig.bones['Sleeve'+hand+'5'].getWorldPosition(v).distanceTo(target)<1e-8,label+' cuff')
    rig.body.localToWorld(target.set(side*[.188,.315,.415][f],[.408,.343,.478][f],-[.114,.045,.135][f]))
    assert.ok(rig.bones['Foot'+hand].getWorldPosition(v).distanceTo(target)<1e-9,label+' pedal')
   }
  }
  poses.dispose()
 }
})

test('grip coordinates land inside the two outer handles of the shipped steering meshes',()=>{
 const tri=new Triangle(),point=new Vector3(),near=new Vector3()
 for(const [i,{family,key}] of machines.entries()){
  const steering=stable.models[i].getObjectByName('Steering')
  assert.ok(steering instanceof Mesh,key)
  if(family)assert.equal(steering.userData.grip?.length,3,key+' grip header')
  const [width,up,back]=steering.userData.grip??[.24,0,0]
  const {index,attributes:{position}}=steering.geometry
  assert.ok(index)
  // Sample across each palm against the triangles themselves. A matching
  // pair of stale bone and header positions cannot pass this check alone.
  for(const sign of [-1,1])for(const offset of [-.025,0,.025]){
   point.set(sign*(width+offset),up,back)
   let radius=Infinity
   for(let t=0;t<index.count;t+=3){
    tri.setFromAttributeAndIndices(position,index.getX(t),index.getX(t+1),index.getX(t+2))
    radius=Math.min(radius,tri.closestPointToPoint(point,near).distanceTo(point))
   }
   assert.ok(family?radius>.022&&radius<.047:radius<.012,key+' grip surface')
  }
 }
})

test('all 49 driving rigs keep compact sleeves on the controls through both steering locks',()=>{
 const point=new Vector3(),target=new Vector3()
 let total=0,count=0
 for(const [i,name] of cast.entries())for(const [j,{key}] of machines.entries()){
  const rig=new Rider(stable,j,0,false,i)
  const source=stable.models[j].getObjectByName('Steering')
  assert.ok(source instanceof Mesh&&rig.wheel instanceof Mesh)
  assert.equal(rig.wheel.geometry,source.geometry)
  const [width,up,back]=rig.wheel.userData.grip??[.24,0,0]
  for(const steer of [-1,-.5,0,.5,1]){
   rig.pose({...atRest(),steer,lean:steer,speed:32,spin:12},.46)
   rig.root.updateMatrixWorld(true)
   for(const {hub,front} of rig.wheels)assert.equal(hub.rotation.y,front?-.435*steer:0)
   for(const sign of [-1,1]){
    const side=sign<0?'L':'R'
    const label=name+' / '+key+' '+side
    rig.wheel.localToWorld(target.set(sign*width,up,back))
    const shoulder=rig.bones['Sleeve'+side+'0'],wrist=rig.bones['Sleeve'+side+'5']
    assert.ok(rig.bones['Paw'+side].getWorldPosition(point).distanceTo(target)<1e-9,label+' hand')
    assert.ok(wrist.getWorldPosition(point).distanceTo(target)<1e-8,label+' wrist')
    const reach=shoulder.getWorldPosition(point).distanceTo(target)
    assert.ok(reach>.32&&reach<.58,label+' reach '+reach)
    total+=reach
    count++
   }
  }
  rig.dispose()
 }
 assert.ok(total/count>=.42&&total/count<=.465,'fleet reach '+total/count)
})
