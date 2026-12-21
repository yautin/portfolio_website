import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Battle,patrolAt,purchase} from '../packages/cell-sentinels/commands'
import {activate,captainAim,castHasTarget} from '../packages/cell-sentinels/combat'
import {canTarget,intervals} from '../packages/cell-sentinels/coverage'
import {resolve} from '../packages/cell-sentinels/content'
import {firstGap,forecast,needs,response} from '../packages/cell-sentinels/forecast'
import {at,routes} from '../packages/cell-sentinels/geometry'
import {spawn} from '../packages/cell-sentinels/outcomes'
import {makeUnit,newWorld} from '../packages/cell-sentinels/world'

test('the board names both lanes, first defences, and all boss escorts in order',()=>{
  assert.deepEqual(forecast(1,'upper'),[{kind:'Blip',count:6,need:null}])
  assert.deepEqual(forecast(1,'lower'),[])
  assert.deepEqual(needs(3,'upper'),['Peel'])
  assert.deepEqual(needs(5,'lower'),['Reveal'])
  assert.deepEqual(needs(7,'lower'),['Extract','Reveal'])
  assert.deepEqual(needs(15,'upper'),['Peel','Reveal','Extract'])
  assert.deepEqual(needs(15,'lower'),['Peel','Extract'])
  assert.equal(forecast(15,'lower').find(row=>row.kind==='Hijack')?.count,2)
  const w=newWorld()
  for(const [need,cost,hero] of [['Peel',140,'Rocco'],['Reveal',100,'Atlas'],['Extract',120,'Raze']] as const){
    const {best}=response(w,'upper',need)
    assert.deepEqual([best.cost,best.hero],[cost,hero])
  }
})
test('a gate only fills a forecast gap for the right branch, enough charges and a non-boss',()=>{
  const w=newWorld()
  assert.equal(firstGap(w),undefined)
  w.wave=4
  assert.equal(firstGap(w)?.need,'Peel')
  w.recall.push({hero:'Rocco',counter:'Peel',lane:'lower',charges:3})
  assert.equal(firstGap(w)?.lane,'upper')
  w.recall[0].lane='upper'
  assert.equal(firstGap(w),undefined)
  w.wave=6
  assert.equal(firstGap(w)?.best.cost,140)
  w.recall[0].charges++
  assert.equal(firstGap(w),undefined)
  w.wave=15
  assert.equal(firstGap(w)?.need,'Peel')
  w.state='running'
  assert.equal(firstGap(w),undefined)
})
test('recommend a reachable upgrade even when the current weapon already has the trait',()=>{
  const b=new Battle()
  b.command({type:'place',hero:'Rocco',p:{x:580,y:230}})
  const w=b.w
  w.wallet=40
  const before=structuredClone(w)
  const {covers,best,direct}=response(w,'lower','Peel')
  assert.deepEqual(covers,[])
  assert.equal(best.cost,25)
  assert.equal(best.path,2)
  assert.equal(direct?.cost,40)
  assert.equal(direct?.path,1)
  assert.deepEqual(w,before)
  b.command({type:'upgrade',id:1,path:1,tier:1})
  assert.equal(response(w,'lower','Peel').covers[0],w.units[0])
  assert.equal(w.wallet,0)
})
test('a second perch, tethering, aim and support conditional hits affect the forecast',()=>{
  const w=newWorld()
  const bat=makeUnit('Vesper',{x:580,y:240},1,[0,3,0])
  w.units=[bat]
  const lower=()=>response(w,'lower','Reveal').covers
  assert.deepEqual(lower(),[])
  bat.perch={x:575,y:598}
  assert.deepEqual(lower(),[bat])
  const glow=makeUnit('Helio',{x:680,y:427},2,[0,0,3])
  const gun=makeUnit('Rocco',{x:785,y:445},3)
  w.units=[glow,gun]
  assert.deepEqual(lower(),[])
  glow.links.push(3)
  assert.deepEqual(lower(),[glow])
  gun.x+=170
  assert.deepEqual(lower(),[])
  const atlas=makeUnit('Atlas',{x:580,y:420},4)
  w.units=[atlas]
  atlas.aim=-Math.PI/2
  assert.deepEqual(lower(),[])
  atlas.aim=Math.PI/2
  assert.deepEqual(lower(),[atlas])
  atlas.y=135
  atlas.build=[4,0,0]
  atlas.stats=resolve(atlas.hero,atlas.build)
  assert.deepEqual(lower(),[])
  atlas.beacon={x:785,y:445}
  assert.deepEqual(lower(),[atlas])
})
test('Direct Delivery shows the actual wallet after conversion and requires upfront funds',()=>{
  const b=new Battle(),w=b.w
  b.command({type:'place',hero:'Mito',p:{x:77,y:92}})
  w.bank.pearls=3
  w.wallet=5
  const offer=()=>purchase(w,w.units[0],0)
  assert.equal(offer().reason,'Insufficient ATP')
  assert.equal(offer().balance,-5)
  w.wallet=570
  const v=offer()
  assert.equal(v.credit,75)
  assert.equal(v.balance,635)
  assert.equal(w.bank.pearls,3)
  b.command({type:'upgrade',id:1,path:0,tier:1})
  assert.equal(w.wallet,v.balance)
  assert.equal(offer().credit,0)
})
test('a shared inlet or trunk patrol covers both routes, while a captain can pick the lower enemy directly',()=>{
  for(const offset of [null,95]){
    const w=newWorld(),d=offset===null?110:routes.lower.merge+offset
    const enemy=spawn(w,'Hijack','lower',d)
    const p=at('lower',d)
    const x=offset===null?92:1097
    const u=makeUnit('Raze',{x,y:302},1)
    assert.equal(captainAim('Raze',p,w)?.lane,'lower')
    assert.equal(castHasTarget(w,u,p),true)
    assert.ok(activate(w,u,p))
    assert.equal(enemy.protection,null)
    const zip=makeUnit('Zip',{x,y:310},2)
    zip.patrol=patrolAt(zip,p)
    assert.ok(zip.patrol)
    assert.ok(intervals(zip,'lower').some(s=>s.start<=d&&d<=s.end))
    for(const lane of ['upper','lower'] as const){
      const traffic=spawn(w,'Blip',lane,offset===null?110:routes[lane].merge+offset)
      assert.equal(canTarget(w,zip,traffic),true)
    }
  }
})
