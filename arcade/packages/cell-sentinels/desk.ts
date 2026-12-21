import {neutral} from '../input/controls'
import type {Controls,Launch,Preferences} from '../platform/types'
import {Battle,findUnit,patrolAt,unitAt,validPlacement,type Command} from './commands'
import {captainAim} from './combat'
import {at,clamp,dist,fit,height,lanes,nearest,point,width,type Vec} from './geometry'
import {intervals,linkable} from './coverage'
import {preview,type Hero,type Path} from './content'
import {makeUnit,notify,type Unit} from './world'

export type CellLaunch=Launch & {desk:Desk}
export type Panel='roster'|'unit'|'tree'|'forecast'|'recall'|'captain'|'guide'
export type Intent={kind:'place';hero:Hero}|{kind:'move'|'perch'|'aim'|'patrol'|'beacon'|'cast'|'link';id:number}
type Drag={id:number;start:Vec;tray:boolean;touch:boolean;moved:boolean;offset:number}
const center={x:602,y:410}
const aim=(u:Unit)=>({x:u.x+Math.cos(u.aim)*u.stats.reach,y:u.y+Math.sin(u.aim)*u.stats.reach})

/** React subscribes to discrete decisions. Pointer positions, animation and
 * the simulation stay on the arcade's existing clock outside React. */
