import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,stat} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Group,Mesh,MeshBasicMaterial,Vector3,type SkinnedMesh} from 'three'
import {packModel} from '../tools/crown/model-pack'
import {decodeModel} from '../packages/long-dog-grand-prix/crown/model-codec'
import {Glider} from '../packages/long-dog-grand-prix/crown/wing'
import {Kingdom} from '../packages/long-dog-grand-prix/crown/course'
import {Race} from '../packages/long-dog-grand-prix/crown/race'
import {packCircuit,circuitLayers} from '../packages/long-dog-grand-prix/crown/packet'
import {startingPair} from '../packages/long-dog-grand-prix/crown/fleet'
import {cast,animals,gridRider,machines,signature} from '../packages/long-dog-grand-prix/crown/info'
import {channels,parseLine,stride} from '../packages/long-dog-grand-prix/crown/recording'

const art=new URL('../../public/arcade/long-dog-grand-prix/crown/',import.meta.url)
async function model(name:string){
 const compressed=await readFile(new URL(name+'.glbz',art))
 const bytes=Uint8Array.from(gunzipSync(compressed))
 const loader=new GLTFLoader()
 const {scene}=await loader.parseAsync(decodeModel(bytes.buffer),'')
 return scene
}

test('the 15 model filters are reversible, support plain GLBs and fit the transfer budget',async()=>{
 const names=[...machines.map(m=>m.key),...cast.map(n=>n.toLowerCase()),'gliders']
 let total=0
 for(const name of names){
  const file=await readFile(new URL(name+'.glbz',art))
  total+=file.byteLength
  const stored=gunzipSync(file)
  assert.equal(stored.toString('ascii',0,4),'CPG1')
  const decoded=decodeModel(Uint8Array.from(stored).buffer)
  const glb=Buffer.from(decoded)
  assert.equal(glb.toString('ascii',0,4),'glTF')
  assert.equal(decoded.byteLength,glb.readUInt32LE(8))
  assert.equal(decodeModel(decoded),decoded)
  assert.ok(stored.equals(packModel(glb)),name)
  assert.throws(()=>decodeModel(Uint8Array.from(stored.subarray(0,80)).buffer))
 }
 assert.ok(total<2_200_000)
})

test('the full grid is unique and driver selection does not renumber saved ghosts',()=>{
 assert.equal(cast.length,animals.length)
 assert.equal(new Set(animals).size,cast.length)
 assert.deepEqual([0,1,2].map(i=>cast[gridRider(0,i)]),['Mochi','Pip','Bosun'])
 const frames=Array.from({length:3},()=>Array(channels.length).fill(0))
 const roll=(rider?:number)=>parseLine(JSON.stringify({rider,type:1,time:stride*2/60,frames}))
 assert.equal(roll()?.rider,0)
 for(let i=0;i<cast.length;i++){
  const seats=Array.from({length:cast.length},(_,j)=>gridRider(i,j))
  assert.equal(seats[0],i)
  assert.equal(new Set(seats).size,cast.length)
  assert.ok(seats.every(index=>cast[index]))
  assert.equal(roll(i)?.rider,i)
 }
 for(const invalid of [-1,.2,cast.length])assert.equal(roll(invalid),undefined)
})

test('every portrait has one complete in-game skin with a shared set of controls',async()=>{
 const required=['Saddle','Spine','Grip','Head','Tail','Plume','Silk','Tip','EyeL','EyeR','EarL','EarR','PawL','PawR','FootL','FootR',
  ...['L','R'].flatMap(s=>Array.from({length:6},(_,index)=>'Sleeve'+s+index))]
 for(const name of cast){
  const scene=await model(name.toLowerCase())
  const skins:SkinnedMesh[]=[]
  scene.traverse(n=>{if((n as SkinnedMesh).isSkinnedMesh)skins.push(n as SkinnedMesh)})
  assert.equal(skins.length,1,name)
  const [{geometry,skeleton}]=skins
  assert.deepEqual(skeleton.bones.map(b=>b.name).sort(),[...required].sort(),name)
  const a=geometry.attributes
  assert.ok(geometry.index&&geometry.index.count/3<19000,name)
  for(const field of ['uv','uv1','color','normal','skinWeight','skinIndex']){
   assert.equal(a[field].count,a.position.count,name+' '+field)
  }
  for(let i=0;i<a.position.count;i++){
   let total=0
   for(let k=0;k<4;k++){
    const w=a.skinWeight.getComponent(i,k)
    if(w>0)assert.ok(a.skinIndex.getComponent(i,k)<required.length,name)
    total+=w
   }
   assert.ok(Math.abs(total-1)<1e-6,name)
  }
  geometry.dispose()
  skeleton.dispose()
 }
})

