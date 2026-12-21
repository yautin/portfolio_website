import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createHash} from 'node:crypto'
import {Mesh,Scene,type BufferGeometry} from 'three'
import {createWorkshop,type Pose,type Rig} from '../packages/cell-sentinels/models'
import {heroes,kinds,lockReason,paths,resolve,type Build,type Hero} from '../packages/cell-sentinels/content'

const rest:Pose={time:0,attack:0,anticipation:0,evolve:0,hit:0,move:0,pearls:0,spent:false,reduce:false}
const meshes=(rig:Rig)=>rig.root.children.filter((child):child is Mesh=>child instanceof Mesh)
function form(geometry:BufferGeometry){
  const sum=createHash('sha256')
  // Colour alone cannot satisfy a tier change.
  for(const key of ['position','joint'])sum.update(geometry.attributes[key].array)
  sum.update(geometry.index!.array)
  return sum.digest('hex')
}

function careers(hero:Hero){
  const todo:Build[]=[[0,0,0]], names=new Set(['000'])
  for(const build of todo){
    for(const path of paths){
      if(lockReason(hero,build,path))continue
      const next:Build=[...build]
      next[path]++
      const key=next.join('')
      if(!names.has(key)){names.add(key);todo.push(next)}
    }
  }
  return todo
}

test('all 592 legal builds have distinct sculpted geometry, named sockets and bounded draw costs',()=>{
  const workshop=createWorkshop()
  let total=0
  for(const id of heroes){
    const shapes=new Set<string>()
    const variants=careers(id)
    assert.equal(variants.length,id==='Mito'?16:64)
    for(const tuple of variants){
      const rig=workshop.hero(id,tuple)
      const key=id+'-'+tuple.join('')
      assert.equal(rig.root.name,key)
      assert.equal(resolve(id,tuple).layers.length,tuple[0]+tuple[1]+tuple[2])
      for(const socket of ['head','handL','handR','back','tool','tail','attackOrigin']){
        assert.ok(rig.root.getObjectByName(socket),key+' '+socket)
      }
      const [mesh,outline,...extras]=meshes(rig)
      assert.equal(mesh.geometry,outline.geometry)
      assert.ok(extras.length<=1,key+' should only need an additional draw for glass')
      const geometry=mesh.geometry
      const signature=form(geometry)
      assert.ok(!shapes.has(signature),'paid tier must change the mesh for '+key)
      shapes.add(signature)
      assert.ok(geometry.index!.count/3<21000,key+' exceeds the solid mesh budget')
      for(const n of geometry.attributes.position.array)if(!Number.isFinite(n))assert.fail('invalid position on '+key)
      for(const n of geometry.attributes.normal.array)if(!Number.isFinite(n))assert.fail('invalid normal on '+key)
      rig.dispose()
      total++
    }
  }
  assert.equal(total,592)
  workshop.dispose()
})

test('poses articulate siblings independently and survive rapid cycles and cancellation',()=>{
  const workshop=createWorkshop()
  for(const hero of heroes){
    const build:Build=hero==='Mito'?[0,0,5]:[5,2,0]
    const a=workshop.hero(hero,build), b=workshop.hero(hero,build)
    assert.equal(meshes(a)[0].geometry,meshes(b)[0].geometry)
    assert.equal(meshes(a)[0].material,meshes(b)[0].material)
    const chest=(rig:Rig)=>rig.root.getObjectByName('chest')!.matrix.toArray()
    const still=chest(a)
    a.pose({...rest,anticipation:1})
    const windup=chest(a)
    assert.notDeepEqual(windup,still)
    a.pose({...rest,attack:1,move:1})
    assert.notDeepEqual(chest(a),windup)
    assert.notDeepEqual(chest(a),still)
    assert.deepEqual(chest(b),still)
    a.pose({...rest,evolve:.5})
    assert.notDeepEqual(chest(a),still)
    a.pose(rest)
    assert.deepEqual(chest(a),still)
    a.pose({...rest,reduce:true,time:1})
    const reduced=chest(a)
    a.pose({...rest,reduce:true,time:4})
    assert.deepEqual(chest(a),reduced)
    a.dispose()
    b.dispose()
  }
  workshop.dispose()
})

