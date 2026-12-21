import assert from 'node:assert/strict'
import {test} from 'node:test'
import {bankUnit,drawAmount,pulseBonus,schedule} from '../packages/cell-sentinels/bank'
import {speedBonus} from '../packages/cell-sentinels/combat'
import {Battle,type Command} from '../packages/cell-sentinels/commands'
import type {Path} from '../packages/cell-sentinels/content'
import {linkable} from '../packages/cell-sentinels/coverage'
import {routes} from '../packages/cell-sentinels/geometry'
import {spawn} from '../packages/cell-sentinels/outcomes'

function accept(b:Battle,cmd:Command){
  assert.equal(b.command(cmd),'',JSON.stringify(cmd))
}
function reject(b:Battle,cmd:Command){
  const before=structuredClone(b.w)
  assert.notEqual(b.command(cmd),'',JSON.stringify(cmd))
  assert.deepEqual(b.w,before)
}

// Isolate the settlement boundary. Only the enemy schedule is replaced.
// The campaign tapes in cell-campaigns.test.ts play all authored waves.
function clear(b:Battle,count=1){
  for(let i=0;i<count;i++){
    const w=b.w, wave=w.wave, balance=w.wallet, paid=w.bank.paid
    if(w.state==='planning')accept(b,{type:'launch'})
    w.queue=[]
    b.advance()
    assert.equal(w.cleared,wave)
    assert.equal(w.wallet,balance+w.bank.paid-paid+(wave===15?0:120))
    assert.equal(b.canRetry,false)
    const total=w.wallet
    b.advance()
    assert.equal(w.wallet,total)
  }
}
const point={x:100,y:75}
function upgrade(b:Battle,path:Path,to:number){
  const u=bankUnit(b.w)!
  for(let tier=u.build[path]+1;tier<=to;tier++)accept(b,{type:'upgrade',id:u.id,path,tier})
}
function deposit(path?:Path,tier=5){
  const b=new Battle()
  clear(b,2)
  accept(b,{type:'place',hero:'Mito',p:point})
  if(path!==undefined)upgrade(b,path,tier)
  return b
}

test('Mito bought before wave 3 has exactly 12 paid clears and never pays for the boss',()=>{
  for(const [path,gross] of [[undefined,360],[0,456],[1,510],[2,360]] as const){
    const b=deposit(path),w=b.w
    const spent=path===undefined?150:225
    assert.equal(w.wallet,600-spent)
    for(let i=0;i<12;i++){
      const s=schedule(w)
      assert.equal(w.wave,i+3)
      assert.equal(s.cyclesLeft,12-i)
      assert.equal(s.gross+w.bank.paid,gross)
      clear(b)
      assert.equal(w.bank.clears,i+1)
      const total=path===0?(i+1)*38:Math.floor((i+1)/4)*(path===1?170:120)
      assert.equal(w.bank.paid,total)
      assert.equal(w.bank.pearls,path===0?0:(i+1)%4)
    }
    assert.equal(w.wallet,2040-spent+gross)
    assert.equal(w.bank.paid,gross)
    assert.equal(schedule(w).cyclesLeft,0)
    reject(b,{type:'draw',method:'advance'})
    accept(b,{type:'launch'})
    assert.equal(w.bank.eligible,false)
    clear(b)
    assert.equal(w.state,'won')
    assert.equal(w.bank.clears,12)
    assert.equal(w.bank.paid,gross)
    assert.equal(w.wallet,2040-spent+gross)
    reject(b,{type:'launch'})
  }
})

