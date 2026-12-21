import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Battle,validPlacement} from '../packages/cell-sentinels/commands'
import {catalogue,heroes,invested,lockReason,paths,preview,refund,resolve,type Build,type Hero,type Path} from '../packages/cell-sentinels/content'
import {at,crossesVessel,dist,fit,fork,gateDistance,lanes,locationError,nearest,pump,routes} from '../packages/cell-sentinels/geometry'
import {canTarget,intervals,linkable,placeError,reaches} from '../packages/cell-sentinels/coverage'
import {makeUnit,newWorld} from '../packages/cell-sentinels/world'
import {hit,intercept,open,spawn} from '../packages/cell-sentinels/outcomes'

test('one graph, fork, merge, pump, whole discs, exact tangency and tight inner bend',()=>{
  const box=(x:number,y:number,r=24)=>locationError({x,y},r)
  assert.ok(routes.upper.length<routes.lower.length)
  for(const lane of lanes){
    assert.deepEqual(at(lane,fork),{x:188,y:405})
    assert.deepEqual(at(lane,routes[lane].merge),{x:1008,y:405})
    assert.equal(locationError(at(lane,routes[lane].length),0),'On vessel')
    for(let d=0;d<routes[lane].length;d+=3.2){
      assert.ok(Math.abs(nearest(at(lane,d),lane).d-d)<1e-6)
    }
  }
  assert.equal(box(188,405),'On vessel')
  assert.equal(box(1008,405),'On vessel')
  assert.equal(box(1150,405),'On vessel')
  assert.equal(box(pump.x,pump.y-79.99),'On vessel')
  assert.equal(box(82,354),'On vessel')
  assert.equal(box(82,339),'')
  assert.equal(box(82,339.001),'On vessel')
  assert.equal(box(24,24),'')
  assert.equal(box(23.9,24),'Outside field')
  assert.equal(box(1180,780),'Outside field')
  assert.equal(box(602,407,30),'')
  assert.equal(box(602,404,30),'On vessel')
  assert.equal(locationError({x:100,y:100},30,[{x:154,y:100,radius:24}]),'')
  assert.equal(locationError({x:100,y:100},30,[{x:153.99,y:100,radius:24}]),'Too close')
  assert.equal(box(NaN,0),'Outside field')
})

test('projection round trips with letterboxing, fractional dimensions and a screen-space touch offset',()=>{
  for(const [width,height] of [[1200,810],[890,940],[1749,501],[331.5,274.28]]){
    const frame=fit({width,height,left:13.1,top:52.6})
    const p={x:615.38,y:407.06},q=frame.screen(p)
    for(const dpr of [1,1.5,2,3])for(const offset of [0,51]){
      const world=frame.world({x:q.x*dpr/dpr,y:q.y*dpr/dpr+offset},offset)
      assert.ok(dist(world,p)<1e-7)
      assert.equal(placeError(newWorld(),'Gulp',world),'')
    }
  }
})

test('two Pips keep IDs, gear, policy, cooldown and transaction history separate',()=>{
  const battle=new Battle(),w=battle.w
  const a={x:419.183,y:335.03}, b={x:586.72,y:406.53}
  for(const p of [a,b])assert.equal(battle.command({type:'place',hero:'Pip',p}),'')
  const [left,right]=w.units
  assert.notEqual(left.id,right.id)
  assert.equal(left.x,a.x)
  assert.equal(right.y,b.y)
  const request={type:'upgrade',id:left.id,path:1,tier:1} as const
  left.cooldown=.61
  assert.equal(battle.command(request),'')
  assert.equal(battle.command(request),'Tier changed')
  assert.equal(battle.command({type:'upgrade',id:right.id,path:0,tier:1}),'')
  assert.equal(battle.command({type:'policy',id:left.id,policy:'Closest'}),'')
  assert.equal(left.cooldown,.61)
  assert.equal(right.cooldown,0)
  assert.equal(right.policy,'First')
  assert.equal(left.stats.reach,240)
  assert.equal(right.stats.reach,200)
  assert.equal(right.stats.targets,2)
  assert.equal(w.wallet,145)
  assert.equal(battle.command({type:'place',hero:'Mito',p:{x:60,y:60}}),'Insufficient ATP')
  assert.equal(battle.command({type:'sell',id:right.id}),'')
  assert.equal(w.wallet,145+84)
  assert.equal(battle.command({type:'undo'}),'')
  assert.equal(battle.w.wallet,145)
  assert.deepEqual(battle.w.units[1].build,[1,0,0])
  assert.equal(battle.command({type:'launch'}),'')
  assert.equal(battle.canUndo,false)
  assert.notEqual(battle.command({type:'sell',id:left.id}),'')
  assert.equal(battle.command({type:'upgrade',id:left.id,path:1,tier:2}),'')
  assert.equal(battle.w.wallet,100)
  assert.equal(battle.retry(),true)
  assert.equal(battle.w.wallet,145)
})

