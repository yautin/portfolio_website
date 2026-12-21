import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {Battle,type Command} from '../packages/cell-sentinels/commands'
import {Desk} from '../packages/cell-sentinels/desk'
import {at,gateDistance,routes} from '../packages/cell-sentinels/geometry'
import {hit,moveTo,open,runResult,spawn} from '../packages/cell-sentinels/outcomes'
import {speedBonus} from '../packages/cell-sentinels/combat'
import type {Hero,Path} from '../packages/cell-sentinels/content'
import type {Unit} from '../packages/cell-sentinels/world'
import {neutral} from '../packages/input/controls'
import {defaultPrefs} from '../packages/platform/settings'

function accept(b:Battle,cmd:Command){
  assert.equal(b.command(cmd),'',JSON.stringify(cmd))
}
function reject(b:Battle,cmd:Command){
  const before=structuredClone(b.w)
  assert.notEqual(b.command(cmd),'',JSON.stringify(cmd))
  assert.deepEqual(b.w,before)
}

type Entry={w:number;t:number;cmd:Command}
// A tape contains only player inputs, in their original order. The faster
// replay drops to one substep to land on any odd-tick action exactly.
function replay(name:'no-bank'|'vault'|'courier',fast:boolean){
  const tape:Entry[]=JSON.parse(readFileSync(new URL('./sentinels/'+name+'.json',import.meta.url),'utf8'))
  const desk=new Desk(),b=desk.battle,w=b.w
  const idle=neutral(),prefs=defaultPrefs(false,fast)
  desk.show('roster')
  const phases:string[]=[],balances:number[]=[]
  let casts=0,previousClear=0
  const spend=()=>w.units.reduce((sum,u)=>sum+u.spent,0)
  assert.equal(w.wallet,360)
  assert.equal(w.hearts,12)
  assert.equal(prefs.assist,false)
  function advance(next?:Entry){
    assert.ok(w.tick<90*60,'stalled on wave '+w.wave)
    const previous=w.wallet,paid=w.bank.paid
    if(fast){
      desk.speed=next&&next.w===w.wave&&next.t-w.tick===1?1:2
      desk.step(idle,prefs)
    }else b.advance()
    if(w.state==='running'){
      assert.equal(w.wallet,previous)
      assert.equal(w.bank.paid,paid)
    }else{
      assert.equal(w.cleared,balances.length+1)
      const seconds=w.elapsed-previousClear
      // The two benchmark teams are paced around 25–35 s. The Courier
      // team's early Boomi can intercept the last group near the inlet.
      const fastClear=w.cleared===15||name==='courier'&&[1,2,9,10].includes(w.cleared)
      assert.ok(seconds>=(fastClear?20:24.9)&&seconds<=35,name+' wave '+w.cleared+' took '+seconds+' s')
      previousClear=w.elapsed
      assert.equal(w.wallet-previous-(w.bank.paid-paid),w.cleared<15?120:0)
      balances.push(w.wallet+spend()-w.bank.paid)
      assert.equal(b.canRetry,false)
    }
    const boss=w.enemies.find(e=>e.kind==='Prince')
    if(boss){
      const phase=boss.act+' '+(boss.protection??'exposed')
      if(phases.at(-1)!==phase)phases.push(phase)
      if(w.time<boss.immuneUntil-1e-6){
        assert.ok(boss.protection)
        assert.equal(boss.hp,boss.maxHp)
      }
    }
  }
  for(const row of tape){
    while(w.state==='running'&&(w.wave<row.w||w.tick<row.t))advance(row)
    assert.deepEqual([w.wave,w.tick],[row.w,row.t])
    accept(b,row.cmd)
    assert.equal(w.wallet+spend(),360+120*w.cleared+w.bank.paid)
    if(row.cmd.type==='cast')casts++
    if(name==='no-bank'){
      if(row.w===1&&row.cmd.type==='launch')assert.equal(w.wallet,50)
      if(row.w===3&&row.cmd.type==='place'&&row.cmd.hero==='Raze')assert.equal(w.wallet,70)
      if(row.w===14&&row.cmd.type==='launch'){
        assert.deepEqual(w.units.map(u=>u.hero+u.build.join('')),['Gulp250','Zip023','Rocco203','Atlas300','Raze200','Boomi200'])
        assert.equal(spend(),1920)
      }
    }
  }
  while(w.state==='running')advance()
  assert.equal(w.state,'won')
  assert.deepEqual(balances,Array.from({length:15},(_,i)=>360+120*Math.min(i+1,14)))
  assert.deepEqual(phases,['0 Peel','0 exposed','1 Reveal','1 exposed','2 Extract','2 exposed'])
  assert.equal(w.learned.Peel,name==='courier'?'Boomi':'Rocco')
  assert.equal(w.learned.Reveal,name==='courier'?'Vesper':'Atlas')
  assert.equal(w.learned.Extract,name==='no-bank'?'Raze':'Pip')
  assert.equal(b.retry(),false)
  assert.equal(w.effects.filter(effect=>effect.type==='win').length,1)
  const won=structuredClone(w)
  b.advance()
  assert.deepEqual(w,won)
  return {won,casts}
}

