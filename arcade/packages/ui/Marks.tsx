import {catalogue} from '../platform/catalogue'

const racingName=catalogue['long-dog-grand-prix'].title
export function DerbyMark(){
 return <img className="dg-royal" src="/arcade/long-dog-grand-prix/crown/royal-mark.svg"
  width="770" height="268" alt={racingName}/>
}
export function LanternMark(){
  return <span aria-label="The Last Lantern" className="ll-mark" role="img">
    <span aria-hidden="true">The Last</span><span aria-hidden="true">Lantern</span>
  </span>
}
