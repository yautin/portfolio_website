import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Box3,Mesh,Vector3} from 'three'
import {Diorama} from '../tools/crown/clay'
import {pageant} from '../tools/crown/pageant'
import {harbour} from '../tools/crown/port'
import {gullCount,soar} from '../packages/long-dog-grand-prix/crown/gulls'
import {flyCourier} from '../packages/long-dog-grand-prix/crown/courier'
import {ringRange} from '../packages/long-dog-grand-prix/crown/race'

const village=new Diorama()
pageant(village)
const couriers=village.spots.filter(s=>s.t===15)

test('the courier fleet drifts and returns to the same pose after a pause, seek or reduced-motion reset',()=>{
 assert.equal(couriers.length,5)
 for(const ship of couriers){
  const mesh=new Mesh(),origin=new Vector3(...ship.p)
  const pose=(t:number)=>{
   flyCourier(mesh,origin,t)
   mesh.updateMatrix()
   return mesh.matrix.toArray()
  }
  const still=pose(0),flight=pose(28.06)
  const berth=new Box3()
  for(let tick=0;tick<9000;tick+=6){
   flyCourier(mesh,origin,tick/60)
   berth.expandByPoint(mesh.position)
  }
  const span=berth.getSize(new Vector3())
  assert.ok(span.x>7&&span.z>5&&span.y>4)
  assert.deepEqual(pose(28.06),flight)
  assert.deepEqual(pose(28.06),flight)
  assert.deepEqual(pose(0),still)
  assert.deepEqual(origin.toArray(),ship.p)
 }
})

test('the winged mail balloon stays clear of all three Sky Falls flight gates',()=>{
 const featured=couriers.filter(s=>village.parts[s.i].tiles.some((n,i)=>i%2===1&&n===233))
 assert.equal(featured.length,1)
 const [ship]=featured,shape=village.parts[ship.i],mesh=new Mesh()
 const origin=new Vector3(...ship.p),p=new Vector3()
 // Enclose the full suspended model in every orientation, with room for
 // moving feather tips, the swaying gondola and wide gliders past the rails.
 let radius=0
 for(let i=0;i<shape.positions.length;i+=3)radius=Math.max(radius,p.fromArray(shape.positions,i).length())
 radius=radius*Math.max(...ship.k)+1.5
 const {course}=village
 const gate=ringRange.map(d=>course.at(course.launch+d))
 for(let tick=0;tick<9000;tick+=6){
  flyCourier(mesh,origin,tick/60)
  for(const {x,z,width} of gate){
   const distance=Math.hypot(mesh.position.x-x,mesh.position.z-z)
   assert.ok(distance>radius+width+5)
  }
 }
})

test('the harbour birds clear the masts and each other through a full race and replay',()=>{
 const wharf=new Diorama()
 harbour(wharf)
 const pt=new Vector3()
 const hulls=wharf.spots.filter(s=>s.t===7).map(s=>{
  const points=wharf.parts[s.i].positions,box=new Box3()
  const axes=new Vector3(...s.k),origin=new Vector3(...s.p)
  const yaw=typeof s.r==='number'?s.r:s.r[1],up=new Vector3(0,1,0)
  for(let i=0;i<points.length;i+=3){
   pt.fromArray(points,i).multiply(axes).applyAxisAngle(up,yaw).add(origin)
   box.expandByPoint(pt)
  }
  // Bound masthead movement as the hull rocks and rises on the swell.
  return box.expandByVector(new Vector3(2,.61,2))
 })
 assert.equal(hulls.length,16)
 const birds=Array.from({length:gullCount},()=>new Mesh())
 for(let tick=0;tick<360*60;tick+=6){
  for(const [i,bird] of birds.entries()){
   soar(i,tick/60,bird)
   const radius=2.41*bird.scale.x
   for(const hull of hulls)assert.ok(hull.distanceToPoint(bird.position)>radius)
   for(let j=0;j<i;j++)assert.ok(bird.position.distanceTo(birds[j].position)>radius+2.41*birds[j].scale.x)
  }
 }
})
