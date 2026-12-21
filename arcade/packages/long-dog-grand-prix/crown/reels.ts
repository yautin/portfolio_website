// Reel time lives on the 60 Hz simulation clock. An award is rolled once,
// when its orb breaks. Nothing here changes the RNG or chooses the prize.
export const prizes=['','Rocket','Bubble','Jam','Bark','Skip','Swift','Crown','Triple Rocket','Triple Jam','Triple Skip','Gale'] as const
export const basePrize=(id:number)=>id===8?1:id===9?3:id===10?5:id
// Keep IDs 8–10 reserved for triples in old recordings.
export const prizeShapes:readonly number[]=[1,2,3,4,5,6,7,11]
export const prizeIndex=(id:number)=>prizeShapes.indexOf(basePrize(id))
export const charges=(id:number):number=>!prizes[id]?0:id>=8&&id<=10?3:1
export const rollTicks=36
export const handoffTicks=12
export const ready=(tick:number,at:number)=>tick-at>=rollTicks

export function reel(token:number,at:number,tick:number,movedAt=-Infinity,left=charges(token)){
 if(!token)return
 const age=Math.min(rollTicks,Math.max(0,tick-at))
 // A handoff moves the same reel between housings, even if it is still
 // turning. The player can use a settled prize during the move.
 const handoff=at<movedAt&&tick>=movedAt&&tick<movedAt+handoffTicks?(tick-movedAt)/handoffTicks:undefined
 return {item:prizes[token],age,at,handoff,left}
}

// The strip advances just over a turn. It eases onto the
// awarded symbol with zero residual travel and is continuous on promotion.
export function strip(item:string,age:number){
 const remaining=1-Math.min(1,Math.max(0,age/rollTicks))
 const count=prizes.length-1
 const travel=(count+1.5)*remaining**1.42
 const index=prizes.findIndex(p=>p===item)-1
 const i=Math.ceil(travel)
 const current=1+(index+2*count-i)%count
 return {current:prizes[current],next:prizes[1+current%count],fraction:i-travel}
}
