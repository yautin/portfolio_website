import type {Launch,RecordBook,Result} from '../../platform/types'

type Slot=Pick<Launch,'profile'|'generation'> & Partial<Pick<Launch,'trial'|'paint'>>
export const version='royal-2'
export const storagePrefix=(profile:string)=>'long-dog-grand-prix:crownpaw-kingdom:'+version+':'+encodeURIComponent(profile)+':'
export function recordKey(l:Slot,line=false){
 return storagePrefix(l.profile)+(l.generation||0)+':'+(line?'ghost':l.trial?'trial':l.paint?'expert':'standard')
}

// This local event never passes a level zero to the Classic Cup record book.
// Both boards follow the profile's reset generation.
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

export function rememberBest(l:Launch,r:Result,current=crownBook(l)){
 const best=crownBook(l).results[0]
 const was=current.results[0]
 const time=Math.min(r.time,best?.time??Infinity,was?.time??Infinity)
 const medal=Math.max(r.medal,best?.medal??0,was?.medal??0)
 const result={medal,time,score:0,...(l.trial?{trialTime:time,trialMedal:medal}:{})}
 let stored=false
 try{
  localStorage.setItem(recordKey(l),JSON.stringify({time,medal}))
  stored=true
 }catch{/* Keep the in-memory record for retries. */}
 return {stored,book:{...current,results:{0:result}}}
}


/** The account picker only reads this profile's local slots. The cloud book
 * and one-way guest import still contain the original 16 circuits alone. */
export function localModes(profile:string,generation=0){
 return ['Race','Expert','Trial'].filter((_,i)=>
  crownBook({profile,generation,paint:i===1?1:0,trial:i===2}).results[0])
}
