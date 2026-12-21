import {useLayoutEffect} from 'react'
import {consumeButton,controller} from './controls'

type Direction='up'|'down'|'left'|'right'
type Command=Direction|'confirm'|'back'|'start'|'next'|'previous'

function command(pad:Gamepad):Command|undefined {
  const down=(i:number)=>pad.buttons[i]?.pressed
  if(down(9))return 'start'
  if(down(1))return 'back'
  if(down(0))return 'confirm'
  if(down(4))return 'previous'
  if(down(5))return 'next'
  const [x=0,y=0]=pad.axes
  if(down(12)||y<-.57)return 'up'
  if(down(13)||y>.57)return 'down'
  if(down(14)||x<-.57)return 'left'
  if(down(15)||x>.57)return 'right'
}

function focus(target:HTMLElement) {
  target.focus({preventScroll:true})
  const frame=target.closest('.af-poster')??target
  frame.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
}

function neighbour(from:HTMLElement,d:Direction,items:HTMLElement[]){
  const current=from.getBoundingClientRect()
  const horizontal=d==='left'||d==='right'
  const sign=d==='up'||d==='left'?-1:1
  let best=Infinity
  let match:HTMLElement|undefined
  for(const item of items){
    if(item===from)continue
    const rect=item.getBoundingClientRect()
    const dx=rect.x+rect.width/2-current.x-current.width/2
    const dy=rect.y+rect.height/2-current.y-current.height/2
    const along=sign*(horizontal?dx:dy)
    const across=Math.abs(horizontal?dy:dx)
    if(along<4||along<across*.42)continue
    const cost=along+across*2.25
    if(cost<best){match=item;best=cost}
  }
  return match
}

function adjust(el:HTMLElement,step:number){
  if(el instanceof HTMLSelectElement){
    el.selectedIndex=Math.min(el.length-1,Math.max(0,el.selectedIndex+step))
    el.dispatchEvent(new Event('change',{bubbles:true}))
  }else if(el instanceof HTMLInputElement&&el.type==='range'){
    if(step>0)el.stepUp(5)
    else el.stepDown(5)
    el.dispatchEvent(new Event('input',{bubbles:true}))
  }else return false
  return true
}

function move(root:HTMLElement,action:Command){
  const dialog=root.querySelector<HTMLDialogElement>('dialog[open]')
  const scope=dialog??root
  const controls=Array.from(scope.querySelectorAll<HTMLElement>(
    'a[href],button:enabled,input:enabled,select:enabled,video[controls]'
  )).filter(e=>e.tabIndex>=0&&!e.closest('[inert]')&&e.getClientRects().length>0)
  if(!controls.length)return
  const selected=document.activeElement as HTMLElement
  const initial=controls.find(e=>e.matches('.af-play,.cp-go,.dg-go,.ar-primary,.ar-stack button'))??controls[0]
  const chosen=controls.includes(selected)?selected:initial
  root.dataset.pad='true'
  if(action==='back'){
    if(dialog)dialog.querySelector<HTMLButtonElement>('.ar-icon')?.click()
    else root.querySelector<HTMLButtonElement>('[data-resume],.ar-loading button,.ar-stack button:last-child,.ar-title-tools>.ar-text')?.click()
    return
  }
  if(action==='start'&&!dialog){
    const resume=root.querySelector<HTMLButtonElement>('[data-resume]')
    if(resume){resume.click();return}
  }
  if(!controls.includes(selected)){
    focus(initial)
    return
  }
  if(action==='confirm'||action==='start'){
    if(chosen instanceof HTMLVideoElement){
      if(chosen.paused)void chosen.play().catch(()=>{})
      else chosen.pause()
    }else if(chosen instanceof HTMLSelectElement){
      adjust(chosen,chosen.selectedIndex===chosen.length-1?1-chosen.length:1)
    }else chosen.click()
    return
  }
  if(action==='next'||action==='previous'){
    const n=controls.length
    focus(controls[(controls.indexOf(chosen)+(action==='next'?1:-1)+n)%n])
    return
  }
  if((action==='left'||action==='right')&&adjust(chosen,action==='right'?1:-1))return
  const poster=chosen.closest('.af-poster')
  if(poster){
    // Play and Trailer share one ticket. Never steer into a status label.
    const forward=action==='right'||action==='down'
    const adjacent=poster.querySelector<HTMLElement>(forward?'.af-watch':'.af-play')
    if(adjacent&&adjacent!==chosen){focus(adjacent);return}
    if(action==='left'||action==='right')return
  }
  // Some sheets keep the topic buttons pinned over a scrollable lesson.
  // At either end, vertical input returns to normal focus navigation.
  const pane=dialog?.querySelector<HTMLElement>('[data-pad-scroll]')
  if(pane&&chosen.closest('[role=group]')&&(action==='up'||action==='down')){
    const before=pane.scrollTop
    pane.scrollBy(0,(action==='up'?-1:1)*Math.min(132,pane.clientHeight*.78))
    if(before!==pane.scrollTop)return
  }
  const next=neighbour(chosen,action,controls)
  if(next)focus(next)
  else if(dialog&&(action==='up'||action==='down'))dialog.scrollBy(0,(action==='up'?-1:1)*132)
}

/** No polling without a connected device. Only the game simulation reads
 * pads during play. Neutral on entry prevents a held action from opening
 * the next menu or immediately resuming an intentionally paused session. */
export function useMenuPad(enabled=true) {
  // Hand the pad to the game before its first paint. A passive cleanup
  // can leave a queued menu poll in the first frame of a live race.
  useLayoutEffect(()=>{
    const root=document.querySelector<HTMLElement>('main.arcade')
    if(!enabled||!root)return
    const abort=new AbortController()
    const options={signal:abort.signal}
    let raf=0
    let previous:Command|undefined
    let neutral=false
    let nextRepeat=0
    function stop(){
      cancelAnimationFrame(raf)
      raf=0
      neutral=false
      previous=undefined
    }
    function clear(){delete root!.dataset.pad}
    function poll(t:number){
      const pad=controller()
      if(!pad){stop();clear();return}
      const key=command(pad)
      if(!key){neutral=true;consumeButton()}
      const repeat=key&&['up','down','left','right'].includes(key)&&t>=nextRepeat
      if(neutral&&key&&(key!==previous||repeat)){
        nextRepeat=t+(previous===key?128:395)
        if(key==='confirm'||key==='back'||key==='start')consumeButton(key==='start'?9:key==='back'?1:0)
        move(root!,key)
      }
      previous=key
      if(!abort.signal.aborted)raf=requestAnimationFrame(poll)
    }
    function wake(){
      if(document.hidden||!document.hasFocus()){stop();return}
      if(!raf)raf=requestAnimationFrame(poll)
    }
    window.addEventListener('gamepadconnected',wake,options)
    window.addEventListener('blur',stop,options)
    window.addEventListener('focus',wake,options)
    window.addEventListener('pointerdown',clear,options)
    window.addEventListener('keydown',clear,options)
    document.addEventListener('visibilitychange',wake,options)
    wake()
    return ()=>{abort.abort();stop();clear()}
  },[enabled])
}
