import assert from 'node:assert/strict'
import test from 'node:test'
import {blank,decode,guest,record,resetBook,storageKey} from '../packages/platform/book'
import type {GameID,RecordBook} from '../packages/platform/types'
import {Library, type Cloud} from '../packages/platform/library'
import {routeKey} from '../packages/long-dog-grand-prix/replay'
import {testDrive} from './drive'

const AM='long-dog-grand-prix',LL='last-lantern',CS='cell-sentinels'
const a={score:800,time:139,medal:1},b={score:525,time:108,medal:2,memory:true,trialTime:82}
function memory(){
  const data=new Map<string,RecordBook>()
  return {
    data,
    available:()=>true,
    read:(id:GameID,profile:string)=>data.get(storageKey(id,profile))??blank(),
    write:(id:GameID,profile:string,book:RecordBook)=>{
      data.set(storageKey(id,profile),book)
      return true
    }
  }
}
function server(){
  let revision=0
  const rows=new Map<string,{revision:string;data:RecordBook}>()
  const cloud:Cloud={
    async read(user,id){return rows.get(storageKey(id,user))??null},
    async put(user,id,data,expected){
      const key=storageKey(id,user)
      if((rows.get(key)?.revision??null)!==expected)return false
      rows.set(key,{data,revision:String(++revision)})
      return true
    }
  }
  return {cloud,rows}
}
test('guest never touches a cloud row, account imports by choice and one title can reset independently',async()=>{
  const disk=memory(),{cloud,rows}=server()
  const profile=new Library(guest,cloud,disk)
  await profile.save(AM,0,a)
  await profile.save(LL,0,b)
  assert.equal(rows.size,0)
  const alice=new Library('alice',cloud,disk)
  await alice.sync()
  assert.deepEqual(alice.snapshot().books[AM],blank())
  assert.deepEqual(alice.guestRecords(),[AM,LL])
  await alice.importGuest()
  assert.deepEqual(alice.guestRecords(),[])
  assert.equal(rows.size,2)
  await alice.reset(LL)
  const other=new Library('bob',cloud,disk)
  await other.sync()
  assert.deepEqual(other.snapshot().books[AM],blank())
  assert.deepEqual(profile.snapshot().books[LL].results[0],b)
  const another=new Library('alice',cloud,memory())
  await another.sync()
  assert.deepEqual(another.snapshot().books[AM].results[0],a)
  assert.deepEqual(another.snapshot().books[LL].results,{})
  assert.ok(another.snapshot().books[LL].reset)
})
test('concurrent insert and update preserve the best of each run, bounded to one compact record',async()=>{
  const {cloud,rows}=server()
  const x=new Library('u',cloud,memory()),y=new Library('u',cloud,memory())
  await Promise.all([x.save(LL,0,a),y.save(LL,0,b)])
  await Promise.all([x.save(LL,1,a),y.save(LL,2,b)])
  await Promise.all([x.sync(),y.sync()])
  assert.deepEqual(x.snapshot(),y.snapshot())
  const {results}=x.snapshot().books[LL]
  assert.deepEqual(results[0],{...b,score:800})
  assert.deepEqual(results[1],a)
  assert.deepEqual(results[2],b)
  assert.equal(rows.size,1)
  for(let i=0;i<12;i++)await x.save(LL,i,b)
  assert.ok(Buffer.byteLength(JSON.stringify(x.snapshot().books[LL]))<4096)
})
test('a reset during an outstanding read beats the earlier generation, including local ghosts',async()=>{
  const {cloud,rows}=server()
  const events:unknown[]=[]
  const lib=new Library('p',cloud,memory(),(...args)=>events.push(args))
  await lib.save(AM,0,a)
  const old=lib.snapshot().books[AM]
  const previous=cloud.read
  let unblock!:()=>void
  const pending=new Promise<void>(resolve=>{unblock=resolve})
  cloud.read=async(...args)=>{const row=await previous(...args);await pending;return row}
  const pull=lib.sync()
  await Promise.resolve()
  const clear=lib.reset(AM)
  unblock()
  await Promise.all([clear,pull])
  const now=lib.snapshot().books[AM]
  assert.deepEqual(now.results,{})
  assert.equal(rows.get(storageKey(AM,'p'))?.data.reset,now.reset)
  assert.ok(now.reset!>old.stamp)
  assert.deepEqual(events,[[AM,'p',now.reset]])
  assert.notEqual(routeKey(testDrive(0)),routeKey({...testDrive(0),generation:now.reset}))
})
test('a slow response is discarded after sign out, even when transport ignores abort',async()=>{
  const disk=memory(),{cloud}=server()
  await cloud.put('a',AM,record(blank(),0,a),null,new AbortController().signal)
  let end!:()=>void
  const slow=new Promise<void>(resolve=>{end=resolve})
  const lib=new Library('a',{...cloud,async read(...args){await slow;return cloud.read(...args)}},disk)
  const result=lib.sync()
  await Promise.resolve()
  lib.disconnect()
  const other=new Library('b',cloud,disk)
  await other.save(AM,0,b)
  end()
  await result
  assert.deepEqual(lib.snapshot().books[AM],blank())
  assert.deepEqual(disk.read(AM,'a'),blank())
  assert.deepEqual(disk.read(AM,'b').results[0],b)
})
test('offline saves merge on reconnect and a later incompatible format is never replaced',async()=>{
  const disk=memory(),{cloud,rows}=server()
  const read=cloud.read
  cloud.read=async()=>{throw Error('offline')}
  const lib=new Library('p',cloud,disk)
  await lib.save(LL,0,a)
  assert.equal(lib.snapshot().sync,'offline')
  assert.deepEqual(disk.read(LL,'p').results[0],a)
  cloud.read=read
  await cloud.put('p',LL,record(blank(),0,b),null,new AbortController().signal)
  await lib.sync()
  assert.equal(lib.snapshot().sync,'synced')
  assert.deepEqual(disk.read(LL,'p').results[0],{...b,score:a.score})
  const future={...blank(),version:9}
  rows.set(storageKey(AM,'p'),{revision:'v9',data:future as RecordBook})
  await lib.save(AM,0,a)
  assert.equal(lib.snapshot().sync,'offline')
  assert.deepEqual(rows.get(storageKey(AM,'p'))?.data,future)
})
test('blocked storage leaves session play intact, same-profile tabs follow bests and resets',async()=>{
  const disk=memory()
  const protectedDisk={...disk,write:()=>false}
  const lib=new Library(guest,undefined,protectedDisk)
  await lib.save(AM,0,a)
  assert.equal(lib.snapshot().volatile,true)
  assert.deepEqual(lib.snapshot().books[AM].results[0],a)
  disk.write(AM,guest,record(blank(),0,b))
  lib.storage(storageKey(AM,'other'))
  assert.deepEqual(lib.snapshot().books[AM].results[0],a)
  lib.storage(storageKey(AM,guest))
  assert.deepEqual(lib.snapshot().books[AM].results[0],{...b,score:a.score})
  disk.write(AM,guest,resetBook(lib.snapshot().books[AM]))
  lib.storage(storageKey(AM,guest))
  assert.deepEqual(lib.snapshot().books[AM].results,{})
})
test('invalid levels, scores, memory flags and results are rejected',()=>{
  const invalid={...blank(),results:{0:{...b,memory:77},1:{...a,score:Infinity},2:{...a,time:-1},16:a,90:b}}
  assert.deepEqual(decode(AM,invalid).results,{0:{score:b.score,medal:b.medal,time:b.time,trialTime:b.trialTime}})
})

