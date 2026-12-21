import {test} from 'node:test'
import assert from 'node:assert/strict'
import {title as crown} from '../packages/long-dog-grand-prix/crown/info'
import {bind,binding,preferences,defaultPrefs} from '../packages/platform/settings'
import {clearLines,recordKey,localModes,rememberBest} from '../packages/long-dog-grand-prix/crown/records'
import {Library} from '../packages/platform/library'
import {blank,readBook,storageKey,storeBook} from '../packages/platform/book'

test('conflicting keys swap cleanly and reserved keys stay reserved',()=>{
  const prefs=bind(crown,defaultPrefs(),'left','KeyD')
  assert.equal(binding(crown,prefs,'left'),'KeyD')
  assert.equal(binding(crown,prefs,'right'),'KeyA')
  assert.equal(bind(crown,prefs,'b','KeyP'),prefs)
  assert.equal(bind(crown,prefs,'a','Escape'),prefs)
  const bad=preferences({audio:{music:2.4,mute:'yes'},sensitivity:0,quality:'huge'})
  assert.equal(bad.audio.music,1)
  assert.equal(bad.audio.mute,false)
  assert.equal(bad.quality,'auto')
  assert.equal(bad.sensitivity,.55)
})
test('Drift swaps preserve Crownpaw recovery and older R bindings still work',()=>{
  const prefs=bind(crown,defaultPrefs(),'a','KeyR')
  assert.equal(binding(crown,prefs,'a'),'KeyR')
  assert.equal(binding(crown,prefs,'c'),'Space')
  const restore=bind(crown,prefs,'c','KeyR')
  assert.equal(binding(crown,restore,'a'),'Space')
  assert.equal(binding(crown,restore,'c'),'KeyR')

  const older=preferences({bindings:{[crown.id]:{a:'KeyR',left:'Space'}}})
  assert.equal(binding(crown,older,'c'),'KeyA')
  assert.equal(binding(crown,older,'left'),'Space')
  const edited=bind(crown,older,'a','KeyJ')
  assert.equal(binding(crown,edited,'c'),'KeyA')
  assert.equal(binding(crown,edited,'a'),'KeyJ')
})

test('a retired book only supplies the initial generation, never a stage, time or medal',()=>{
 const profile='guest:4',generation=120,id=crown.id
 const oldKey='arcade:book:1:'+profile+':'+id
 const archived=JSON.stringify({...blank(generation),results:{0:{time:2,medal:3,score:60},15:{time:90,medal:1,score:20}}})
 const slots={profile,generation},other={...slots,profile:'guest'}
 const keep={
  [oldKey]:archived,'midnight-garage':'prior','long-dog-grand-prix:tour:kart-1:guest%3A4:120:0':'cup',
  [recordKey(other,true)]:'other ghost',[recordKey({...slots,generation:200},true)]:'new ghost'
 }
 const oldTime=JSON.stringify({time:150,medal:2})
 const data:Record<string,string>={...keep,[recordKey(slots)]:oldTime,
  [recordKey({...slots,paint:1})]:oldTime,[recordKey({...slots,trial:true})]:oldTime,[recordKey(slots,true)]:'ghost'}
 const before=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:Object.defineProperties(data,{
  getItem:{value:(key:string)=>data[key]??null},setItem:{value:(key:string,v:string)=>{data[key]=v}},
  removeItem:{value:(key:string)=>{delete data[key]}}
 })})
 try{
  assert.notEqual(storageKey(id,profile),oldKey)
  assert.deepEqual(readBook(id,profile),blank(generation))
  assert.deepEqual(localModes(profile,generation),['Race','Expert','Trial'])
  assert.ok(storeBook(id,profile,blank(200)))
  clearLines(profile,200)
  assert.deepEqual(readBook(id,profile),blank(200))
  assert.deepEqual({...data},{...keep,[storageKey(id,profile)]:JSON.stringify(blank(200))})
 }finally{
  if(before)Object.defineProperty(globalThis,'localStorage',before)
  else Reflect.deleteProperty(globalThis,'localStorage')
 }
})

test('a full store can reuse the released ghost for a marker, and a stale tab cannot save over a reset',async t=>{
 const id=crown.id,profile='guest',l={profile,generation:0},marker=storageKey(id,profile)
 const ghost=recordKey(l,true),data:Record<string,string>={[ghost]:'1'.repeat(2048)}
 const before=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 let blocked=false
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:Object.defineProperties(data,{
  getItem:{value:(key:string)=>data[key]??null},
  setItem:{value:(key:string,v:string)=>{
   if(data[ghost]||blocked&&key===marker)throw Error('quota')
   data[key]=v
  }},
  removeItem:{value:(key:string)=>{delete data[key]}}
 })})
 t.after(()=>{
  if(before)Object.defineProperty(globalThis,'localStorage',before)
  else Reflect.deleteProperty(globalThis,'localStorage')
 })
 const disk={read:readBook,write:storeBook,available:()=>true}
 const library=new Library(profile,undefined,disk,(_,p,g)=>clearLines(p,g))
 await library.reset(id)
 const generation=library.snapshot().books[id].reset!
 const result={time:138,medal:1,score:0}
 assert.ok(generation>0)
 assert.equal(library.snapshot().volatile,false)
 assert.equal(rememberBest(l,result).stored,false)
 assert.equal(rememberBest({profile,generation},result).stored,true)
 const reloaded=new Library(profile,undefined,disk)
 assert.deepEqual(localModes(profile,reloaded.snapshot().books[id].reset),['Race'])
 blocked=true
 await library.reset(id)
 const newer=library.snapshot().books[id].reset!
 assert.equal(library.snapshot().volatile,true)
 assert.equal(rememberBest({profile,generation:newer},result).stored,false)
 assert.equal(data[recordKey({profile,generation:newer})],undefined)
})
