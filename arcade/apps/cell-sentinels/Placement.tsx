import {useRef,type PointerEvent} from 'react'
import {catalogue,type Hero} from '../../packages/cell-sentinels/content'
import type {Desk} from '../../packages/cell-sentinels/desk'
import {inspectionWidth} from '../../packages/cell-sentinels/geometry'
import {ATP,Icon} from './Art'

type Props={desk:Desk;hero:Hero}

/** Appears only after the finger has lifted. Dragging this larger view
 * moves the base in field units without changing its projection or cost. */
export function Placement({desk:d,hero}:Props){
  const last=useRef<{id:number;x:number;y:number}|undefined>(undefined)
  const card=catalogue[hero],position=d.message
  const status=d.error?'error':position.startsWith('No ')?'warning':'ready'
  function begin(e:PointerEvent<HTMLCanvasElement>){
    if(!e.isPrimary||e.button!==0)return
    e.currentTarget.setPointerCapture(e.pointerId)
    last.current={id:e.pointerId,x:e.clientX,y:e.clientY}
    e.preventDefault()
  }
  function move(e:PointerEvent<HTMLCanvasElement>){
    const start=last.current
    if(!start||start.id!==e.pointerId||!d.adjusting)return
    const scale=inspectionWidth/e.currentTarget.getBoundingClientRect().width
    d.nudge((e.clientX-start.x)*scale,(e.clientY-start.y)*scale,true)
    start.x=e.clientX;start.y=e.clientY
  }
  function finish(e:PointerEvent<HTMLCanvasElement>){
    if(e.pointerId!==last.current?.id)return
    last.current=undefined
    d.publish()
  }
  return <div className="cs-precision">
    <div className="cs-precision-body">
      <canvas className="cs-detail" data-status={status}
        onPointerDown={begin} onPointerMove={move} onPointerUp={finish} onLostPointerCapture={finish}
        width={320} height={320} aria-hidden="true"/>
      <div>
        <h3>{hero} <ATP value={card.price}/></h3>
        <p className="cs-ready" data-status={status}>
          <Icon name={status==='error'?'close':status==='warning'?'warning':'check'} size={16}/>{position}
        </p>
        <p className="cs-basis">{card.basic}</p>
        <p>Drag here to fine-tune, or use the arrows.</p>
      </div>
    </div>
  </div>
}
