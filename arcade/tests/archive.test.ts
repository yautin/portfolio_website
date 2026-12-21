import test from 'node:test'
import assert from 'node:assert/strict'
import {archive,missingHistory} from '../../src/fun/legacy.js'
import {rewardWei} from '../../supabase/functions/_shared/rewards.ts'
import {gameIds} from '../packages/platform/types'

const demo={
  'immune-defense':{immuneDefenseProgress:'3',immuneDefenseStars:'{"1":{"stars":2},"2":{"stars":3}}'},
  microwell:{microwellBest:'{"easy":100,"normal":12188,"hard":null,"bonus":32}',microwellStats:'{"wins":17}'}
}
test('retired saves project exactly their original level identifiers and preserve recorded bests',()=>{
  const data=archive(demo)
  assert.deepEqual(data.claimable,[
    {game:'immune-defense',level:'1'},{game:'immune-defense',level:'2'},
    {game:'microwell',level:'easy'},{game:'microwell',level:'normal'}
  ])
  assert.equal(data.stars,5)
  assert.equal(data.wins,17)
  assert.deepEqual(data.times,[{mode:'easy',ms:100},{mode:'normal',ms:12188}])
  for(const item of data.claimable)assert.ok(rewardWei(item.game,item.level))
  for(const id of gameIds){
    for(const level of ['1','easy','hard'])assert.equal(rewardWei(id,level),null)
  }
})
test('minted and submitted are both settled, failed is still eligible',()=>{
  const output=archive(demo,[
    {game:'immune-defense',level:'1',status:'submitted'},
    {game:'microwell',level:'easy',status:'minted'},
    {game:'immune-defense',level:'2',status:'failed'}
  ])
  assert.deepEqual(output.claimable,[{game:'immune-defense',level:'2'},{game:'microwell',level:'normal'}])
  assert.equal(output.settled,2)
})
test('corrupt or unknown inputs neither grant extra claims nor change an account record',()=>{
  const stale=structuredClone(demo)
  stale['immune-defense'].immuneDefenseProgress='99'
  stale['immune-defense'].immuneDefenseStars='not valid'
  stale.microwell.microwellBest='{"easy":"win","normal":false,"hard":-1}'
  const data=archive(stale)
  assert.equal(data.stars,0)
  assert.equal(data.claimable.length,14)
  assert.deepEqual(data.claimable.at(-1),{game:'immune-defense',level:'14'})
  assert.deepEqual(missingHistory({'immune-defense':{}},demo),{microwell:demo.microwell})
  assert.deepEqual(missingHistory(demo,stale),{})
  assert.equal(archive({microwell:demo.microwell,'long-dog-grand-prix':demo['immune-defense']}).claimable.length,2)
})
