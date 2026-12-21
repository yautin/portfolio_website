// Scoring and picture must run the same inputs, including the spacing
// between controller samples. This module is only used in the local studio.
import {controller,lastTurn} from '../../tests/crownPilot'
import {pilot,type Race} from '../../packages/long-dog-grand-prix/crown/race'
import {neutral} from '../../packages/input/controls'
import {defaultPrefs} from '../../packages/platform/settings'

export function raceTake(r:Race,duel=false,cadence=0){
 if(duel)return lastTurn(r)
 if(cadence>0)return controller(r,cadence)
 const prefs=defaultPrefs(false)
 return ()=>r.step(neutral(),prefs,pilot(r.me,r.field,r.tick))
}