test('independent steering, rolling wheels and compressed size stay in budget',async()=>{
 for(const {key:name,family} of machines){
  const scene=await model(name)
  const meshes=scene.children as Mesh[]
  const wheels=meshes.filter(n=>/^(Front|Rear)/.test(n.name))
  assert.equal(wheels.length,family===1?2:4)
  assert.ok(wheels.every(w=>w.position.y>.3&&w.position.y<.5))
  assert.ok(scene.getObjectByName('Steering'))
  assert.ok(scene.getObjectByName('Coach'))
  for(const n of meshes) n.geometry.dispose()
 }
 const files=[...cast.map(n=>n.toLowerCase()+'.glbz'),'crew.webp','pilots.webp',...machines.map(m=>m.key+'.glbz')]
 const sizes=await Promise.all(files.map(async name=>(await stat(new URL(name,art))).size))
 assert.ok(sizes.slice(0,cast.length+2+3).reduce((a,b)=>a+b)<2_700_000)
 assert.ok(sizes.reduce((a,b)=>a+b)<4_720_000)
})

test('seven different gliders share geometry across sides, fold independently and scrub without drift',async()=>{
 const hangar=await model('gliders')
 const paint=new MeshBasicMaterial()
 const parts=new Set()
 const measures=new Set<string>()
 assert.equal(new Set(machines.map(m=>m.glider)).size,machines.length)
 assert.ok((await stat(new URL('gliders.glbz',art))).size<875_000)
 for(const [index,machine] of machines.entries()){
  const glider=new Glider(hangar,index,paint)
  const body=new Group()
  body.rotation.set(-.12,0,.184)
  body.position.set(.1,.14,.3)
  const [left,right]=glider.wings
  const draw=(open:number,t:number,quiet=false)=>{
   glider.fly(open,.35,t,body,quiet)
   glider.group.updateMatrixWorld(true)
   const matrices:number[]=[]
   glider.group.traverse(part=>matrices.push(...part.matrixWorld.elements))
   assert.ok(matrices.every(Number.isFinite))
   return matrices
  }
  const span=(tip:typeof left.tip)=>tip.getWorldPosition(new Vector3()).x
  assert.equal(glider.group.visible,false)
  const unfolding=draw(.32,1.123)
  const open=draw(1,1.123)
  assert.notDeepEqual(open,unfolding)
  assert.ok(glider.group.visible)
  assert.ok(span(left.tip)<-2&&span(right.tip)>2)
  const near=span(left.tip),far=span(right.tip)
  glider.clearance[0]=1.41
  draw(1,1.123)
  assert.ok(span(left.tip)>near+1)
  assert.equal(span(right.tip),far)
  glider.clearance[0]=0
  assert.notDeepEqual(draw(1,3),open)
  assert.deepEqual(draw(.32,1.123),unfolding)
  assert.deepEqual(draw(1,1.123),open)
  assert.deepEqual(draw(1,8,true),draw(1,14,true))
  const profile=[]
  for(const key of ['wing','leaf','charm'] as const){
   const a=left[key],b=right[key]
   assert.ok(a instanceof Mesh&&b instanceof Mesh)
   assert.notEqual(a,b)
   assert.equal(a.geometry,b.geometry)
   assert.equal(a.material,paint)
   assert.equal(b.material,paint)
   assert.ok(a.name.startsWith(machine.key))
   assert.ok(a.geometry.index?.count>0)
   parts.add(a.geometry)
   profile.push(a.geometry.index.count)
  }
  measures.add(profile.join('/'))
  draw(0,1.9)
  assert.equal(glider.group.visible,false)
 }
 assert.equal(parts.size,machines.length*3)
 assert.equal(measures.size,machines.length)
 hangar.traverse(n=>{if(n instanceof Mesh)n.geometry.dispose()})
 paint.dispose()
})

