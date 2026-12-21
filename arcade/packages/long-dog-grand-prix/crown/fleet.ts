// These two orders are stored in local films. Append, never sort or recycle.
// The handling family selects the steering, contact rig and grips,
// independently of the bodywork and driver saved in a time-trial recording.
export const cast=['Mochi','Pip','Mallow','Biscuit','Sprout','Maple','Bosun'] as const
export const animals=['Corgi','Tuxedo cat','Rabbit','Dachshund','Red panda','Brown bear','Walrus'] as const

export const machines=[
 {key:'colomba',name:'Colomba',owner:0,family:0,kind:'Mail roadster',glider:'Express Post',role:'Airmail pilot'},
 {key:'firefly',name:'Firefly',owner:1,family:1,kind:'Vinyl bike',glider:'Side B',role:'Disc jockey'},
 {key:'bramble',name:'Bramble',owner:6,family:2,kind:'Tugboat ATV',glider:'Trade Wind',role:'Harbour captain'},
 {key:'orbit',name:'Orbit',owner:2,family:0,kind:'Lunar rover',glider:'Moonbeam',role:'Astronaut'},
 {key:'dingding',name:'Ding Ding',owner:3,family:2,kind:'Tram',glider:'Top Deck',role:'Tram conductor'},
 {key:'kage',name:'Kage',owner:4,family:1,kind:'Ninja bike',glider:'Shadow Fan',role:'Ninja'},
 {key:'shortcake',name:'Shortcake',owner:5,family:0,kind:'Cake kart',glider:'Sugar Wings',role:'Pastry chef'}
] as const

export const signature=cast.map((_,i)=>machines.findIndex(m=>m.owner===i))

/** Keep the original roadster / bike / ATV rotation for the rival lines.
 * A borrowed vehicle sits its owner out. If that leaves a class one short,
 * reserve the extra roadster for the gap. No duplicate riders or vehicles. */
export function gridFor(rider:number,vehicle:number){
 const ids=machines.map((_,i)=>(i+vehicle)%machines.length)
 const available=ids.filter(i=>i!==vehicle&&machines[i].owner!==rider)
 const seats=[vehicle]
 for(let i=1;i<6;i++){
  const family=(machines[vehicle].family+i)%3
  const match=available.findIndex(id=>machines[id].family===family)
  const index=match<0?available.findIndex(id=>machines[id].family===0):match
  seats.push(available.splice(index,1)[0])
 }
 return seats
}

export function gridRider(player:number,seat:number,vehicle=signature[player]){
 if(!seat)return player
 const grid=gridFor(player,vehicle)
 if(seat<grid.length)return machines[grid[seat]].owner
 return signature.findIndex((v,i)=>i!==player&&!grid.slice(1).includes(v))
}
// A review link may preselect a driver and optionally borrow a vehicle.
// Match only fixed catalogue entries, never fetch a path from the URL.
export function startingPair(search:string){
 const query=new URLSearchParams(search)
 const driver=query.get('driver')?.toLowerCase()
 const rider=Math.max(0,cast.findIndex(name=>name.toLowerCase()===driver))
 const ride=query.get('ride')?.toLowerCase()
 const choice=machines.findIndex(m=>m.key===ride)
 return {rider,model:choice<0?signature[rider]:choice}
}