test('Mito stays unique, moves atomically between waves, cannot captain and cannot be sold',()=>{
  const b=new Battle()
  const p={x:700,y:64}
  accept(b,{type:'place',hero:'Mito',p:point})
  const id=b.w.units[0].id
  assert.equal(b.w.captain,undefined)
  reject(b,{type:'place',hero:'Mito',p})
  reject(b,{type:'sell',id})
  reject(b,{type:'captain',id})
  reject(b,{type:'move',id,p:{x:188,y:405}})
  const original=structuredClone(b.w)
  accept(b,{type:'move',id,p})
  assert.equal(bankUnit(b.w)?.x,p.x)
  accept(b,{type:'undo'})
  assert.deepEqual(b.w,original)
  upgrade(b,1,1)
  for(const path of [0,2] as const)reject(b,{type:'upgrade',id,path,tier:1})
  accept(b,{type:'launch'})
  reject(b,{type:'move',id,p})
  reject(b,{type:'cast',id,p,second:false})
  clear(b)
  accept(b,{type:'move',id,p})
  assert.equal(b.w.bank.pearls,1)
})

test('Buying Mito during the wave cannot collect that clear, even with an immediate Courier upgrade',()=>{
  for(const courier of [false,true]){
    const b=new Battle()
    accept(b,{type:'launch'})
    accept(b,{type:'place',hero:'Mito',p:point})
    if(courier)upgrade(b,0,1)
    assert.equal(b.w.bank.eligible,false)
    assert.equal(schedule(b.w).cyclesLeft,13)
    clear(b)
    assert.equal(b.w.bank.clears,0)
    assert.equal(b.w.bank.paid,0)
    assert.equal(b.w.bank.pearls,0)
    clear(b)
    assert.equal(b.w.bank.clears,1)
    assert.equal(b.w.bank.paid,courier?32:0)
    assert.equal(b.w.bank.pearls,courier?0:1)
  }
})

test('Withdraw resets the cycle at face value, can be undone, and cannot be repeated or used live',()=>{
  const b=deposit()
  clear(b,2)
  accept(b,{type:'launch'})
  reject(b,{type:'draw',method:'withdraw'})
  clear(b)
  assert.equal(drawAmount(b.w,'withdraw'),75)
  const before=structuredClone(b.w)
  accept(b,{type:'draw',method:'withdraw'})
  assert.equal(b.w.wallet,before.wallet+75)
  assert.equal(b.w.bank.pearls,0)
  reject(b,{type:'draw',method:'withdraw'})
  accept(b,{type:'undo'})
  assert.deepEqual(b.w,before)
  accept(b,{type:'draw',method:'withdraw'})
  clear(b)
  assert.equal(b.w.bank.pearls,1)
  assert.equal(b.w.bank.paid,75)
  clear(b,3)
  assert.equal(b.w.bank.paid,195)
  assert.equal(b.w.bank.pearls,0)
  clear(b,5)
  assert.equal(b.w.wave,15)
  assert.equal(drawAmount(b.w,'withdraw'),25)
  accept(b,{type:'draw',method:'withdraw'})
  assert.equal(b.w.bank.paid,340)
})

test('Courier conversion releases principal once. Advance shifts one payment without duplicating it',()=>{
  const b=deposit()
  clear(b,3)
  const before=structuredClone(b.w)
  upgrade(b,0,1)
  assert.equal(b.w.wallet,before.wallet+75-10)
  assert.equal(b.w.bank.pearls,0)
  reject(b,{type:'draw',method:'withdraw'})
  accept(b,{type:'undo'})
  assert.deepEqual(b.w,before)
  for(const [i,payment] of [32,34,34,36,38].entries()){
    upgrade(b,0,i+1)
    assert.equal(schedule(b.w).perWave,payment)
    assert.equal(b.w.bank.paid,75)
    assert.equal(drawAmount(b.w,'advance'),i<2?0:payment)
  }
  const projected=schedule(b.w).gross
  const w=b.w
  accept(b,{type:'draw',method:'advance'})
  assert.equal(w.bank.paid,113)
  assert.ok(w.bank.advanced&&w.bank.advanceUsed)
  assert.equal(schedule(w).next,0)
  assert.equal(schedule(w).gross,projected-38)
  reject(b,{type:'draw',method:'advance'})
  clear(b)
  assert.equal(w.bank.paid,113)
  assert.equal(w.bank.advanced,false)
  assert.equal(w.bank.advanceUsed,true)
  reject(b,{type:'draw',method:'advance'})
  clear(b,8)
  assert.equal(w.bank.paid,75+projected)
  assert.equal(w.bank.pearls,0)
})

