import type {Action} from '../../../packages/platform/types'

// Use the same silhouettes on a light road and in the dark sections of
// Bluebell Wood. The title owns the artwork, the player owns the hit area.
const drift=<>
 <g transform="rotate(12 17 11)">
  <path fill="currentColor" fillRule="evenodd" stroke="none" d="M7 17v-5l2-2 2-5q.6-2 3-2h8q2.4 0 3 2l2 5 2 2v5q0 1-1 1v1a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-1H12v1a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-1q-1 0-1-1Zm5-7h12l-1.65-4.3h-8.7Zm-2 2.6v2.5h4.4v-2.5Zm12 0v2.5H26v-2.5Z"/>
 </g>
 <path d="M9 21c8 4-8 3-5 8m19-5c4 3-6 2-6 6"/>
</>
const brake=<>
 <circle cx="16" cy="16" r="9"/>
 <path d="M5 7a14 14 0 0 0 0 18M27 7a14 14 0 0 1 0 18M12 16h8" strokeWidth="3"/>
</>
const item=<>
 <path d="M14 3q2-2 4 0l11 11q2 2 0 4L18 29q-2 2-4 0L3 18q-2-2 0-4Z"/>
 <path d="M12.5 13a3.6 3.5 0 1 1 5 3.2Q16 17 16 18" strokeWidth="3.2"/>
 <circle cx="16" cy="22" r="1.65" fill="currentColor" stroke="none"/>
</>
const gas=<path d="m6 16 10-9 10 9M6 26l10-9 10 9" strokeWidth="4"/>
const wing=<path d="m2 10 14-5 14 5-14 6Zm8 11 6 6 6-6"/>
const recover=<path d="M6 15a10 10 0 1 1 3 8M5 6v10h10"/>

export function DriveKey({action,flight,label}:{action:Action;flight:boolean;label:string}){
 const glide=flight&&(action==='up'||action==='down')
 const mark=glide?wing:action==='a'?drift:action==='b'?item:action==='down'?brake:action==='up'?gas:recover
 return <>
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
   <g transform={glide&&action==='down'?'rotate(180 16 16)':undefined}>{mark}</g>
  </svg>
  <span>{label}</span>
 </>
}
