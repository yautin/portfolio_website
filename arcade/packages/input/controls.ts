import type {Action,Controls,GameMeta,Preferences} from '../platform/types'
import {clamp} from '../platform/math'

export const neutral=():Controls=>({left:0,right:0,up:0,down:0,a:0,b:0,c:0,d:0})
export const keyName=(key:string)=>key.replace(/^Key|^Digit/,'').replace('ShiftLeft','Shift').replace('ShiftRight','R Shift')
  .replace('ArrowLeft','←').replace('ArrowRight','→').replace('ArrowUp','↑').replace('ArrowDown','↓')

const arrows:Partial<Record<Action,string>>={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown'}
const padIndex:Record<Action,number>={left:14,right:15,up:12,down:13,a:0,b:2,c:1,d:3}

// Access may be denied by an embedding page's permissions policy.
export function controller(){
  try{return Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected)}
  catch{return undefined}
}

// A button that just started or resumed play belongs to the menu until
// released. Otherwise Start immediately pauses again, and A can spend a jump.
let menuButton:number|undefined
export function consumeButton(index?:number){menuButton=index}

export function axis(x:number,deadzone:number) {
  return Math.sign(x)*clamp((Math.abs(x)-deadzone)/(1-deadzone))
}

/** Multiple fingers and keyboard keys can hold the same semantic action. */
export class Input {
  held = new Set<string>()
  fingers = new Map<number,Action>()
  private taps=new Set<Action>()
  private startWasDown=false
  private connected?:number
  padActive=false
  private root=new AbortController()
  active=false
  constructor(private game:GameMeta, public prefs:Preferences, private pause:()=>void) {
    const opts={signal:this.root.signal}
    window.addEventListener('keydown',e=>{
      if(!this.active||e.metaKey||e.altKey||e.ctrlKey) return
      if(e.code==='Escape' || e.code==='KeyP') {
        if(!e.repeat)this.pause()
        return
      }
      this.padActive=false
      const a=this.resolve(e.code)
      if(a) {
        if(e.code==='Space'&&e.target instanceof HTMLElement&&e.target.closest('button, input, select, a'))return
        e.preventDefault()
        this.held.add(e.code)
        if (!e.repeat)this.taps.add(a)
      }
    },opts)
    window.addEventListener('keyup',e=>{this.held.delete(e.code)},opts)
    window.addEventListener('pointerup',this.release,opts)
    window.addEventListener('pointercancel',this.release,opts)
    window.addEventListener('blur',()=>this.reset(),opts)
    window.addEventListener('gamepaddisconnected',event=>{
      if(this.connected===undefined||event.gamepad&&this.connected!==event.gamepad.index)return
      if(this.active)this.pause()
      this.startWasDown=false
      this.connected=undefined
      this.padActive=false
    },opts)
  }
  private resolve(code:string) {
    for(const a of Object.keys(this.game.controls) as Action[]){
      const key=this.prefs.bindings[this.game.id]?.[a]||this.game.controls[a]?.[1]
      if(key===code||arrows[a]===code||(key==='ShiftLeft'&&code==='ShiftRight'))return a
    }
  }
  press(id:number,a:Action){
    if(!this.active)return
    this.padActive=false
    this.fingers.set(id,a)
    this.taps.add(a)
  }
  release=({pointerId}:{pointerId:number})=>this.fingers.delete(pointerId)
  read():Controls{
    const values=neutral()
    if(!this.active)return values
    for(const key of this.held){
      const a=this.resolve(key)
      if(a) values[a]=1
    }
    for(const a of this.fingers.values())values[a]=1
    for(const a of this.taps)values[a]=1
    this.taps.clear()
    const pad=controller()
    if(pad){
      this.connected=pad.index??0
      if(menuButton!=null&&!pad.buttons[menuButton]?.pressed)menuButton=undefined
      const pressed=menuButton!==9&&!!pad.buttons[9]?.pressed
      if(pressed && !this.startWasDown)this.pause()
      this.startWasDown=pressed
      const x=axis(pad.axes[0]||0,this.prefs.deadzone)
      if(Math.abs(x)>.1||pad.buttons.some(b=>b.pressed))this.padActive=true
      for(const a of Object.keys(values) as Action[]){
        if(padIndex[a]!==menuButton)values[a]=Math.max(values[a],pad.buttons[padIndex[a]]?.value||0)
      }
      values.left=Math.max(values.left,-x)
      values.right=Math.max(values.right,x)
      if(this.game.id==='after-midnight'){
        values.up=Math.max(values.up,pad.buttons[7]?.value||0)
        values.down=Math.max(values.down,pad.buttons[6]?.value||0)
      }
    }
    return values
  }
  reset(){this.held.clear();this.fingers.clear();this.taps.clear()}
  destroy(){this.root.abort();this.reset();this.active=false}
}
