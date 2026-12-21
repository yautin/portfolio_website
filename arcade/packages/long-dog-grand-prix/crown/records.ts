import type {Launch,RecordBook,Result} from '../../platform/types'
import {readBook} from '../../platform/book'

type Slot=Pick<Launch,'profile'|'generation'> & Partial<Pick<Launch,'trial'|'paint'>>
export const version='royal-2'
export const storagePrefix=(profile:string)=>'long-dog-grand-prix:crownpaw-kingdom:'+version+':'+encodeURIComponent(profile)+':'
export function recordKey(l:Slot,line=false){
 return storagePrefix(l.profile)+(l.generation||0)+':'+(line?'ghost':l.trial?'trial':l.paint?'expert':'standard')
}

// All three local modes follow the same profile-specific reset generation.
export function crownBook(l:Slot):RecordBook{
 const book:RecordBook={version:1,reset:l.generation,stamp:0,results:{}}
 try{
  const row=JSON.parse(localStorage.getItem(recordKey(l))||'null')
  if(row&&Number.isFinite(row.time)&&row.time>0&&row.time<86400&&
   Number.isInteger(row.medal)&&row.medal>=0&&row.medal<=3){
   book.results[0]={time:row.time,medal:row.medal,score:0,...(l.trial?{trialTime:row.time,trialMedal:row.medal}:{})}
  }
 }catch{/* A denied storage area leaves a working race. */}
 return book
}

// The first reset may have failed to persist its marker, or a second
// tab may have reset the profile since we took the green light.
export const isCurrent=(l:Slot)=>(readBook('long-dog-grand-prix',l.profile).reset||0)===(l.generation||0)

export function rememberBest(l:Launch,r:Result,current=crownBook(l)){
 const best=crownBook(l).results[0]
 const was=current.results[0]
 const time=Math.min(r.time,best?.time??Infinity,was?.time??Infinity)
 const medal=Math.max(r.medal,best?.medal??0,was?.medal??0)
 const result={medal,time,score:0,...(l.trial?{trialTime:time,trialMedal:medal}:{})}
 let stored=false
 try{
  if(isCurrent(l)){
   localStorage.setItem(recordKey(l),JSON.stringify({time,medal}))
   stored=true
  }
 }catch{/* Keep the in-memory record for retries. */}
 return {stored,book:{...current,results:{0:result}}}
}


/** Delete only older mode slots and the matching ghost. A racing session
 * in another tab may already have saved a time under the new generation. */
export function clearLines(profile:string,generation:number){
 const base=storagePrefix(profile)
 for(const key of Object.keys(localStorage)){
  if(!key.startsWith(base))continue
  const match=/^(\d+):(standard|trial|expert|ghost)$/.exec(key.slice(base.length))
  if(match&&Number(match[1])<generation)localStorage.removeItem(key)
 }
}

export function localModes(profile:string,generation=0){
 return ['Race','Expert','Trial'].filter((_,i)=>
  crownBook({profile,generation,paint:i===1?1:0,trial:i===2}).results[0])
}
