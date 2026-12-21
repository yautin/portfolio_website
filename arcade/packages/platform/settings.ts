import {clamp} from './math'
import {gameIds,type Action,type GameMeta,type Preferences} from './types'

const key='arcade:settings:1'
export const defaultPrefs=(touch=false,reduce=false):Preferences=>({
  audio:{master:.86,music:.89,fx:.84,ambience:.76,mute:false,soft:false},touch,
  quality:'auto',steering:'stick',reduce,assist:false,throttle:true,sensitivity:1,deadzone:.14,bindings:{}
})
export const autoThrottle=(p:Pick<Preferences,'touch'|'throttle'>)=>p.touch&&p.throttle
export const actions:Action[]=['left','right','up','down','a','b','c','d']
export const supported=(k:string)=>/^(Key[A-OQ-Z]|Digit[0-9]|ShiftLeft|ShiftRight|Space|Comma|Period|Slash|Semicolon|Quote|BracketLeft|BracketRight|Minus|Equal)$/.test(k)
const range=(n:unknown,v:number,min=0,max=1)=>typeof n==='number'&&Number.isFinite(n)?clamp(n,min,max):v
export function preferences(data:unknown,defaults=defaultPrefs()){
  if(!data||typeof data!=='object')return defaults
  const p=data as Partial<Preferences>
  const result={...defaults,audio:{...defaults.audio},bindings:{...defaults.bindings}}
  for(const k of ['touch','reduce','assist'] as const)if(typeof p[k]==='boolean')result[k]=p[k]
  if(p.steering==='buttons'||p.steering==='stick')result.steering=p.steering
  if('derby' in p && typeof p.throttle==='boolean')result.throttle=p.throttle
  if(p.quality==='high'||p.quality==='low'||p.quality==='auto')result.quality=p.quality
  result.sensitivity=range(p.sensitivity,1,.55,1.45)
  result.deadzone=range(p.deadzone,.14,.04,.38)
  for(const k of ['master','music','fx','ambience'] as const)result.audio[k]=range(p.audio?.[k],result.audio[k])
  for(const k of ['mute','soft'] as const)if(typeof p.audio?.[k]==='boolean')result.audio[k]=p.audio[k]
  for(const id of gameIds){
    const mapping:Partial<Record<Action,string>>={}
    for(const a of actions){
      const value=p.bindings?.[id]?.[a]
      if(value&&supported(value))mapping[a]=value
    }
    result.bindings[id]=mapping
  }
  return result
}
// A touchscreen attached to a mouse-first desktop should not opt the
// player into automatic acceleration. An explicit touch setting still wins.
export function devicePrefs(){
  return defaultPrefs(matchMedia('(pointer:coarse)').matches,matchMedia('(prefers-reduced-motion:reduce)').matches)
}
export function readSettings(){
  const base=devicePrefs()
  try{return preferences(JSON.parse(localStorage.getItem(key)||'null'),base)}
  catch{return base}
}
export function storeSettings(prefs:Preferences){
  try{
    let old
    try{old=JSON.parse(localStorage.getItem(key)||'null')?.bindings}catch{/* Replace corrupt preferences. */}
    const bindings={...old,...prefs.bindings}
    localStorage.setItem(key,JSON.stringify({...prefs,bindings,derby:true}))
  }catch{/* Keep the active in-memory preferences. */}
}
export function binding(game:GameMeta,p:Preferences,a:Action){
  const map=p.bindings[game.id]
  if(map?.[a])return map[a]
  let key=game.controls[a]?.[1]||''
  if(!map||game.id!=='long-dog-grand-prix'||(a!=='c'&&a!=='d'))return key
  // Older saves may already bind R or H. Follow the swaps back to the
  // key they freed for Recover or Brake.
  for(let i=0;i<actions.length;i++){
    const owner=actions.find(k=>map[k]===key)
    if(!owner||!game.controls[owner])break
    key=game.controls[owner][1]
  }
  return key
}
export function bind(game:GameMeta,p:Preferences,a:Action,code:string){
  if(!supported(code))return p
  const next={...p.bindings[game.id]}
  // Preserve inferred legacy keys before an edit can break their swap chain.
  if(game.id==='long-dog-grand-prix')for(const added of ['c','d'] as const){
    const key=game.controls[added]?.[1]
    if(key&&!next[added]&&Object.values(next).includes(key))next[added]=binding(game,p,added)
  }
  const previous=binding(game,p,a)
  const conflict=actions.find(k=>k!==a&&(binding(game,p,k)===code||
    (binding(game,p,k).startsWith('Shift')&&code.startsWith('Shift'))))
  if(conflict)next[conflict]=previous
  next[a]=code
  return {...p,bindings:{...p.bindings,[game.id]:next}}
}
