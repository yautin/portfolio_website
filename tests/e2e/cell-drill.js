import {readFileSync} from 'node:fs'

// Playwright and the local capture tool share these input-only fixtures. No
// development route or run editor is imported by the shipped arcade.
const runs=new Map(['no-bank','vault','courier'].map(name=>[name,
  JSON.parse(readFileSync(new URL('../../arcade/tests/sentinels/'+name+'.json',import.meta.url),'utf8'))]))

export async function seek(page,name,wave,tick=-1){
  const tape=Array.isArray(name)?name:runs.get(name)
  if(!tape)throw new Error('Unknown campaign')
  return page.evaluate(async ({wave,tick,tape})=>{
    const {Battle}=await import('/arcade/packages/cell-sentinels/commands.ts')
    const b=new Battle()
    const w=b.w
    let row=0
    const apply=()=>{
      const entry=tape[row++]
      const error=b.command(entry.cmd)
      if(error)throw Error('Rejected replay command '+JSON.stringify(entry)+' '+error)
    }
    for(let i=0;i<60000;i++){
      if(w.wave===wave&&w.state==='planning'&&tick<0){
        while(tape[row]?.w===wave&&tape[row].cmd.type!=='launch')apply()
        break
      }
      if(w.wave===wave&&w.state==='running'&&w.tick===tick)break
      while(tape[row]?.w===w.wave&&tape[row].t===w.tick)apply()
      if(w.state!=='running'||w.wave>wave)throw Error('Replay position unavailable')
      b.advance()
    }
    if(w.wave!==wave||w.tick!==Math.max(0,tick))throw Error('Replay desynchronised')
    const monitor=window.arcadeMonitor()
    if(monitor.mode!=='playing')throw Error('Expected active developmental player')
    // Replace only the development monitor’s live world. Input, projection,
    // engine clock, rendering, results, and save handling are unmodified.
    Object.assign(monitor.session.world,w)
    return {wave:w.wave,tick:w.tick,hearts:w.hearts,wallet:w.wallet}
  },{tape,wave,tick})
}

export async function ground(page,x,y,touch=false){
  const r=await page.locator('.cs-field').boundingBox()
  const offset=touch?Math.min(52,r.height*.17):0
  // Invert the finger offset as it tapers towards the lower edge.
  const top=y*r.height/810,bottom=r.height-top
  return [r.x+x*r.width/1200,r.y+top+Math.min(offset,bottom*.4)]
}

export async function state(page){
  return page.evaluate(()=>{
    const {mode,session}=window.arcadeMonitor()
    const {world:w}=session
    return {mode,wave:w.wave,state:w.state,tick:w.tick,wallet:w.wallet,hearts:w.hearts,heat:w.heat,casts:w.casts,
      recall:w.recall,bank:w.bank,learned:w.available,cursor:session.cursor,intent:session.intent,
      units:w.units.map(({id,x,y,hero,build,spent,policy,stats,links,aim,patrol})=>(
        {id,x,y,hero,build,spent,policy,links,aim,patrol,reach:stats.reach}
      ))}
  })
}
