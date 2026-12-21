import {blank, completed, decode, guest, merge, readBook, record, resetBook, storageKey, storeBook} from './book'
import {cloudGameIds, gameIds, type GameID, type RecordBook, type Result} from './types'

export {gameIds}
type RemoteGame=typeof cloudGameIds[number]
export type Collection = Record<GameID, RecordBook>
type State = {
  books: Collection
  sync: 'local'|'checking'|'synced'|'offline'
  volatile: boolean
}
type Disk = {
  read: typeof readBook
  write: typeof storeBook
  available: () => boolean
}
export type Cloud = {
  read(user:string, game:RemoteGame, signal:AbortSignal):Promise<{data:unknown; revision:string}|null>
  // Only write if revision still matches. null means insert if absent.
  put(user:string, game:RemoteGame, book:RecordBook, revision:string|null, signal:AbortSignal):Promise<boolean>
}
const disk:Disk = {
  read: readBook, write: storeBook,
  available() {
    try { return !!window.localStorage } catch { return false }
  }
}
const equal = (a:RecordBook,b:RecordBook) => JSON.stringify(a)===JSON.stringify(b)
function readAll(profile:string,store:Disk):Collection {
  return {
    'long-dog-grand-prix':store.read('long-dog-grand-prix',profile),
    'last-lantern':store.read('last-lantern',profile),
    'cell-sentinels':store.read('cell-sentinels',profile)
  }
}

/** One profile for the entire lifetime of this object. React unmounts it at
 * an identity change. Delayed reads can never select a new destination. */
export class Library {
  private state:State
  private listeners=new Set<()=>void>()
  private active?:{controller:AbortController; again:boolean; done:Promise<void>}
  private failures=new Set<GameID>()
  private cloud?:Cloud

  constructor(
    readonly profile:string,
    remote?:Cloud,
    private store:Disk=disk,
    private onReset?:(id:GameID, profile:string, generation:number)=>void
  ) {
    this.cloud=profile===guest?undefined:remote
    this.state={
      books: readAll(profile,store),
      sync: this.cloud?'checking':'local',
      volatile: !store.available()
    }
  }

  snapshot=()=>this.state
  subscribe=(listener:()=>void)=>{
    this.listeners.add(listener)
    return ()=>{ this.listeners.delete(listener) }
  }
  private publish(next:Partial<State>) {
    this.state={...this.state,...next}
    for(const notify of this.listeners)notify()
  }
  private refresh(id:GameID, incoming:RecordBook, persist=false) {
    const current=this.state.books[id]
    const local=this.store.read(id,this.profile)
    // decode also gives all fields a canonical order for equality checks.
    const next=decode(id,merge(merge(current,local),incoming))
    const changed=!equal(current,next)
    // Free the previous local ghost before the first reset needs space
    // for a new marker. Never clean the current generation from another tab.
    if((next.reset||0)>(current.reset||0))this.onReset?.(id,this.profile,next.reset!)
    if(!equal(local,next)&&(changed||persist||this.failures.has(id))) {
      if(this.store.write(id,this.profile,next))this.failures.delete(id)
      else this.failures.add(id)
    }
    const volatile=this.failures.size>0||!this.store.available()
    if(changed||volatile!==this.state.volatile) {
      this.publish({books:{...this.state.books,[id]:next},volatile})
    }
    return next
  }
  private syncChange(id?:GameID){
    return !id||cloudGameIds.some(game=>game===id)?this.sync():Promise.resolve()
  }
  save(id:GameID,n:number,result:Result) {
    const next=record(this.state.books[id],n,result)
    this.refresh(id,next,true)
    return this.syncChange(id)
  }
  reset(id:GameID) {
    const latest=merge(this.state.books[id],this.store.read(id,this.profile))
    this.refresh(id,resetBook(latest),true)
    return this.syncChange(id)
  }
  // A deliberate, one-way copy never moves local ghosts or reset markers.
  guestRecords() {
    if(this.profile===guest)return []
    return gameIds.filter(id=>{
      if(id==='long-dog-grand-prix')return false
      const other=this.store.read(id,guest)
      if(!completed(other))return false
      const book=this.state.books[id]
      return !equal(book,decode(id,merge(book,{...book,results:other.results})))
    })
  }
  importGuest(game?:GameID) {
    for(const id of this.guestRecords()){
      if(game&&id!==game)continue
      const other=this.store.read(id,guest)
      const book=this.state.books[id]
      this.refresh(id,{...book,results:other.results,stamp:Math.max(Date.now(),book.stamp+1)},true)
    }
    return this.syncChange(game)
  }
  storage(key:string|null) {
    const id=gameIds.find(id=>storageKey(id,this.profile)===key)
    if(!id)return
    this.refresh(id,blank(),true)
    void this.syncChange(id)
  }
  private async reconcile(id:RemoteGame,cloud:Cloud,signal:AbortSignal) {
    for(let attempt=0;attempt<4;attempt++){
      if(signal.aborted)return
      const row=await cloud.read(this.profile,id,signal)
      if(signal.aborted)return
      // Leave records written by a newer game version alone.
      if(row&&(row.data as Partial<RecordBook>|null)?.version!==1)throw Error('Unsupported cloud save')
      const remote=decode(id,row?.data)
      const latest=this.refresh(id,remote)
      if(equal(remote,latest))return
      if(signal.aborted)return
      if(await cloud.put(this.profile,id,latest,row?.revision??null,signal))return
    }
    throw Error('Save changed on another device')
  }
  sync=():Promise<void>=>{
    const cloud=this.cloud
    if(!cloud)return Promise.resolve()
    if(this.active) {
      this.active.again=true
      return this.active.done
    }
    const run={controller:new AbortController(),again:false,done:Promise.resolve()}
    const signal=run.controller.signal
    this.active=run
    run.done=Promise.resolve().then(async()=>{
      if(signal.aborted)return
      this.publish({sync:'checking'})
      do {
        run.again=false
        const results=await Promise.allSettled(cloudGameIds.map(id=>this.reconcile(id,cloud,signal)))
        if(signal.aborted)return
        if(!run.again){
          this.active=undefined
          this.publish({sync:results.every(r=>r.status==='fulfilled')?'synced':'offline'})
          return
        }
      } while(!signal.aborted)
    })
    return run.done
  }
  disconnect=()=>{
    this.active?.controller.abort()
    this.active=undefined
  }
}