test('all 150 authored names and all legal tuples are reachable in either purchase order',()=>{
  const names=new Set<string>()
  const source=readFileSync(new URL('../docs/Cell-Sentinels/EVOLUTIONS.md',import.meta.url),'utf8')
  for(const hero of heroes){
    for(const path of catalogue[hero].paths){
      assert.equal(path.tiers.length,5)
      for(const tier of path.tiers){
        assert.ok(source.includes('**'+tier.name+'**'),tier.name)
        assert.ok(tier.cost>0&&tier.effect)
        names.add(tier.name)
      }
    }
    for(let a=0;a<=5;a++)for(let b=0;b<=5;b++)for(let c=0;c<=5;c++){
      const target:Build=[a,b,c]
      const legal=target.filter(Boolean).length<=(hero==='Mito'?1:2)&&target.filter(v=>v>2).length<=1
      let final
      for(const order of [paths,[2,1,0],[1,0,2],[1,2,0],[0,2,1],[2,0,1]] as readonly (readonly Path[])[]){
        let spent=catalogue[hero].price,build:Build=[0,0,0],blocked=false
        for(const i of order)for(let tier=1;tier<=target[i];tier++){
          const v=preview(hero,build,i,3000,tier)
          if(v.reason){blocked=true;break}
          build=v.candidate
          spent+=v.next.cost
        }
        assert.equal(!blocked,legal)
        if(legal){
          assert.equal(spent,invested(hero,target))
          assert.equal(refund(spent),Math.floor(spent*.8))
          const stats=resolve(hero,build)
          assert.equal(stats.layers.length,a+b+c)
          if(final)assert.deepEqual(stats,final)
          final=stats
        }
      }
    }
  }
  assert.equal(names.size,150)
  assert.ok(lockReason('Rocco',[1,1,0],2))
  assert.ok(lockReason('Gulp',[2,3,0],0))
  assert.ok(lockReason('Mito',[0,1,0],2))
  assert.ok(lockReason('Gulp',[0,0,0],1,2))
  assert.ok(lockReason('Zip',[1,0,0],0,1))
})

test('price examples, alternate builds and the no-bank budget derive from actual incremental costs',()=>{
  const cost=(hero:Hero,a=0,b=0,c=0)=>invested(hero,[a,b,c])
  assert.deepEqual([cost('Gulp',5,2),cost('Gulp',2,5),cost('Gulp',2,0,5)],[670,600,675])
  assert.deepEqual([cost('Rocco'),cost('Gulp',2),cost('Boomi',2),cost('Pip',0,2),cost('Raze')],[140,165,180,155,120])
  assert.equal(360-cost('Gulp')-cost('Zip')-cost('Rocco'),50)
  assert.equal(50+2*120-cost('Atlas')-cost('Raze'),70)
  assert.equal(cost('Gulp',2,5)+cost('Zip',0,2,3)+cost('Rocco',2,0,3)+cost('Atlas',3)+cost('Raze',2)+cost('Boomi',2),1920)
  assert.equal(360+14*120,2040)
})

test('Pip 220 from a bend and Rocco 270 from the other stretch, with overlays matching the predicate',()=>{
  const w=newWorld()
  for(const hero of ['Pip','Rocco'] as const){
    const isPip=hero==='Pip',r=isPip?220:270
    const point=isPip?{x:569-Math.sqrt(r*r-167*167),y:333}:{x:580,y:230}
    const u=makeUnit(hero,point,1)
    w.wallet=isPip?30:40
    assert.equal(locationError(point,catalogue[hero].footprint),'')
    const d=nearest({x:isPip?569:580,y:500},'lower').d
    const foe=spawn(w,'Blip','lower',d)
    assert.ok(Math.abs(dist(foe,u)-r)<.001)
    const before=structuredClone(w)
    const short=preview(hero,u.build,0,w.wallet)
    const long=preview(hero,u.build,1,w.wallet)
    assert.equal(long.balance,0)
    assert.ok(intervals(u,'upper').length)
    for(const v of [u,{...u,stats:short.stats},{...u,stats:long.stats}]){
      const covers=intervals(v,'lower').some(s=>s.start<=d&&s.end>=d)
      assert.equal(covers,v.stats===long.stats)
      assert.equal(canTarget(w,v,foe),covers)
    }
    assert.deepEqual(w,before)
    assert.ok(preview(hero,u.build,1,0).reason)
  }
  const atlas=makeUnit('Atlas',{x:80,y:250},1,[1,0,0])
  const target={x:260,y:250}
  atlas.aim=Math.PI/3
  assert.equal(reaches(atlas,target),false)
  assert.equal(reaches({...atlas,stats:resolve('Atlas',[2,0,0])},target),true)
  const bat=makeUnit('Vesper',atlas,2,[1,0,0])
  assert.equal(bat.stats.sight,200)
  assert.equal(reaches(bat,target),false)
  const helio=makeUnit('Helio',atlas,3)
  w.units=[helio,makeUnit('Raze',target,4)]
  assert.equal(linkable(w,helio).length,0)
  assert.equal(linkable(w,{...helio,stats:resolve('Helio',[1,0,0])}).length,1)
  const boomi=makeUnit('Boomi',atlas,5,[2,0,0])
  assert.equal(boomi.stats.burst,48)
  assert.equal(reaches(boomi,target),false)
  assert.equal(reaches(boomi,{x:245,y:250}),true)
})

