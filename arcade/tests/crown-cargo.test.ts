import assert from 'node:assert/strict'
import {test} from 'node:test'
import {BufferGeometry,InstancedMesh,Matrix4,Mesh,Vector3} from 'three'
import {Kingdom} from '../packages/long-dog-grand-prix/crown/course'
import {Race} from '../packages/long-dog-grand-prix/crown/race'
import {Tokens,propsSnapshot} from '../packages/long-dog-grand-prix/crown/tokens'
import {blend,still} from '../packages/long-dog-grand-prix/crown/display'
import {between} from '../packages/long-dog-grand-prix/crown/film'
import {launchShot} from '../packages/long-dog-grand-prix/crown/parcels'
import {charges,prizeIndex,prizeShapes,prizes,rollTicks} from '../packages/long-dog-grand-prix/crown/reels'

const course=new Kingdom()
test('six simultaneous shatters share the 24 cut faces, seek cleanly and free their buffers once',()=>{
 const stage=new Tokens(course)
 const r=new Race(course,0,false)
 const pool=stage.splinters
 const pieces=pool.group.children as Mesh<BufferGeometry>[]
 assert.equal(pieces.length,6)
 assert.ok(pieces.every(m=>m.geometry===pieces[0].geometry))
 const {part,position}=pieces[0].geometry.attributes
 const shell=stage.orb.geometry.attributes.position
 const vertex=new Vector3()
 for(let j=0;j<24;j++){
  for(let k=0;k<3;k++){
   const face=12*j+k
   assert.equal(part.getX(face),j)
   assert.deepEqual(vertex.fromBufferAttribute(position,face).toArray(),new Vector3().fromBufferAttribute(shell,3*j+k).toArray())
  }
 }
 assert.equal(part.count,24*12+14*24)
 r.breaks=Array.from({length:6},(_,k)=>({at:60,k,vx:k*5,vy:k-1,vz:k*-6}))
 const look=(age:number,quiet=false)=>{
  pool.show(r,stage.prizes,1+age,quiet)
  return pieces.filter(m=>m.visible).map(m=>[...m.position.toArray(),...m.quaternion.toArray()])
 }
 const early=look(.05)
 assert.equal(early.length,6)
 assert.notDeepEqual(look(.18),early)
 assert.equal(look(.54).length,0)
 assert.deepEqual(look(.05),early)
 assert.equal(look(.14,true).length,6)
 assert.equal(look(.17,true).length,0)
 pool.show({...propsSnapshot(r),trial:true},stage.prizes,1.02,false)
 assert.ok(pieces.every(m=>!m.visible))
 let disposed=0
 pieces[0].geometry.addEventListener('dispose',()=>disposed++)
 stage.dispose()
 assert.equal(disposed,1)
})

test('3D prizes wait on the same spin as the HUD, hold position through uses and follow the right slot',()=>{
 const stage=new Tokens(course)
 const cargo=stage.cargo
 const batches=cargo.group.children.filter((n):n is InstancedMesh=>n instanceof InstancedMesh)
 const r=new Race(course,0,false)
 const f={...still(),pickedAt:11,reserveAt:42}
 assert.equal(batches.length,prizeShapes.length)
 const counts=()=>batches.map(m=>m.count)
 const show=(tick:number,t=tick/60,reduce=false)=>{
  r.tick=tick
  cargo.show(r,[f],t,reduce)
  return counts()
 }
 const matrix=(kind:number,i:number)=>{
  const mat=new Matrix4()
  batches[kind-1].getMatrixAt(i,mat)
  return mat
 }
 for(let id=1;id<prizes.length;id++){
  f.token=id;f.left=charges(id)
  assert.equal(show(f.pickedAt+rollTicks-1).reduce((a,b)=>a+b),0)
  const visible=show(f.pickedAt+rollTicks)
  const index=prizeIndex(id)
  assert.equal(visible[index],f.left)
  assert.equal(visible.reduce((a,b)=>a+b),f.left)
  show(150)
  assert.ok(matrix(index+1,0).elements.every(Number.isFinite))
  if(f.left===1)assert.ok(matrix(index+1,0).elements[14]>1.5)
 }
 f.token=10;f.left=3;f.reserve=8
 show(160)
 const first=matrix(5,0),second=matrix(5,1)
 assert.deepEqual(counts(),[3,0,0,0,3,0,0,0])
 f.left--
 assert.deepEqual(show(160),[3,0,0,0,2,0,0,0])
 assert.deepEqual(matrix(5,0),first)
 assert.deepEqual(matrix(5,1),second)
 show(164)
 assert.notDeepEqual(matrix(5,0),first)
 show(160,3.2,true)
 const reduced=matrix(5,0)
 show(160,16.1,true)
 assert.deepEqual(matrix(5,0),reduced)
 const spare=matrix(1,0)
 show(160)
 const reserve=matrix(1,0)
 f.token=8;f.pickedAt=f.reserveAt;f.left=3;f.reserve=0;f.promotedAt=160
 assert.deepEqual(show(160),[3,0,0,0,0,0,0,0])
 assert.deepEqual(matrix(1,0),reserve)
 show(178,3.2,true)
 assert.notDeepEqual(matrix(1,0),spare)
 cargo.show({...propsSnapshot(r),trial:true},[f],3,false)
 assert.equal(cargo.group.visible,false)
 stage.dispose()
})

test('a ricochet stays at its impact point, expires and seeks back without replaying the launch',()=>{
 const stage=new Tokens(course)
 const cargo=stage.cargo,r=new Race(course,0,false)
 const ink=cargo.group.children.find((m):m is Mesh=>m instanceof Mesh&&!(m instanceof InstancedMesh))!
 const d=still()
 r.casts.push({x:-2,y:.65,z:-7,owner:0,at:60,yaw:.54,impact:false,bank:true,kind:5})
 const count=(time:number,reduce=false)=>{
  cargo.show(r,[d],time,reduce)
  return ink.geometry.drawRange.count/6
 }
 assert.equal(count(1.04),7)
 assert.equal(ink.geometry.getAttribute('position').getX(0),-2)
 assert.equal(count(1.35),0)
 assert.equal(count(1.04,true),2)
 assert.equal(count(1.04),7)
 stage.dispose()
})

test('a film splice tracks shots by ID and never mixes inventory numbers',()=>{
 const r=new Race(course,0,false)
 r.shots=[launchShot(r.me,5,8),launchShot(r.me,6,12)]
 r.shots[1].yaw=3.13
 const saved=propsSnapshot(r)
 const archived=structuredClone(saved)
 r.shots.shift()
 r.shots[0].x+=12
 r.shots[0].yaw=-3.13
 r.shots.unshift(launchShot(r.me,5,7))
 const end=propsSnapshot(r)
 for(const t of [0,.2,.49,.51,.84,1]){
  const p=between(saved,end,t)
  assert.equal(p.shots[0].id,t<.5?8:7)
  assert.ok(Math.abs(p.shots[1].x-saved.shots[1].x-t*12)<1e-6)
  assert.ok(Math.abs(p.shots[1].yaw)>3.12)
  const a={...still(),token:1,left:1,reserve:8,reserveAt:20,pickedAt:1}
  const b={...still(),token:8,left:3,reserve:0,reserveAt:-1000,pickedAt:20,promotedAt:60}
  const f=blend(a,b,t)
  for(const k of ['token','left','reserve','pickedAt','reserveAt','promotedAt'] as const)assert.equal(f[k],(t<.5?a:b)[k])
 }
 assert.deepEqual(saved,archived)
})