export class Desk{
  battle=new Battle()
  panel:Panel='roster'
  selection?:number
  intent?:Intent={kind:'place',hero:'Gulp'}
  cursor:Vec={...center}
  focusHero:Hero='Gulp'
  hover?:Path
  picked?:Path
  selling=false
  hint=true
  speed:1|2=1
  touch=false
  anchor?:Vec
  adjusting=false
  keyboard=false
  menu=false
  previewText=''
  field?:HTMLElement
  private drag?:Drag
  private contacts=new Set<number>()
  private previous=neutral()
  private pending:Command[]=[]
  private listeners=new Set<()=>void>()
  private revision=0
  private brief=''
  private directionTimer=0
  private placement?:Unit
  private placementRoutes?:{unit:Unit;text:string}
  private interrupted=false
  get w(){return this.battle.w}
  get selected(){return findUnit(this.w,this.selection)}
  get captain(){return findUnit(this.w,this.w.captain)}
  get planning(){return this.w.state==='planning'}
  get comparing(){return this.hover??this.picked}
  get candidate(){
    const u=this.selected,i=this.comparing
    if(!u||i===undefined||this.panel!=='unit')return
    const v=preview(u.hero,u.build,i,this.w.wallet)
    return !v.lock?{...u,build:v.candidate,stats:v.stats}:undefined
  }
  get ghost(){
    const v=this.intent,p=this.cursor
    if(!v)return
    if(v.kind==='place'){
      const cached=this.placement
      if(!cached||cached.hero!==v.hero||cached.x!==p.x||cached.y!==p.y)this.placement=makeUnit(v.hero,p,-1)
      return this.placement
    }
    const u=findUnit(this.w,v.id)
    if(!u)return
    if(v.kind==='move'||v.kind==='perch')return {...u,...p,atPerch:false}
    if(v.kind==='aim')return {...u,aim:Math.atan2(p.y-u.y,p.x-u.x)}
    if(v.kind==='patrol')return {...u,patrol:patrolAt(u,p)}
    if(v.kind==='beacon')return {...u,...point(unitAt(this.w,p)??p)}
  }
  get canCancel(){return !!this.intent||this.panel!=='roster'||this.menu}
  get aiming(){return this.intent?.kind==='cast'}
  get aimArea(){return this.aiming&&this.captain?captainAim(this.captain.hero,this.cursor,this.w):undefined}
  get command():Command|undefined{
    const v=this.intent,p=point(this.cursor)
    if(!v)return
    if(v.kind==='place')return {type:'place',hero:v.hero,p}
    if(v.kind==='link'){
      const ally=unitAt(this.w,p,this.touch?17:8)
      if(!ally)return
      return {type:'link',id:v.id,ally:ally.id}
    }
    if(v.kind==='cast')return {type:'cast',id:v.id,p,second:this.w.casts===1}
    return {type:v.kind,id:v.id,p}
  }
  get error(){
    const cmd=this.command
    if(!cmd)return this.intent?'Choose an ally':''
    if('p' in cmd)return validPlacement(this.w,cmd)
    if(cmd.type==='link'){
      const u=this.selected
      if(!u||!linkable(this.w,u).some(v=>v.id===cmd.ally)&&!u.links.includes(cmd.ally))return 'Ally out of reach'
    }
    return ''
  }
  get message(){
    const v=this.intent
    if(!v)return ''
    const error=this.error
    if(error)return error
    if(v.kind==='cast'){
      const target=this.aimArea
      return target?(target.lane==='upper'?'Upper':'Lower')+' route':'Both routes'
    }
    if(v.kind==='aim')return 'Set scan angle'
    if(v.kind==='beacon')return 'Place beacon'
    if(v.kind==='perch')return 'Reserve perch'
    if(v.kind==='link')return 'Change link'
    if(v.kind==='patrol')return 'Patrol stretch'
    const ghost=this.ghost
    if(!ghost)return ''
    if(ghost.hero==='Mito')return 'Pearl bank'
    if(ghost.hero==='Helio')return linkable(this.w,ghost).length?'Ally in reach':'No ally in reach'
    // A fresh placement ghost is created only when the anchor or hero changes.
    // Use the same clipped spans as the painting, even for Atlas's first sector.
    if(this.placementRoutes?.unit!==ghost){
      const routes=lanes.filter(lane=>intervals(ghost,lane).length)
      const text=routes.length===2?'Both routes':routes[0]==='upper'?'Upper route':
        routes[0]==='lower'?'Lower route':'No lane in reach'
      this.placementRoutes={unit:ghost,text}
    }
    return this.placementRoutes.text
  }
  snapshot=()=>this.revision
  subscribe=(fn:()=>void)=>{this.listeners.add(fn);return ()=>{this.listeners.delete(fn)}}
  publish=()=>{
    this.revision++
    for(const fn of this.listeners)fn()
  }
  private refresh(){
    const w=this.w,u=this.selected
    // No per-frame setState. Combat readouts change only at their displayed resolution.
    const brief=[w.state,w.wave,w.hearts,w.shield,w.wallet,w.casts,w.locked,w.heat,w.units.length,
      w.messageUntil>w.anim?w.message:'',w.recall.map(g=>g.charges),
      w.casts===1?Math.max(0,Math.ceil(4-w.time+w.castAt)):0,
      u?.kills,u?.assists,u?.opened,Math.floor(u?.damage??0),w.enemies.length+w.queue.length,
      w.enemies.find(e=>e.kind==='Prince')?.protection,
      w.enemies.find(e=>e.kind==='Prince')?.act,w.intercepts,this.adjusting].join('|')
    const message=this.message
    if(brief!==this.brief||this.previewText!==message){
      this.brief=brief
      this.previewText=message
      this.publish()
    }
  }
  change(patch:Partial<Pick<Desk,'picked'|'hover'|'hint'|'selling'|'focusHero'>>){
    Object.assign(this,patch)
    this.publish()
  }
  show(panel:Panel){
    this.intent=undefined
    this.picked=this.hover=undefined
    this.selling=this.adjusting=false
    if(panel==='roster')this.selection=undefined
    this.panel=panel
    this.publish()
    this.ensureFocus()
  }
  select(u:Unit){
    this.selection=u.id
    this.focusHero=u.hero
    this.show('unit')
  }
  choose(hero:Hero){
    this.focusHero=hero
    this.selection=undefined
    this.intent={kind:'place',hero}
    this.picked=this.hover=undefined
    this.panel='roster'
    this.selling=this.adjusting=false
    if(this.keyboard)this.focusBoard()
    this.refresh()
    this.publish()
  }
  startIntent(kind:Exclude<Intent['kind'],'place'>){
    const u=kind==='cast'?this.captain:this.selected
    if(!u)return
    this.intent={kind,id:u.id}
    this.selling=false
    this.hover=this.picked=undefined
    this.cursor=kind==='aim'?aim(u):kind==='link'?point(linkable(this.w,u)[0]??u):
      kind==='patrol'?nearest(u).point:kind==='cast'?at('upper',400):point(u)
    this.adjusting=false
    this.focusBoard()
    this.publish()
  }
  leave=()=>{
    if(this.menu){this.focusBoard();this.publish();return}
    if(this.intent&&this.intent.kind!=='place'){
      this.intent=undefined
      this.adjusting=false
      this.publish()
    }else if(this.panel==='tree'||this.selling||this.picked!==undefined){
      this.show(this.selected?'unit':'roster')
    }else this.show('roster')
  }
  toggleSpeed(){this.speed=this.speed===1?2:1;this.publish()}
  enqueue(command:Command){this.pending.push(command)}
  confirm=()=>{
    if(!this.intent){
      const u=unitAt(this.w,this.cursor,this.touch?19:9)
      if(u)this.select(u)
      else this.show('roster')
      return
    }
    const cmd=this.command
    if(!cmd||this.error){this.refresh();return}
    this.enqueue(cmd)
  }
  nudge(x:number,y:number,dragging=false){
    this.setCursor({x:this.cursor.x+x,y:this.cursor.y+y})
    this.refresh()
    if(this.adjusting&&this.touch&&!dragging)this.publish()
  }
  private act(cmd:Command){
    const error=this.battle.command(cmd)
    if(error){notify(this.w,error);this.publish();return}
    const w=this.w
    if(cmd.type==='place'){
      this.hint=false
      this.select(w.units.at(-1)!)
    }else if(cmd.type==='sell'||cmd.type==='launch'||cmd.type==='undo'){
      this.show('roster')
    }else if(cmd.type==='cast'){
      this.show('roster')
    }else if(cmd.type==='upgrade'){
      this.picked=this.hover=undefined
      const u=this.selected
      if(u?.hero==='Vesper'&&cmd.path===1&&cmd.tier===3)this.startIntent('perch')
      if(u?.hero==='Atlas'&&cmd.path===0&&cmd.tier===4)this.startIntent('beacon')
    }else if('p' in cmd||cmd.type==='link')this.show('unit')
    this.publish()
    if(this.menu)this.ensureFocus()
  }
  step(keys:Controls,prefs:Preferences){
    this.control(keys,prefs)
    for(const cmd of this.pending.splice(0))this.act(cmd)
    const wave=this.w.wave
    const count=this.planning?1:this.speed
    if(!this.aiming)for(let i=0;i<count;i++){
      this.battle.advance(prefs.assist)
      if(this.w.wave!==wave){
        this.cancelDrag()
        this.show('roster')
        break
      }
    }
    this.refresh()
  }
  reset(retry=false){
    if(retry){if(!this.battle.retry())return}
    else this.battle=new Battle()
    this.cancel()
    this.hint=!retry
    this.cursor={...center}
    this.show('roster')
    if(!retry)this.choose('Gulp')
    this.speed=1
    this.refresh()
  }

