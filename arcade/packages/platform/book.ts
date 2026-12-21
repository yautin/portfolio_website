import type {GameID,RecordBook,Result} from './types'

export const guest='guest'
export const storageKey=(game:GameID,profile:string)=>'arcade:book:1:'+profile+':'+game
export const blank=(reset=0):RecordBook=>({version:1,stamp:reset,reset,results:{}})
import {count} from '../long-dog-grand-prix/grid'
export const levelCount=(game:GameID)=>game==='long-dog-grand-prix'?count:game==='cell-sentinels'?1:12
const usable=(value:unknown,max:number):value is number=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=max
export function decode(game:GameID,raw:unknown){
  const c=raw as Partial<RecordBook>|null
  if(!c||c.version!==1||!usable(c.stamp,Number.MAX_SAFE_INTEGER)||!c.results||typeof c.results!=='object')return blank()
  const book=blank(usable(c.reset,c.stamp)?c.reset:0)
  book.stamp=c.stamp
  for(let i=0;i<levelCount(game);i++){
    const r=c.results[i]
    if(!r||!usable(r.time,86400)||r.time<=0||!usable(r.score,1e9)||!usable(r.medal,3)||!Number.isInteger(r.medal)||!r.medal)continue
    const item:Result={time:r.time,score:Math.floor(r.score),medal:r.medal}
    if(game!=='cell-sentinels'){
      if(r.memory===true)item.memory=true
      if(usable(r.trialTime,86400)&&r.trialTime>0)item.trialTime=r.trialTime
    }
    if(game==='long-dog-grand-prix'&&item.trialTime){
      if(r.trialOnly===true)item.trialOnly=true
      if(usable(r.trialMedal,3))item.trialMedal=r.trialMedal
    }
    book.results[i]=item
  }
  return book
}
/** Time, score and medals can come from different plays. A reset creates a
    new generation so a delayed cloud read cannot resurrect old personal bests. */
export function merge(a:RecordBook,b:RecordBook):RecordBook{
  if((a.reset||0)!==(b.reset||0))return (a.reset||0)>(b.reset||0)?a:b
  const book:RecordBook={version:1,stamp:Math.max(a.stamp,b.stamp),reset:a.reset||0,results:{...a.results}}
  for(const [key,right] of Object.entries(b.results)){
    const k=Number(key)
    const left=a.results[k]
    if(!left){book.results[k]=right;continue}
    const raceOnly=left.trialOnly?right:left
    const best:Result={
      time:Math.min(left.time,right.time),score:Math.max(left.score,right.score),medal:Math.max(left.medal,right.medal)
    }
    if(left.trialOnly&&right.trialOnly)best.trialOnly=true
    else if(left.trialOnly||right.trialOnly){best.time=raceOnly.time;best.medal=raceOnly.medal;best.score=raceOnly.score}
    if(left.trialMedal||right.trialMedal)best.trialMedal=Math.max(left.trialMedal||0,right.trialMedal||0)
    if(left.memory||right.memory)best.memory=true
    if(left.trialTime||right.trialTime)best.trialTime=Math.min(left.trialTime||Infinity,right.trialTime||Infinity)
    book.results[k]=best
  }
  return book
}
export function record(book:RecordBook,n:number,result:Result,at=Date.now()){
  if(!result.medal)return book
  if(result.place){
    const {time,score,medal,trialTime,trialMedal}=result
    result=trialTime?{time,score:0,medal,trialTime,trialMedal,trialOnly:true}:{time,score,medal}
  }
  return merge(book,{version:1,stamp:Math.max(at,book.stamp+1),reset:book.reset||0,results:{[n]:result}})
}
export function resetBook(book:RecordBook){
  return blank(Math.max(book.stamp+1,Date.now()))
}
export function readBook(id:GameID,profile:string){
  try{return decode(id,JSON.parse(localStorage.getItem(storageKey(id,profile))||'null'))}
  catch{return blank()}
}
export function storeBook(id:GameID,profile:string,book:RecordBook){
  try{localStorage.setItem(storageKey(id,profile),JSON.stringify(book));return true}
  catch{return false}
}
export function completed(book:RecordBook){return Object.keys(book.results).length}
export function stars(book:RecordBook){return Object.values(book.results).reduce((n,r)=>n+r.medal,0)}
export function unlocked(book:RecordBook,i:number){return i===0||!!book.results[i-1]||!!book.results[i]}
export function firstOpen(id:GameID,book:RecordBook){
  for(let i=0;i<levelCount(id);i++)if(!book.results[i])return i
  return 0
}