test('all thirty final forms add a signature movement to their previous mechanism',()=>{
  const workshop=createWorkshop()
  function movement(rig:Rig){
    const sample=()=>{
      const result=new Map<string,number[]>()
      rig.root.traverse(part=>{
        if(!part.name||part instanceof Mesh||part===rig.root)return
        assert.ok(!result.has(part.name),rig.root.name+' ambiguous joint '+part.name)
        result.set(part.name,part.matrix.toArray())
      })
      return result
    }
    const initial=sample()
    rig.pose({...rest,time:2.53,attack:1,move:1})
    const moving=new Map<string,number[]>()
    for(const [name,matrix] of sample()){
      const delta=matrix.map((value,i)=>value-initial.get(name)![i])
      if(delta.some(value=>Math.abs(value)>.001))moving.set(name,delta)
    }
    rig.pose(rest)
    assert.deepEqual(sample(),initial,rig.root.name+' did not return to rest')
    rig.pose({...rest,time:19.57,reduce:true})
    const fixed=sample()
    rig.pose({...rest,time:31.82,reduce:true})
    assert.deepEqual(sample(),fixed,rig.root.name+' drifted with reduced motion')
    rig.dispose()
    return moving
  }
  for(const hero of heroes)for(const path of paths){
    const tuple:Build=[0,0,0]
    tuple[path]=4
    const previous=movement(workshop.hero(hero,tuple))
    tuple[path]=5
    const evolved=movement(workshop.hero(hero,tuple))
    assert.notDeepEqual(evolved,previous,hero+' '+tuple.join('')+' needs a signature action')
  }
  workshop.dispose()
})

test('the Pearl bank distinguishes empty, stored and spent wells and seals delivery slots',()=>{
  const workshop=createWorkshop()
  const vault=workshop.hero('Mito',[0,5,0])
  const visible=(name:string)=>vault.root.getObjectByName(name)!.scale.x>.01
  vault.pose({...rest,pearls:3})
  assert.deepEqual([0,1,2,3].map(i=>visible('pearl'+i)),[true,true,true,false])
  vault.pose({...rest,pearls:3,spent:true})
  assert.deepEqual([0,1,2,3].map(i=>visible('pearl'+i)),[false,true,true,false])
  assert.ok(visible('spent'))
  vault.pose(rest)
  assert.ok(!visible('spent'))
  const courier=workshop.hero('Mito',[1,0,0])
  assert.equal(courier.root.getObjectByName('pearl0'),undefined)
  const lamp=workshop.hero('Mito',[0,0,5])
  for(let i=0;i<3;i++)assert.ok(lamp.root.getObjectByName('Pulse lamp '+i))
  vault.dispose()
  courier.dispose()
  lamp.dispose()
  workshop.dispose()
})

test('opening a protection removes its prop, each Prince phase has one prop and a distinct appearance',()=>{
  const workshop=createWorkshop()
  const shells=new Set<string>(), bodies=new Set<string>()
  for(const kind of kinds){
    const rig=workshop.enemy(kind,null,0,0)
    const sig=form(meshes(rig)[0].geometry)
    assert.ok(!bodies.has(sig),kind)
    bodies.add(sig)
    rig.dispose()
  }
  for(const [act,kind,counter] of [[0,'Capsulo','Peel'],[1,'Mimic','Reveal'],[2,'Hijack','Extract']] as const){
    for(const name of [kind,'Prince'] as const){
      const intact=workshop.enemy(name,counter,act,0)
      const opened=workshop.enemy(name,null,act,0)
      const covered=form(meshes(intact)[0].geometry)
      assert.notEqual(covered,form(meshes(opened)[0].geometry))
      assert.ok(!shells.has(covered))
      shells.add(covered)
      assert.equal(meshes(intact).length,counter==='Reveal'?2:3)
      assert.equal(meshes(opened).length,2)
      intact.dispose()
      opened.dispose()
    }
  }
  workshop.dispose()
})

test('closing the workshop releases live meshes, materials and cached previews once',()=>{
  const workshop=createWorkshop()
  const scene=new Scene()
  const rig=workshop.hero('Pip',[2,5,0])
  scene.add(rig.root)
  const disposed=new Set<unknown>()
  const watch=(resource:BufferGeometry|Mesh['material'])=>{
    assert.ok(!Array.isArray(resource))
    resource.addEventListener('dispose',()=>{
      assert.ok(!disposed.has(resource))
      disposed.add(resource)
    })
  }
  const [solid,contour,glass]=meshes(rig)
  for(const r of [solid.geometry,glass.geometry,solid.material,contour.material,glass.material])watch(r)
  for(const tuple of careers('Vesper'))workshop.hero('Vesper',tuple).dispose()
  assert.equal(disposed.size,0)
  rig.dispose()
  rig.dispose()
  assert.equal(scene.children.length,0)
  workshop.dispose()
  workshop.dispose()
  assert.equal(disposed.size,5)
  assert.throws(()=>workshop.hero('Pip',[1,0,0]))
})