test('Vault bonuses change the fourth payout. Side Pocket debits settlement or an early close exactly once',()=>{
  const b=deposit(1,1),w=b.w
  for(const [i,payout] of [130,140,140,155,170].entries()){
    upgrade(b,1,i+1)
    assert.equal(schedule(w).next,payout)
    reject(b,{type:'draw',method:'side'})
  }
  clear(b,2)
  const before=schedule(w).gross
  accept(b,{type:'draw',method:'side'})
  assert.equal(w.bank.pearls,2)
  assert.equal(w.bank.spent,true)
  assert.equal(schedule(w).next,145)
  assert.equal(schedule(w).gross,before-25)
  assert.equal(drawAmount(w,'withdraw'),25)
  reject(b,{type:'draw',method:'side'})
  clear(b)
  reject(b,{type:'draw',method:'side'})
  clear(b)
  assert.equal(w.bank.paid,170)
  assert.equal(w.bank.pearls,0)
  assert.equal(w.bank.spent,false)
  clear(b,3)
  accept(b,{type:'draw',method:'side'})
  assert.equal(drawAmount(w,'withdraw'),50)
  accept(b,{type:'draw',method:'withdraw'})
  assert.equal(w.bank.paid,245)
  assert.equal(w.bank.pearls,0)
  assert.equal(w.bank.spent,false)
  reject(b,{type:'draw',method:'side'})
  clear(b)
  assert.equal(drawAmount(w,'side'),25)
})

test('Losing a fourth-pearl wave keeps the spent ring and cannot duplicate a payout on retry',()=>{
  const b=deposit(1)
  clear(b,3)
  accept(b,{type:'draw',method:'side'})
  const before=structuredClone(b.w)
  for(let i=0;i<2;i++){
    accept(b,{type:'launch'})
    spawn(b.w,'Prince','upper',routes.upper.length-.1)
    b.advance()
    assert.equal(b.w.state,'lost')
    assert.equal(b.w.bank.paid,25)
    assert.equal(b.w.wallet,before.wallet)
    assert.equal(b.retry(),true)
    assert.deepEqual(b.w,before)
    reject(b,{type:'draw',method:'side'})
  }
  clear(b)
  assert.equal(b.w.wallet,before.wallet+120+145)
  assert.equal(b.w.bank.paid,170)
  assert.equal(b.w.bank.clears,4)
  assert.equal(b.w.bank.pearls,0)
  assert.equal(b.retry(),false)
})

test('Pulse affects the nearest one, two or three eligible allies and its post-payout glow expires on the exact tick',()=>{
  for(const tier of [1,2,3,4,5]){
    const b=deposit(2,tier),w=b.w
    for(const p of [{x:160,y:75},{x:100,y:235},{x:290,y:75},{x:351,y:75}])
      accept(b,{type:'place',hero:'Zip',p})
    const [mito,...allies]=w.units
    const n=tier===1?1:tier<4?2:3
    assert.deepEqual(linkable(w,mito),allies.slice(0,tier<3?2:3))
    function verify(rate:number){
      for(const [i,ally] of allies.entries()){
        assert.ok(Math.abs(pulseBonus(w,ally)-(i<n?rate:0))<1e-9)
        assert.equal(speedBonus(w,ally),pulseBonus(w,ally))
      }
      assert.equal(pulseBonus(w,mito),0)
    }
    verify(0)
    for(let i=1;i<=3;i++){clear(b);verify(.05*i)}
    clear(b)
    assert.equal(w.bank.paid,120)
    assert.equal(w.bank.pearls,0)
    const duration=tier===5?6:tier>=3?4:0
    const glow=tier===5?.35:duration?.15:0
    verify(glow)
    if(!duration)continue
    accept(b,{type:'launch'})
    for(let i=0;i<duration*60-1;i++)b.advance()
    verify(glow)
    b.advance()
    verify(0)
  }
})
