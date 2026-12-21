import assert from 'node:assert/strict'
import {test} from 'node:test'
import {neutral} from '../packages/input/controls'
import {defaultPrefs} from '../packages/platform/settings'
import {Kingdom} from '../packages/long-dog-grand-prix/crown/course'
import {still} from '../packages/long-dog-grand-prix/crown/display'
import {crateLanes,Race} from '../packages/long-dog-grand-prix/crown/race'
import {handoffTicks,prizes,ready,reel,rollTicks,strip} from '../packages/long-dog-grand-prix/crown/reels'
import {propsSnapshot,Tokens} from '../packages/long-dog-grand-prix/crown/tokens'

const course=new Kingdom()

test('each mystery crystal floats clear of its pickup lane and shares disposable artwork',()=>{
 const set=new Tokens(course)
 const r=new Race(course,0,false)
 assert.equal(set.prizes.length,course.crates.length*crateLanes.length)
 for(const [i,{token,shade}] of set.prizes.entries()){
  const s=course.crates[Math.floor(i/crateLanes.length)]
  const road=course.level(s,crateLanes[i%crateLanes.length])
  assert.equal(token.geometry,set.orb.geometry)
  assert.equal(token.material,set.orb.material)
  assert.equal(shade.material,set.shadow.material)
  assert.deepEqual([token.position.x,token.position.z],[road.x,road.z])
  assert.deepEqual([shade.position.x,shade.position.z],[road.x,road.z])
  const frame={...still(),s:s-20}
  const size=-token.geometry.boundingBox!.min.y
  assert.ok(size>1&&size<1.25)
  // Every split plane is a real facet with hard normals, including
  // the six upper triangles and the pointed tip under the belt.
  const {normal,rim}=token.geometry.attributes
  assert.equal(normal.count,24*3)
  assert.equal(rim.count,normal.count)
  for(let k=0;k<normal.count;k+=3)for(let axis=0;axis<3;axis++){
   assert.equal(normal.getComponent(k,axis),normal.getComponent(k+1,axis))
   assert.equal(normal.getComponent(k,axis),normal.getComponent(k+2,axis))
  }
  const heights=[]
  for(let t=0;t<2;t+=1/24){
   set.show(r,[frame],t,false)
   assert.ok(token.visible&&shade.visible)
   assert.ok(token.position.y-size>road.y)
   heights.push(token.position.y)
  }
  assert.ok(Math.max(...heights)-Math.min(...heights)>.2)
 }
 const assets=[set.orb.geometry,set.orb.material,set.shadow.geometry,set.shadow.material]
 const counts=assets.map(()=>0)
 assets.forEach((a,i)=>a.addEventListener('dispose',()=>counts[i]++))
 set.dispose()
 assert.deepEqual(counts,[1,1,1,1])
 assert.equal(set.group.children.length,0)
})

test('crystal and road glint seek together, freeze with reduced motion and disappear in trials',()=>{
 const r=new Race(course,0,false),set=new Tokens(course)
 const {token,shade}=set.prizes[0]
 const frame={...still(),s:course.crates[0]-9}
 const at=(time:number,reduced=false)=>{
  set.show(r,[frame],time,reduced)
  return [token.position.y,token.material.uniforms.clock.value,shade.material.uniforms.clock.value]
 }
 const first=at(12.32)
 assert.notDeepEqual(at(12.87),first)
 assert.deepEqual(at(12.32),first)
 assert.deepEqual(at(0),at(96.43,true))
 set.show(new Race(course,0,true),[frame],40,false)
 assert.ok(set.prizes.every(p=>!p.token.visible&&!p.shade.visible))
 set.dispose()
})

test('collecting the centre crystal leaves both neighbours intact, including in recorded poses',()=>{
 const r=new Race(course,0,false),set=new Tokens(course)
 r.tick=0
 r.me.move(course.crates[0],crateLanes[1])
 const before=propsSnapshot(r)
 r.step(neutral(),defaultPrefs(false))
 const taken=propsSnapshot(r)
 assert.ok(r.me.token===1||r.me.token===2)
 const frame={...still(),s:r.me.s}
 const {token,shade}=set.prizes[1]
 const replay=(record:typeof before)=>{
  set.show(record,[frame],record.tick/60,false)
  return set.prizes.slice(0,3).map(p=>p.token.visible&&p.shade.visible)
 }
 assert.deepEqual(replay(taken),[true,false,true])
 assert.ok(!token.visible&&!shade.visible)
 const ready=taken.crates[1]
 assert.deepEqual(replay({...taken,tick:ready-7}),[true,true,true])
 const growing=shade.scale.x
 assert.equal(token.scale.x,.5)
 assert.deepEqual(replay({...taken,tick:ready}),[true,true,true])
 assert.equal(token.scale.x,1)
 assert.equal(shade.scale.x,2*growing)
 assert.deepEqual(replay(before),[true,true,true])
 assert.deepEqual(replay(taken),[true,false,true])
 set.dispose()
})


