// Input traces produced off-page. No game state or save writes in the browser.
import {Journey} from '../packages/last-lantern/journey.ts'
import {Walker,visit} from '../tests/walker.ts'
import {Race} from '../packages/after-midnight/physics.ts'
import {drive,testDrive,defaults} from '../tests/drive.ts'

export function path(level,keeper){
  const race=keeper?new Journey(visit(level),()=>{}):new Race(testDrive(level),()=>{})
  const bot=new Walker()
  const inputs=[]
  while(keeper?!race.won:race.state==='playing'){
    const keys=keeper?bot.choose(race):drive(race)
    inputs.push([keys.right-keys.left,keys.up,keys.down,keys.a,keys.b,keys.c,keys.d])
    race.step(keys,defaults)
    if(inputs.length>36000)throw Error('Path unavailable')
  }
  return {race,inputs}
}