test('High Ground requires two distinct ray intervals, including with Long Barrel. No bonus over a join',()=>{
  const u=makeUnit('Rocco',{x:580,y:230},1,[0,0,1])
  const far={x:580,y:500}
  assert.equal(crossesVessel(u,far),true)
  assert.equal(reaches(u,far),true)
  assert.equal(reaches({...u,stats:resolve('Rocco',[0,0,0])},far),false)
  assert.equal(crossesVessel({x:50,y:145},{x:50,y:405}),false)
  assert.equal(reaches({...u,x:50,y:145},{x:50,y:405}),false)
  assert.equal(crossesVessel({x:188,y:300},{x:188,y:405}),false)
  const v=makeUnit('Rocco',{x:580,y:175},1,[0,1,1])
  assert.equal(v.stats.highGround,345)
  assert.equal(reaches(v,far),true)
  const d=nearest(far,'lower').d
  assert.ok(intervals(v,'lower').some(s=>d>=s.start&&d<=s.end))
})

test('a second perch reserves two bases, a beacon reserves neither, sale clears both',()=>{
  const b=new Battle()
  b.w.wallet=2000
  for(const [i,hero] of (['Vesper','Atlas'] as const).entries()){
    assert.equal(b.command({type:'place',hero,p:{x:100+400*i,y:99}}),'')
    for(let tier=1;tier<=(i?4:3);tier++)assert.equal(b.command({type:'upgrade',id:i+1,path:i?0:1,tier}),'')
  }
  const anchor={x:820,y:410}
  assert.equal(b.command({type:'perch',id:1,p:anchor}),'')
  assert.equal(validPlacement(b.w,{type:'place',hero:'Gulp',p:anchor}),'Too close')
  assert.equal(b.command({type:'beacon',id:2,p:{x:100,y:99}}),'')
  assert.equal(b.command({type:'sell',id:1}),'')
  for(const p of [anchor,{x:100,y:99}])assert.equal(validPlacement(b.w,{type:'place',hero:'Gulp',p}),'')
})

test('closed defences, Recall ownership, three charges, a sold source and no boss spillover',()=>{
  const b=new Battle(),w=b.w
  b.command({type:'place',hero:'Rocco',p:{x:60,y:100}})
  const u=w.units[0]
  const foe=spawn(w,'Capsulo','upper',70)
  assert.equal(hit(w,foe,u,500).dealt,0)
  assert.equal(open(w,foe,u,'Peel'),true)
  assert.equal(open(w,foe,u,'Peel'),false)
  assert.ok(b.command({type:'recall',lane:'upper',counter:'Peel'}))
  w.available={...w.learned}
  b.command({type:'sell',id:u.id})
  assert.equal(b.command({type:'recall',lane:'upper',counter:'Peel'}),'')
  assert.equal(w.recall[0].hero,'Rocco')
  foe.d=gateDistance
  assert.equal(intercept(w,foe),false)
  const boss=spawn(w,'Prince','upper',gateDistance-1)
  boss.d++
  assert.equal(intercept(w,boss),false)
  assert.equal(w.recall[0].charges,3)
  for(let i=0;i<4;i++){
    const e=spawn(w,'Capsulo','upper',gateDistance-1)
    e.d++
    assert.equal(intercept(w,e),i<3)
    assert.equal(intercept(w,e),false)
    assert.equal(e.hp,e.maxHp)
  }
  assert.equal(w.recall[0].charges,0)
  for(const [i,counter] of (['Peel','Reveal','Extract'] as const).entries()){
    assert.equal(boss.act,i)
    assert.equal(boss.protection,counter)
    assert.equal(hit(w,boss,u,1e6).dealt,0)
    assert.equal(open(w,boss,u,counter),true)
    const hp=boss.hp
    const result=hit(w,boss,u,1e6)
    assert.equal(result.dealt,hp)
    assert.equal(result.killed,i===2)
    if(i<2){
      assert.equal(boss.hp,boss.maxHp)
      assert.equal(open(w,boss,u,boss.protection!),false)
      w.time+=2
    }
  }
})