test('The no-bank and Vault logs beat all 15 authored waves at 1× and 2× with identical results',()=>{
  for(const name of ['no-bank','vault'] as const){
    const result=replay(name,false)
    assert.deepEqual(replay(name,true),result)
    const {won:w,casts}=result
    if(name==='no-bank'){
      assert.ok(casts>0)
      assert.equal(w.units.some(u=>u.hero==='Mito'),false)
      assert.deepEqual([w.hearts,w.wallet,w.bank.paid,w.intercepts],[3,0,0,20])
      assert.deepEqual(runResult(w),{score:3460,medal:1,time:w.elapsed})
    }else{
      assert.equal(casts,0)
      assert.equal(w.bank.clears,14)
      assert.deepEqual(w.units.find(u=>u.hero==='Mito')?.build,[0,5,0])
      assert.deepEqual([w.hearts,w.wallet,w.bank.paid,w.intercepts],[6,115,510,14])
      assert.deepEqual(runResult(w),{score:3860,medal:2,time:w.elapsed})
    }
  }
})

test('Courier and Rally can earn gold without losing a heart. Withholding those casts loses the same formation',()=>{
  const run=replay('courier',false)
  assert.deepEqual(replay('courier',true),run)
  const {won:w,casts}=run
  assert.deepEqual([w.hearts,w.wallet,w.bank.paid,w.intercepts,casts],[12,82,532,5,9])
  assert.equal(new Set(w.units.map(u=>u.hero)).size,10)
  assert.equal(w.units.find(u=>u.id===w.captain)?.hero,'Helio')
  assert.ok(w.units.every(u=>u.hero==='Mito'||u.assists+u.kills+u.opened>0))
  assert.deepEqual(runResult(w),{score:4265,medal:3,time:w.elapsed})
  const tape:Entry[]=JSON.parse(readFileSync(new URL('./sentinels/courier.json',import.meta.url),'utf8'))
  const control=new Battle()
  for(const {cmd} of tape){
    if(cmd.type==='cast')continue
    if(control.w.state==='lost')break
    accept(control,cmd)
    while(control.w.state==='running')control.advance()
  }
  assert.equal(control.w.state,'lost')
  assert.equal(control.w.wave,14)
  assert.equal(runResult(control.w).medal,0)
})

test('First playable through wave 7: cash out for Rescue, branch the second Pip and replay a learned opener',()=>{
  const b=new Battle(),w=b.w
  const place=(hero:Hero,x:number,y:number)=>{
    accept(b,{type:'place',hero,p:{x,y}})
    return w.units.at(-1)!
  }
  const clear=()=>{
    accept(b,{type:'launch'})
    while(w.state==='running'){assert.ok(w.tick<60*60);b.advance()}
    assert.equal(w.state,'planning')
  }
  place('Mito',608,149)
  place('Gulp',606,407)
  place('Zip',1060,319)
  clear()
  place('Rocco',290,405)
  clear()
  assert.equal(w.bank.pearls,2)
  assert.equal(w.wallet,140)
  accept(b,{type:'draw',method:'withdraw'})
  assert.equal(w.wallet,190)
  const pip=place('Pip',510,408)
  buy(b,pip,1,2)
  assert.equal(pip.stats.reach,240)
  assert.equal(w.wallet,35)
  clear()
  const atlas=place('Atlas',840,405)
  accept(b,{type:'aim',id:atlas.id,p:{x:1010,y:406}})
  accept(b,{type:'recall',counter:'Peel',lane:'upper'})
  clear()
  const raze=place('Raze',1095,495)
  accept(b,{type:'captain',id:raze.id})
  clear()
  const other=place('Pip',696,411)
  buy(b,other,0,1)
  clear()
  accept(b,{type:'recall',counter:'Reveal',lane:'lower'})
  clear()
  assert.deepEqual(w.available,{Peel:'Rocco',Reveal:'Atlas',Extract:'Pip'})
  assert.equal(w.hearts,12)
  assert.equal(w.bank.paid,170)
  assert.ok(w.intercepts>0)
  assert.deepEqual([pip.build,other.build],[[0,2,0],[1,0,0]])
  assert.equal(w.cleared,7)
})

