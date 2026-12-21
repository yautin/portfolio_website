// Input traces produced off-page. No game state or save writes in the browser.
import {Journey} from '../packages/last-lantern/journey.ts'
import {Walker,visit} from '../tests/walker.ts'
import {Course} from '../packages/long-dog-grand-prix/track.ts'
import {Race} from '../packages/long-dog-grand-prix/race.ts'
import {drive,defaults} from '../tests/drive.ts'

export function path(level,keeper,trial=false){
  const race=keeper?new Journey(visit(level),()=>{}):new Race(new Course(level),1,trial)
  const bot=new Walker()
  const inputs=[]
  while(keeper?!race.won:!race.me.finish){
    const keys=keeper?bot.choose(race):drive(race)
    inputs.push([keys.right-keys.left,keys.up,keys.down,keys.a,keys.b,keys.c,keys.d])
    race.step(keys,defaults)
    if(inputs.length>36000)throw Error('Path unavailable')
  }
  return {race,inputs}
}
