import {idle,interpolate} from './physics'
import type {CarState,DrivePrefs} from './physics'
import type {Controls,Launch} from '../platform/types'
import {clamp} from '../platform/math'

const step=4
const keys=['s','u','speed','yaw','steer','roll'] as const
const width=keys.length
export type Ghost={revision:1;length:number;time:number;poses:Float32Array}
export function lookUp(g:Ghost,tick:number){
  const t=tick/step
  if(t<0||t*width>=g.poses.length)return
  const i=clamp(Math.floor(t),0,g.poses.length/width-1)
  const j=Math.min(g.poses.length/width-1,i+1)
  const sample=(n:number)=>{
    const c=idle()
    for(let k=0;k<width;k++)c[keys[k]]=g.poses[n*width+k]
    return c
  }
  return interpolate(sample(i),sample(j),t-i)
}
export class Tape {
  private log:{controls:Controls;prefs:DrivePrefs}[]=[]
  private samples:number[]=[]
  add(controls:Controls,options:DrivePrefs){
    const {sensitivity,assist,throttle}=options
    this.log.push({controls:{...controls},prefs:{sensitivity,assist,throttle}})
  }
  input(index:number){return this.log[index]}
  record(ticks:number,car:CarState){
    if(ticks>=0&&ticks%step===0)for(const key of keys)this.samples.push(car[key])
  }
  export(length:number,time:number):Ghost{
    return {revision:1,length,time,poses:Float32Array.from(this.samples)}
  }
}
// Keep a late write from a race on a second tab out of a newly reset garage.
const generationKey=(n=0)=>String(n).padStart(16,'0')
export const routeKey=(l:Launch)=>[l.profile,l.id,generationKey(l.generation),l.level].join(':')
async function openDB(){
  return await new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('midnight-garage',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('racing-lines')
    req.onblocked=()=>reject(Error('Local racing lines are busy'))
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>resolve(req.result)
  })
}
export async function readLine(launch:Launch,length:number){
  const db=await openDB()
  try{
    return await new Promise<Ghost|undefined>((resolve,reject)=>{
      const store=db.transaction('racing-lines').objectStore('racing-lines')
      const req=store.get(routeKey(launch))
      req.onsuccess=()=>{
        const g=req.result
        if(g?.revision===1&&g.length===length&&g.poses instanceof Float32Array&&g.poses.length%width===0&&
          g.poses.length>=width&&g.poses.length<50000&&g.poses.every(Number.isFinite))resolve(g)
        else resolve(undefined)
      }
      req.onerror=()=>reject(req.error)
    })
  }finally{db.close()}
}
async function write(change:(store:IDBObjectStore)=>void){
  const db=await openDB()
  try{
    await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction('racing-lines','readwrite')
      tx.oncomplete=()=>resolve()
      tx.onabort=()=>reject(tx.error)
      change(tx.objectStore('racing-lines'))
    })
  }finally{db.close()}
}
export function saveLine(launch:Launch,ghost:Ghost){
  return write(store=>{
    const key=routeKey(launch)
    const request=store.get(key)
    request.onsuccess=()=>{
      const g=request.result
      if(!g||g.revision!==1||g.length!==ghost.length||g.time>ghost.time)store.put(ghost,key)
    }
  })
}
export function clearLines(profile:string,generation:number){
  return write(store=>{
    const prefix=profile+':after-midnight:'
    store.delete(IDBKeyRange.bound(prefix,prefix+generationKey(generation),false,true))
  })
}