// Short artificial schedules below isolate changes at the exact command,
// travel and settlement ticks. They do not modify the shared wave data.
function begin(b:Battle){
  accept(b,{type:'launch'})
  b.w.queue=[{kind:'Blip',tick:1200,lane:'upper'}]
}
function finish(b:Battle){
  b.w.queue=[]
  b.advance()
  assert.equal(b.w.state,'planning')
}
function fixture(waves=0){
  const b=new Battle()
  for(let i=0;i<waves;i++){begin(b);finish(b)}
  return b
}
function deploy(b:Battle,hero:Hero){
  accept(b,{type:'place',hero,p:{x:60+100*b.w.units.length,y:45}})
  return b.w.units.at(-1)!
}
function buy(b:Battle,u:Unit,path:Path,to:number){
  for(let tier=u.build[path]+1;tier<=to;tier++)accept(b,{type:'upgrade',id:u.id,path,tier})
}
const cast=(id:number,second=false):Command=>({type:'cast',id,p:at('upper',610),second})
function both(b:Battle){
  const id=b.w.captain!
  accept(b,cast(id))
  for(let i=0;i<239;i++)b.advance()
  reject(b,cast(id,true))
  b.advance()
  reject(b,cast(id))
  accept(b,cast(id,true))
  assert.equal(b.w.casts,2)
  reject(b,cast(id,true))
}

test('Only the selected captain can cast. Three confirmed second casts lock exactly one wave',()=>{
  const b=fixture(),captain=deploy(b,'Zip'),other=deploy(b,'Pip')
  reject(b,cast(captain.id))
  for(let heat=1;heat<=3;heat++){
    begin(b)
    assert.equal(b.w.locked,false)
    reject(b,{type:'captain',id:other.id})
    reject(b,cast(other.id))
    reject(b,cast(captain.id,true))
    both(b)
    assert.equal(b.w.heat,heat)
    finish(b)
  }
  assert.equal(b.w.locked,true)
  accept(b,{type:'captain',id:other.id})
  begin(b)
  reject(b,cast(other.id))
  assert.equal(b.w.casts,0)
  finish(b)
  assert.equal(b.w.heat,0)
  assert.equal(b.w.locked,false)
  begin(b)
  both(b)
  finish(b)
  assert.equal(b.w.heat,1)
  begin(b)
  accept(b,cast(other.id))
  finish(b)
  assert.equal(b.w.heat,0)
})

test('Retry reverses pending heat, preserves a forced cooldown and never cools a wave twice',()=>{
  const b=fixture()
  const zip=deploy(b,'Zip')
  for(let i=0;i<2;i++){begin(b);both(b);finish(b)}
  const warm=structuredClone(b.w)
  begin(b);both(b)
  assert.equal(b.w.heat,3)
  assert.equal(b.retry(),true)
  assert.deepEqual(b.w,warm)
  begin(b);both(b);finish(b)
  const locked=structuredClone(b.w)
  begin(b)
  reject(b,cast(zip.id))
  assert.equal(b.retry(),true)
  assert.deepEqual(b.w,locked)
  begin(b)
  reject(b,cast(zip.id))
  finish(b)
  assert.equal(b.w.heat,0)
  assert.equal(b.w.locked,false)
  assert.equal(b.retry(),false)
})

