import assert from 'node:assert/strict'
import test from 'node:test'
import {blank,decode,guest,record,resetBook,storageKey} from '../packages/platform/book'
import type {GameID,RecordBook} from '../packages/platform/types'
import {Library, type Cloud} from '../packages/platform/library'

const CP='long-dog-grand-prix',LL='last-lantern',CS='cell-sentinels'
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
  await profile.save(CS,0,a)
  await profile.save(LL,0,b)
  assert.equal(rows.size,0)
  const alice=new Library('alice',cloud,disk)
  await alice.sync()
  assert.deepEqual(alice.snapshot().books[CS],blank())
  assert.deepEqual(alice.guestRecords(),[LL,CS])
  await alice.importGuest()
  assert.deepEqual(alice.guestRecords(),[])
  assert.equal(rows.size,1)
  await alice.reset(LL)
  const other=new Library('bob',cloud,disk)
  await other.sync()
  assert.deepEqual(other.snapshot().books[CS],blank())
  assert.deepEqual(profile.snapshot().books[LL].results[0],b)
  const another=new Library('alice',cloud,memory())
  await another.sync()
  assert.deepEqual(another.snapshot().books[CS],blank())
  assert.deepEqual(alice.snapshot().books[CS].results[0],a)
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
test('a reset during an outstanding read beats the earlier generation and notifies once',async()=>{
  const {cloud,rows}=server()
  const events:unknown[]=[]
  const lib=new Library('p',cloud,memory(),(...args)=>events.push(args))
  await lib.save(LL,0,a)
  const old=lib.snapshot().books[LL]
  const previous=cloud.read
  let unblock!:()=>void
  const pending=new Promise<void>(resolve=>{unblock=resolve})
  cloud.read=async(...args)=>{const row=await previous(...args);await pending;return row}
  const pull=lib.sync()
  await Promise.resolve()
  const clear=lib.reset(LL)
  unblock()
  await Promise.all([clear,pull])
  const now=lib.snapshot().books[LL]
  assert.deepEqual(now.results,{})
  assert.equal(rows.get(storageKey(LL,'p'))?.data.reset,now.reset)
  assert.ok(now.reset!>old.stamp)
  assert.deepEqual(events,[[LL,'p',now.reset]])
})
test('a slow response is discarded after sign out, even when transport ignores abort',async()=>{
  const disk=memory(),{cloud}=server()
  await cloud.put('a',LL,record(blank(),0,a),null,new AbortController().signal)
  let end!:()=>void
  const slow=new Promise<void>(resolve=>{end=resolve})
  const lib=new Library('a',{...cloud,async read(...args){await slow;return cloud.read(...args)}},disk)
  const result=lib.sync()
  await Promise.resolve()
  lib.disconnect()
  const other=new Library('b',cloud,disk)
  await other.save(LL,0,b)
  end()
  await result
  assert.deepEqual(lib.snapshot().books[LL],blank())
  assert.deepEqual(disk.read(LL,'a'),blank())
  assert.deepEqual(disk.read(LL,'b').results[0],b)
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
  rows.set(storageKey(LL,'p'),{revision:'v9',data:future as RecordBook})
  await lib.save(LL,0,a)
  assert.equal(lib.snapshot().sync,'offline')
  assert.deepEqual(rows.get(storageKey(LL,'p'))?.data,future)
})
test('blocked storage leaves session play intact, same-profile tabs follow bests and resets',async()=>{
  const disk=memory()
  const protectedDisk={...disk,write:()=>false}
  const lib=new Library(guest,undefined,protectedDisk)
  await lib.save(LL,0,a)
  assert.equal(lib.snapshot().volatile,true)
  assert.deepEqual(lib.snapshot().books[LL].results[0],a)
  disk.write(LL,guest,record(blank(),0,b))
  lib.storage(storageKey(LL,'other'))
  assert.deepEqual(lib.snapshot().books[LL].results[0],a)
  lib.storage(storageKey(LL,guest))
  assert.deepEqual(lib.snapshot().books[LL].results[0],{...b,score:a.score})
  disk.write(LL,guest,resetBook(lib.snapshot().books[LL]))
  lib.storage(storageKey(LL,guest))
  assert.deepEqual(lib.snapshot().books[LL].results,{})
})
test('invalid levels, scores, memory flags and results are rejected',()=>{
  const invalid={...blank(),results:{0:{...b,memory:77},1:{...a,score:Infinity},2:{...a,time:-1},16:a,90:b}}
  assert.deepEqual(decode(LL,invalid).results,{0:{score:b.score,medal:b.medal,time:b.time,trialTime:b.trialTime}})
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
  assert.deepEqual(reads,[LL])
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
  assert.deepEqual(reads,[LL])
  await alice.sync()
  assert.deepEqual(reads,[LL,LL])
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

test('Kingdom follows local profile resets without importing or syncing retired records',async()=>{
  const disk=memory(),{cloud,rows}=server(),reads:GameID[]=[],events:unknown[]=[]
  const remote:Cloud={...cloud,async read(...args){reads.push(args[1]);return cloud.read(...args)}}
  const old=record(blank(7),0,b)
  disk.write(CP,guest,old)
  disk.write(CP,'p',blank(7))
  const profile=new Library('p',remote,disk,(...args)=>events.push(args))
  const tab=new Library('p',remote,disk)
  await profile.sync()
  assert.deepEqual(profile.guestRecords(),[])
  await profile.importGuest(CP)
  await profile.reset(CP)
  const generation=profile.snapshot().books[CP].reset!
  assert.ok(generation>7)
  assert.deepEqual(events,[[CP,'p',generation]])
  tab.storage(storageKey(CP,'p'))
  assert.deepEqual(tab.snapshot().books[CP],blank(generation))
  assert.deepEqual(disk.read(CP,guest),old)
  assert.deepEqual(reads,[LL])
  assert.equal(rows.size,0)
})