test('all pairings drive their actual chassis and leave five unique signature rivals',()=>{
 const course=new Kingdom()
 assert.deepEqual(startingPair(''),{rider:0,model:0})
 assert.deepEqual(startingPair('?driver=unknown&ride=../broken'),{rider:0,model:0})
 assert.deepEqual(startingPair('?driver=Sprout&ride=no'),{rider:4,model:5})
 const keys=['colomba','firefly','bramble','orbit','dingding','kage','shortcake']
 assert.deepEqual(machines.map(m=>m.key),keys)
 assert.deepEqual(signature,[0,1,3,4,5,6,2])
 assert.equal(new Set(machines.map(m=>m.role)).size,cast.length)
 const frames=Array.from({length:3},()=>Array(channels.length).fill(0))
 const recorded=(type:number,rider:number)=>parseLine(JSON.stringify({type,rider,time:stride*2/60,frames}))
 for(const rider of cast.keys())for(const vehicle of machines.keys()){
  assert.deepEqual(startingPair('?driver='+cast[rider]),{rider,model:signature[rider]})
  assert.deepEqual(startingPair('?driver='+cast[rider]+'&ride='+machines[vehicle].key),{rider,model:vehicle})
  const race=new Race(course,vehicle,false,undefined,false,rider)
  const grid=race.field.map((d,i)=>gridRider(rider,i,vehicle))
  assert.equal(grid[0],rider)
  assert.equal(race.vehicles[0],vehicle)
  assert.equal(race.field.length,6)
  assert.equal(new Set(grid).size,6)
  assert.equal(new Set(race.vehicles).size,6)
  for(const [i,model] of race.vehicles.entries()){
   if(i)assert.equal(machines[model].owner,grid[i])
   assert.equal(race.field[i].type,machines[model].family)
   if(vehicle===signature[rider])assert.equal(race.field[i].type,(i+machines[vehicle].family)%3)
  }
  const solo=new Race(course,vehicle,true,undefined,false,rider)
  assert.deepEqual(solo.vehicles,[vehicle])
  assert.equal(solo.field.length,1)
  assert.equal(solo.me.type,machines[vehicle].family)
  const ghost=recorded(vehicle,rider)
  assert.equal(ghost?.type,vehicle)
  assert.equal(ghost?.rider,rider)
 }
 for(const type of [-1,3.5,machines.length])assert.equal(recorded(type,0),undefined)
})

test('the compressed circuit round-trips every byte and supports the unfiltered layout',async()=>{
 const file=await readFile(new URL('kingdom.pack',art))
 assert.ok(file.byteLength<2_500_000)
 const saved=Uint8Array.from(gunzipSync(file))
 assert.equal(new TextDecoder().decode(saved.subarray(0,4)),'CPD2')
 const decoded=saved.slice()
 const a=circuitLayers(decoded.buffer)
 assert.ok(a.parts.length>300&&a.spots.length>3000)
 for(const part of a.parts){
  assert.equal(part.pos.length,part.nrm.length)
  assert.equal(part.pos.length,part.ink.length)
  assert.equal(part.uv.length,part.kind.length)
  assert.equal(part.ix.length%3,0)
  for(const i of part.ix)assert.ok(i<part.pos.length/3)
 }
 const plain=decoded.slice(4)
 const before=circuitLayers(plain.buffer)
 assert.equal(before.parts.length,a.parts.length)
 assert.equal(before.offset+4,a.offset)
 assert.ok(Buffer.from(packCircuit(plain)).equals(saved))
 assert.ok(Buffer.from(plain).equals(decoded.subarray(4)))
 assert.throws(()=>circuitLayers(saved.slice(0,64000).buffer))
})
