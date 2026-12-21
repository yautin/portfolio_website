import {useEffect,useRef} from 'react'
import {anchor,deflect} from '../input/stick'
import type {Engine} from '../platform/engine'

type Thumb={id:number;base:ReturnType<typeof anchor>;width:number;height:number;left:number;top:number}
type Props={engine:React.RefObject<Engine|null>;deadzone:number}
export function Steering({engine,deadzone}:Props){
  const surface=useRef<HTMLDivElement>(null)
  const thumb=useRef<Thumb|null>(null)
  // Position the two layers directly. Neither the React tree nor the
  // simulation has to redraw just to follow a moving finger.
  function place(zone:HTMLDivElement,grip:Thumb,x:number,y:number){
    const {base,id}=grip
    const {dx,dy,turn}=deflect(base,x,y,deadzone)
    zone.style.setProperty('--pivot-x',base.x+'px')
    zone.style.setProperty('--pivot-y',base.y+'px')
    zone.style.setProperty('--throw-x',dx+'px')
    zone.style.setProperty('--throw-y',dy+'px')
    zone.dataset.direction=turn<0?'left':turn>0?'right':'neutral'
    if(turn)zone.dataset.tried='yes'
    engine.current?.steer(id,turn)
  }
  function lift(id:number){
    if(thumb.current?.id!==id)return
    thumb.current=null
    if(surface.current){
      delete surface.current.dataset.down
      delete surface.current.dataset.direction
    }
    engine.current?.release(id)
  }
  useEffect(()=>{
    const zone=surface.current!
    const driving=engine.current
    const reset=()=>{
      if(!thumb.current)return
      const {id}=thumb.current
      thumb.current=null
      delete zone.dataset.down
      delete zone.dataset.direction
      driving?.release(id)
      if(zone.hasPointerCapture(id))zone.releasePointerCapture(id)
    }
    const observer=new ResizeObserver(()=>{
      const grip=thumb.current
      if(grip&&(grip.width!==zone.clientWidth||grip.height!==zone.clientHeight))reset()
    })
    observer.observe(zone)
    window.addEventListener('blur',reset)
    return ()=>{
      observer.disconnect()
      window.removeEventListener('blur',reset)
      reset()
    }
  },[engine])
  return <div className="ar-stick" ref={surface} role="group"
    aria-label="Steer. Touch the left half and drag sideways. Lift to centre."
    onPointerDown={e=>{
      if(e.button!==0)return
      e.preventDefault()
      if(thumb.current)return
      const zone=e.currentTarget,rect=zone.getBoundingClientRect()
      const x=e.clientX-rect.left,y=e.clientY-rect.top
      const base=anchor(x,y,Math.min(rect.height,rect.width*2))
      zone.setPointerCapture(e.pointerId)
      thumb.current={id:e.pointerId,base,width:zone.clientWidth,height:zone.clientHeight,left:rect.left,top:rect.top}
      zone.style.setProperty('--reach',base.reach+'px')
      zone.dataset.down='yes'
      place(zone,thumb.current,x,y)
    }}
    onPointerMove={e=>{
      const grip=thumb.current
      if(!grip||grip.id!==e.pointerId)return
      place(e.currentTarget,grip,e.clientX-grip.left,e.clientY-grip.top)
    }}
    onPointerUp={e=>lift(e.pointerId)}
    onPointerCancel={e=>{e.stopPropagation();lift(e.pointerId)}}
    onLostPointerCapture={e=>lift(e.pointerId)}>
    <div className="ar-stick-hint" aria-hidden="true"><i/>Drag to steer<i/></div>
    <div className="ar-stick-base" aria-hidden="true">
      <i/><i/><div className="ar-stick-knob">
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="16" cy="16" r="12.5"/>
          <path d="M4 13Q16 10 28 13M4 14Q16 15 16 28Q16 15 28 14"/>
          <circle cx="16" cy="15.5" r="2" fill="currentColor"/>
        </svg>
      </div>
    </div>
  </div>
}