test('Aiming freezes both substeps, and cancelling the first or second cast spends nothing',()=>{
  const desk=new Desk(),b=desk.battle
  const captain=deploy(b,'Zip')
  begin(b)
  desk.toggleSpeed()
  const prefs=defaultPrefs()
  for(const second of [false,true]){
    const before=structuredClone(b.w)
    desk.startIntent('cast')
    assert.equal(desk.aiming,true)
    desk.cursor=at('lower',609)
    assert.equal(desk.aimArea?.lane,'lower')
    for(let i=0;i<32;i++)desk.step(neutral(),prefs)
    assert.equal(desk.error,'')
    desk.leave()
    assert.equal(desk.aiming,false)
    assert.deepEqual(b.w,before)
    accept(b,cast(captain.id,second))
    for(let i=0;i<120;i++)desk.step(neutral(),prefs)
  }
  assert.equal(b.w.tick,480)
  assert.equal(b.w.heat,1)
})

test('Cooling and Heat Sink remain run-wide across a sale, a second Helio and a forced cooldown',()=>{
  const b=fixture(6)
  const zip=deploy(b,'Zip'),first=deploy(b,'Helio')
  buy(b,first,1,4)
  begin(b);both(b);finish(b)
  assert.equal(b.w.heat,0)
  assert.equal(b.w.heatSinkUsed,true)
  accept(b,{type:'sell',id:first.id})
  const second=deploy(b,'Helio')
  buy(b,second,1,5)
  second.links=[]
  for(let heat=1;heat<=3;heat++){
    begin(b);both(b);finish(b)
    assert.equal(b.w.heat,heat)
  }
  begin(b)
  assert.equal(speedBonus(b.w,zip),.2)
  reject(b,cast(zip.id))
  finish(b)
  assert.equal(speedBonus(b.w,zip),0)
  for(let i=0;i<2;i++){begin(b);both(b);finish(b)}
  assert.equal(b.w.heat,2)
  begin(b);finish(b)
  assert.equal(b.w.heat,0)
})

test('Recall remembers each original opener, adds a single live charge and keeps two different gates',()=>{
  const b=fixture(7),w=b.w
  const rocco=deploy(b,'Rocco'),atlas=deploy(b,'Atlas'),raze=deploy(b,'Raze')
  const first=deploy(b,'Pip'),second=deploy(b,'Pip'),gulp=deploy(b,'Gulp')
  buy(b,gulp,0,2)
  for(const u of [first,second])buy(b,u,2,3)
  begin(b)
  for(const [kind,counter,unit] of [['Capsulo','Peel',rocco],['Mimic','Reveal',atlas],['Hijack','Extract',raze]] as const){
    const e=spawn(w,kind,'lower')
    assert.equal(open(w,e,unit,counter),true)
    hit(w,e,unit,999)
  }
  assert.deepEqual(w.available,{})
  reject(b,{type:'recall',lane:'lower',counter:'Peel'})
  finish(b)
  const learned={Peel:'Rocco',Reveal:'Atlas',Extract:'Raze'}
  assert.deepEqual(w.available,learned)
  accept(b,{type:'sell',id:rocco.id})
  accept(b,{type:'recall',lane:'lower',counter:'Peel'})
  reject(b,{type:'recall',lane:'upper',counter:'Extract',second:true})
  assert.equal(w.recall[0].hero,'Rocco')
  begin(b)
  const wrong=spawn(w,'Mimic','lower',gateDistance-.1)
  const across=spawn(w,'Capsulo','upper',gateDistance-.1)
  const arrivals=Array.from({length:3},()=>spawn(w,'Capsulo','lower',gateDistance-.1))
  b.advance()
  assert.equal(wrong.protection,'Reveal')
  assert.equal(across.protection,'Peel')
  assert.equal(w.recall[0].charges,0)
  assert.equal(w.intercepts,3)
  assert.ok(arrivals.every(e=>!e.protection&&e.hp===e.maxHp))
  assert.equal(arrivals.filter(e=>e.tagUntil>0).length,1)
  buy(b,first,2,4)
  buy(b,second,2,4)
  assert.equal(w.recall[0].charges,1)
  moveTo(arrivals[0],gateDistance-.1)
  const fourth=spawn(w,'Capsulo','lower',gateDistance-.1)
  const missed=spawn(w,'Capsulo','lower',gateDistance-.1)
  b.advance()
  assert.equal(fourth.protection,null)
  assert.equal(missed.protection,'Peel')
  assert.equal(w.intercepts,4)
  assert.deepEqual(w.learned,learned)
  for(const e of w.enemies){
    if(e.protection)open(w,e,e.protection==='Reveal'?atlas:gulp,e.protection)
    hit(w,e,raze,999)
  }
  finish(b)
  assert.equal(w.recall[0].charges,4)
  buy(b,first,2,5)
  reject(b,{type:'recall',lane:'lower',counter:'Extract',second:true})
  reject(b,{type:'recall',lane:'upper',counter:'Peel',second:true})
  accept(b,{type:'recall',lane:'upper',counter:'Extract',second:true})
  assert.deepEqual(w.recall.map(g=>g.charges),[4,2])
  accept(b,{type:'sell',id:first.id})
  assert.deepEqual(w.recall.map(g=>g.charges),[4])
  accept(b,{type:'sell',id:second.id})
  assert.deepEqual(w.recall.map(g=>g.charges),[3])
  assert.deepEqual(w.available,learned)
})

