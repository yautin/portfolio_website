import {catalogue} from '../platform/catalogue'

const racingName=catalogue['long-dog-grand-prix'].title
export function DerbyMark({royal=false}:{royal?:boolean}={}){
 if(royal)return <img className="dg-royal" src="/arcade/long-dog-grand-prix/crown/royal-mark.svg"
  width="770" height="268" alt={racingName}/>
 return <span className="dg-mark" role="img" aria-label={racingName}>
  <svg viewBox="0 0 492 190" aria-hidden="true">
   <g transform="translate(29,26) skewX(-10)" strokeLinejoin="round" strokeLinecap="round">
    <path d="M10 86H453L430 148H30Z" stroke="#212344" strokeWidth="15" fill="#ec3344"/>
    <path fill="#fff8db" d="M26 101h14v14H26zm14 14h14v14H40zm14-14h14v14H54zm337 0h14v14h-14zm14 14h14v14h-14zm14-14h14v14h-14z"/>
    <text x="229" y="136" textAnchor="middle" fontFamily="Broadcast" fontSize="42" letterSpacing="5" textLength="286" lengthAdjust="spacingAndGlyphs" fill="#fff7de">GRAND PRIX</text>
    {[9,0].map(y=><text key={y} x="229" y={84+y} textAnchor="middle" fontFamily="Broadcast" fontSize="121" fontWeight="800" textLength="447" lengthAdjust="spacingAndGlyphs" fill={y?'#008ac0':'#fff6d9'} stroke="#212344" paintOrder="stroke" strokeWidth={y?17:11}>CROWNPAW</text>)}
    <path stroke="#ffcd34" strokeWidth="7" d="M-8 34h18M-15 50H4M-5 66H2"/>
   </g>
  </svg>
 </span>
}
export function LanternMark(){
  return <span aria-label="The Last Lantern" className="ll-mark" role="img">
    <span aria-hidden="true">The Last</span><span aria-hidden="true">Lantern</span>
  </span>
}