  private focusBoard(){
    this.menu=false
    this.field?.focus({preventScroll:true})
  }
  private get controls(){
    const root=this.field?.closest('.ar-player')
    return Array.from(root?.querySelectorAll<HTMLButtonElement>('.cs-hud button:not(:disabled), .ar-transport button')??[])
      .filter(b=>b.offsetWidth&&b.offsetHeight&&!b.closest('[inert]'))
  }
  private ensureFocus(){
    if(!this.menu||!this.field)return
    queueMicrotask(()=>{
      if(!this.menu||!this.field)return
      const buttons=this.controls
      if(!buttons.includes(document.activeElement as HTMLButtonElement)){
        const first=buttons.find(b=>b.matches('[data-cs-hero][aria-pressed=true]'))??
          buttons.find(b=>b.matches('[data-cs-hero],.cs-unit .cs-modes button[aria-pressed=true]'))??
          buttons.find(b=>b.closest('.cs-panel')&&!b.matches('[data-close]'))??buttons[0]
        first?.focus()
      }
    })
  }
  private shiftFocus(dx:number,dy:number){
    const buttons=this.controls
    const current=buttons.find(b=>b===document.activeElement)
    if(!current){this.ensureFocus();return}
    const box=current.getBoundingClientRect()
    let score=Infinity,choice
    for(const b of buttons){
      const r=b.getBoundingClientRect()
      const x=r.x+r.width*.5-box.x-box.width*.5,y=r.y+r.height*.5-box.y-box.height*.5
      const along=x*dx+y*dy,across=Math.abs(y*dx-x*dy)
      const cost=along+across*2+across*across/Math.max(1,along)
      if(along>4&&cost<score){choice=b;score=cost}
    }
    const step=dx+dy>0?1:-1
    ;(choice??buttons[(buttons.indexOf(current)+buttons.length+step)%buttons.length])?.focus()
  }
  private control(k:Controls,prefs:Preferences){
    const prev=this.previous
    this.previous=k
    const dx=k.right-k.left,dy=k.down-k.up
    if(k.b&&!prev.b){
      this.keyboard=true
      if(this.menu)this.focusBoard()
      else{this.menu=true;this.ensureFocus()}
      this.publish()
    }
    if(k.c&&!prev.c){this.leave();return}
    if(!dx&&!dy)this.directionTimer=0
    if(this.menu){
      if((dx||dy)&&--this.directionTimer<=0){
        this.directionTimer=11
        if(Math.abs(dx)>Math.abs(dy))this.shiftFocus(Math.sign(dx),0)
        else this.shiftFocus(0,Math.sign(dy))
      }
      if(k.a&&!prev.a&&document.activeElement instanceof HTMLButtonElement){
        document.activeElement.click()
        this.ensureFocus()
      }
      return
    }
    if(dx||dy||k.a&&!prev.a){
      this.keyboard=true
      this.touch=false
      const delta=k.d?1:6.4*prefs.sensitivity
      this.nudge(dx*delta,dy*delta)
      if(k.a&&!prev.a){
        this.confirm()
        if(!this.intent&&unitAt(this.w,this.cursor,9)){this.menu=true;this.ensureFocus()}
      }
    }
  }
  private setCursor(p:Vec){
    this.cursor={x:clamp(p.x,0,width),y:clamp(p.y,0,height)}
  }
  private cancelDrag(){
    const drag=this.drag
    this.drag=undefined
    this.anchor=undefined
    if(drag&&this.field?.hasPointerCapture(drag.id))this.field.releasePointerCapture(drag.id)
  }
  cancel(){
    this.pending=[]
    this.previous=neutral()
    this.contacts.clear()
    this.interrupted=false
    this.cancelDrag()
    this.adjusting=this.menu=this.keyboard=false
    this.intent=undefined
    this.picked=this.hover=undefined
    this.selling=false
    this.publish()
  }
  resized(){
    if(this.drag){this.cancelDrag();this.show('roster')}
  }
  bind(field:HTMLElement,signal:AbortSignal){
    this.field=field
    const active=()=>!field.closest('[inert]')&&field.isConnected&&
      (this.w.state==='planning'||this.w.state==='running')
    const client=(e:PointerEvent)=>({x:e.clientX,y:e.clientY})
    const frame=()=>fit(field.getBoundingClientRect())
    const inside=(e:PointerEvent)=>{
      const p=frame().world(client(e))
      return p.x>=-.01&&p.x<=width+.01&&p.y>=-.01&&p.y<=height+.01
    }
    const pointAt=(e:PointerEvent,offset=0)=>{
      const f=frame()
      // Leave room above a finger, easing to the real contact at the last
      // strip so the entire lower edge remains reachable without a long nudge.
      const shift=offset*clamp((f.top+f.height-e.clientY)/(offset*1.5||1),0,1)
      this.anchor=shift>0?f.world(client(e)):undefined
      return f.world(client(e),shift)
    }
    const capture={capture:true,signal}
    window.addEventListener('keydown',e=>{
      if(!active()||e.altKey||e.metaKey||e.ctrlKey)return
      if(e.code==='Escape'&&this.canCancel){
        e.preventDefault();e.stopImmediatePropagation()
        if(!e.repeat){this.cancelDrag();this.leave()}
      }else if(e.code==='Enter'&&!(e.target instanceof Element&&e.target.closest('button,a,select,input'))){
        e.preventDefault()
        if(!e.repeat){this.keyboard=true;this.confirm()}
      }else if(e.code==='Tab'){
        this.keyboard=true;this.menu=true
      }
    },capture)
    window.addEventListener('pointerdown',e=>{
      if(!active())return
      this.keyboard=this.menu=false
      if(e.button===2){this.cancelDrag();this.leave();return}
      if(e.button!==0)return
      this.contacts.add(e.pointerId)
      if(this.contacts.size>1||!e.isPrimary){
        this.interrupted=true
        this.cancelDrag()
        this.show('roster')
        return
      }
      const target=e.target as HTMLElement
      const hero=target.closest<HTMLElement>('[data-cs-hero]')?.dataset.csHero as Hero|undefined
      if(!hero&&!field.contains(target))return
      const touch=e.pointerType==='touch'
      this.touch=touch
      if(hero)this.choose(hero)
      if(!hero&&!inside(e))return
      const offset=touch&&this.intent?Math.min(52,frame().height*.17):0
      this.drag={id:e.pointerId,start:client(e),tray:!!hero,touch,moved:false,offset}
      this.adjusting=false
      if(!hero)this.setCursor(pointAt(e,offset))
      field.setPointerCapture(e.pointerId)
      e.preventDefault()
      this.focusBoard()
      this.refresh()
    },capture)
    window.addEventListener('pointermove',e=>{
      if(!active()||this.interrupted)return
      const drag=this.drag
      if(drag&&drag.id!==e.pointerId)return
      if(drag&&dist(drag.start,client(e))>5)drag.moved=true
      if(drag?.tray&&!drag.moved)return
      if(!drag&&(!this.intent||e.pointerType==='touch'||this.adjusting||!inside(e)))return
      if(!drag&&!(e.target instanceof Element&&field.contains(e.target)))return
      this.keyboard=false
      this.setCursor(pointAt(e,drag?.offset))
      this.refresh()
    },capture)
    const finish=(e:PointerEvent)=>{
      this.contacts.delete(e.pointerId)
      if(!this.contacts.size)this.interrupted=false
      const drag=this.drag
      if(!drag||drag.id!==e.pointerId)return
      this.cancelDrag()
      if(e.type!=='pointerup'||this.interrupted){this.show('roster');return}
      if(drag.tray&&!drag.moved&&dist(drag.start,client(e))<=5)return
      if(!inside(e)||!field.contains(document.elementFromPoint(e.clientX,e.clientY))){
        this.show('roster')
        return
      }
      if(!active())return
      this.setCursor(pointAt(e,drag.offset))
      this.anchor=undefined
      if(this.intent&&(drag.touch||this.aiming)){
        this.adjusting=true
        this.publish()
      }else if(!drag.moved||this.intent)this.confirm()
      this.refresh()
    }
    window.addEventListener('pointerup',finish,capture)
    window.addEventListener('pointercancel',finish,capture)
    field.addEventListener('lostpointercapture',e=>{
      if(this.drag?.id===e.pointerId){this.drag=undefined;this.show('roster')}
    },{signal})
    field.addEventListener('contextmenu',e=>e.preventDefault(),{signal})
  }
}