test('Live and failed retries restore RNG, Recall, cooldowns, upgrades and each once-per-run flag',()=>{
  const b=fixture(5)
  const zip=deploy(b,'Zip'),mito=deploy(b,'Mito'),helio=deploy(b,'Helio'),rocco=deploy(b,'Rocco')
  buy(b,mito,0,3)
  buy(b,helio,1,4)
  begin(b)
  const shell=spawn(b.w,'Capsulo','lower')
  open(b.w,shell,rocco,'Peel')
  hit(b.w,shell,rocco,999)
  finish(b)
  accept(b,{type:'recall',lane:'lower',counter:'Peel'})
  accept(b,{type:'draw',method:'advance'})
  const before=structuredClone(b.w)
  function attempt(){
    begin(b)
    const w=b.w
    buy(b,w.units[0],0,1)
    const e=spawn(w,'Capsulo','lower',gateDistance-.1)
    both(b)
    assert.equal(w.recall[0].charges,2)
    assert.equal(w.heatSinkUsed,true)
    assert.equal(w.heat,0)
    assert.notEqual(w.seed,before.seed)
    assert.equal(w.wallet,before.wallet-20)
    return e
  }
  attempt()
  const live=structuredClone(b.w)
  assert.equal(b.retry(),true)
  assert.deepEqual(b.w,before)
  attempt()
  assert.deepEqual(b.w,live)
  spawn(b.w,'Prince','upper',routes.upper.length-.1)
  b.advance()
  assert.equal(b.w.state,'lost')
  assert.equal(b.w.bank.paid,before.bank.paid)
  assert.equal(b.w.cleared,before.cleared)
  assert.equal(b.retry(),true)
  assert.deepEqual(b.w,before)
  assert.equal(b.w.captain,zip.id)
  assert.equal(b.retry(),false)
  reject(b,{type:'draw',method:'advance'})
  const last=attempt()
  hit(b.w,last,b.w.units[0],999)
  finish(b)
  assert.equal(b.w.bank.paid,before.bank.paid)
  assert.equal(b.w.bank.advanced,false)
  assert.equal(b.w.heatSinkUsed,true)
  assert.equal(b.w.wallet,before.wallet-20+120)
  assert.equal(b.retry(),false)
})

test('Leaks cost one for a small foe or each segment, two for a heavy, and all hearts for the Prince',()=>{
  const b=fixture(),w=b.w
  begin(b)
  for(const [kind,cost] of [['Blip',1],['Sludge',2],['Wriggles',1],['Hijack',1]] as const){
    const hearts=w.hearts
    spawn(w,kind,'lower',routes.lower.length-.1)
    b.advance()
    assert.equal(w.hearts,hearts-cost)
    assert.ok(w.leak.includes(kind))
  }
  assert.match(w.leak,/Extract/)
  assert.deepEqual(w.learned,{})
  w.shield=1
  spawn(w,'Sludge','upper',routes.upper.length-.1)
  b.advance()
  assert.equal(w.hearts,6)
  assert.equal(w.shield,0)
  w.shield=1
  spawn(w,'Prince','upper',routes.upper.length-.1)
  b.advance()
  assert.equal(w.state,'lost')
  assert.equal(w.hearts,0)
  assert.equal(w.wallet,360)
})
