// The Last Lantern's off-page controller trace. Crownpaw uses crownPilot.ts.
import {Journey} from '../packages/last-lantern/journey.ts'
import {Walker,visit} from '../tests/walker.ts'
import {defaultPrefs} from '../packages/platform/settings.ts'

export function lanternPath(level){
  const journey=new Journey(visit(level),()=>{})
  const prefs=defaultPrefs()
  const bot=new Walker()
  const inputs=[]
  while(!journey.won){
    const keys=bot.choose(journey)
    inputs.push([keys.right-keys.left,keys.up,keys.down,keys.a,keys.b,keys.c,keys.d])
    journey.step(keys,prefs)
    if(inputs.length>36000)throw Error('No path through chapter '+(level+1))
  }
  return {journey,inputs}
}
