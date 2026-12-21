import {time} from '../../platform/math'
// Use the same rounding across the entire order, including the winner.
export function stopwatch(t:number){
 const ms=Math.round(t*1000)
 return Math.floor(ms/60000)+':'+((ms%60000)/1000).toFixed(3).padStart(6,'0')
}

// A side camera is useful when the front sensors are within one vehicle length.
export const photoSpan=3.2
export const targets=[180,158,142] as const
export const targetLabels=targets.map(t=>time(t).slice(0,-3))
export const timeMedal=(seconds:number)=>seconds<=targets[2]?3:seconds<=targets[1]?2:seconds<=targets[0]?1:0
export const winningMargin=(lead:number)=>lead<.00001?'Tie-break':
 lead<.005?'Won by <1 cm':lead<1?'Won by '+Math.round(lead*100)+' cm':'Won by '+lead.toFixed(2)+' m'
export const raceMedal=(place:number)=>place===1?3:place<=3?2:1