test('two awards, two reels, two distinct button edges with no reroll during promotion',()=>{
 const prefs=defaultPrefs(false)
 const sounds:string[]=[]
 const r=new Race(course,0,false,key=>sounds.push(key))
 const d=r.me
 r.tick=0
 const tap=(held=false)=>r.step({...neutral(),b:held?1:0},prefs)
 function collect(i:number){
  d.move(course.crates[i],0)
  d.gates=course.posts.filter(s=>s<d.s+1.5).length
  tap()
 }
 collect(0)
 const first=d.token
 assert.ok(first>0)
 assert.ok(!ready(r.tick,d.pickedAt))
 tap(true)
 assert.equal(d.uses,0)
 // Even holding from mid-spin through the latch does not fire.
 for(let i=1;i<=rollTicks;i++)tap(true)
 assert.equal(d.uses,0)
 assert.ok(ready(r.tick,d.pickedAt))
 collect(1)
 const second=d.reserve,when=d.reserveAt
 assert.ok(second>0)
 assert.equal(d.token,first)
 collect(2)
 assert.equal(r.crates[7],0)
 assert.equal(sounds.filter(s=>s==='menu').length,2)
 d.move(d.s+3,0) // clear the third row before spending
 const midway=reel(second,when,r.tick+1)
 tap(true)
 assert.equal(d.uses,1)
 assert.equal(d.reserve,0)
 assert.deepEqual(reel(d.token,d.pickedAt,r.tick),midway)
 assert.equal(d.pickedAt,when)
 for(let i=0;i<handoffTicks;i++){
  const moved=reel(d.token,d.pickedAt,r.tick+i,d.promotedAt)!
  assert.equal(moved.handoff,i/handoffTicks)
  assert.equal(moved.age,reel(second,when,r.tick+i)!.age)
 }
 assert.equal(reel(d.token,d.pickedAt,r.tick+handoffTicks,d.promotedAt)!.handoff,undefined)
 assert.equal(reel(second,d.promotedAt,r.tick+1,d.promotedAt)!.handoff,undefined)
 for(let i=0;i<rollTicks;i++)tap(true)
 assert.equal(d.uses,1)
 assert.equal(sounds.filter(s=>s==='settle').length,2)
 tap();tap(true)
 assert.equal(d.uses,2)
 assert.equal(d.token,0)
 assert.equal(reel(d.token,d.pickedAt,r.tick),undefined)
})

test('each prize strip visits every picture, stops on its award and freezes with the clock',()=>{
 for(let index=1;index<prizes.length;index++){
  const seen=new Set()
  for(let age=0;age<=rollTicks;age+=2){
   const a=strip(prizes[index],age)
   assert.deepEqual(strip(prizes[index],age),a)
   assert.ok(a.fraction>=0&&a.fraction<1)
   seen.add(a.current)
  }
  assert.equal(seen.size,prizes.length-1)
  const final=strip(prizes[index],rollTicks)
  assert.equal(final.current,prizes[index])
  assert.equal(final.fraction,0)
  assert.deepEqual(final,strip(prizes[index],rollTicks+300))
 }
})

test('a rival can bank a reserve too, while an occupied pair leaves the next orb for a follower',()=>{
 const r=new Race(course,0,false),d=r.field[2]
 r.tick=0
 for(let i=0;i<3;i++){
  d.move(course.crates[i],0)
  d.gates=course.posts.filter(s=>s<d.s+1.5).length
  r.step(neutral(),defaultPrefs(false))
 }
 assert.ok(d.token&&d.reserve)
 assert.equal(r.crates[7],0)
 r.me.move(course.crates[2],0)
 r.me.gates=d.gates
 r.step(neutral(),defaultPrefs(false))
 assert.ok(r.me.token)
 assert.ok(r.crates[7]>r.tick)
})


test('a released brake with a little trigger noise clears the pause lock without firing an item',()=>{
 const prefs=defaultPrefs(false)
 const race=new Race(course,0,false)
 race.tick=1
 const d=race.me,rest={...neutral(),down:.005}
 d.move(course.crates[0],0)
 race.step(rest,prefs)
 for(let i=0;i<rollTicks;i++)race.step(rest,prefs)
 assert.ok(d.token)
 race.cancel()
 race.step({...rest,b:1},prefs)
 assert.equal(d.uses,0)
 race.step(rest,prefs)
 assert.equal(d.locked,false)
 assert.equal(race.human(rest,prefs).brake,0)
 assert.equal(race.human({...rest,down:.55},prefs).brake,.55)
 race.step({...rest,b:1},prefs)
 assert.equal(d.uses,1)
})