test('Capillary Crossing has one compact result per local profile, even when signed in',async()=>{
  const disk=memory(),{cloud,rows}=server(),reads:GameID[]=[]
  const remote:Cloud={...cloud,async read(...args){reads.push(args[1]);return cloud.read(...args)}}
  const visitor=new Library(guest,remote,disk)
  await visitor.save(CS,0,b)
  await visitor.save(CS,1,a)
  const best={time:b.time,score:b.score,medal:b.medal}
  const original=disk.read(CS,guest)
  assert.deepEqual(original.results,{0:best})
  assert.deepEqual(decode(CS,{...original,results:{0:{...best,medal:4}}}).results,{})
  const alice=new Library('alice',remote,disk)
  await alice.sync()
  assert.deepEqual(reads,[AM,LL])
  assert.deepEqual(alice.guestRecords(),[CS])
  assert.deepEqual(alice.snapshot().books[CS],blank())
  await alice.importGuest(CS)
  await alice.save(CS,0,a)
  const copy=disk.read(CS,'alice')
  assert.deepEqual(copy.results,{0:{...best,score:a.score}})
  assert.ok(Buffer.byteLength(JSON.stringify(copy))<1024)
  const second=new Library('alice',remote,disk)
  assert.deepEqual(second.snapshot().books[CS],copy)
  await alice.reset(CS)
  second.storage(storageKey(CS,'alice'))
  assert.deepEqual(second.snapshot().books[CS].results,{})
  assert.ok(second.snapshot().books[CS].reset!>copy.stamp)
  assert.deepEqual(disk.read(CS,guest),original)
  assert.deepEqual(disk.read(CS,'bob'),blank())
  assert.deepEqual(reads,[AM,LL])
  await alice.sync()
  assert.deepEqual(reads,[AM,LL,AM,LL])
  assert.equal(rows.size,0)
})

test('a full disk leaves Cell Sentinels results available in the current session only',async()=>{
  const disk=memory(),{cloud,rows}=server()
  const alice=new Library('alice',cloud,{...disk,write:()=>false})
  await alice.sync()
  await alice.save(CS,0,a)
  assert.equal(alice.snapshot().volatile,true)
  assert.deepEqual(alice.snapshot().books[CS].results[0],a)
  assert.deepEqual(disk.read(CS,'alice'),blank())
  assert.equal(rows.size,0)
})
