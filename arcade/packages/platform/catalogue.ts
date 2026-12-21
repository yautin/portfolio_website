import type {GameID} from './types'

// Public copy only. The static entry builder and the live router read the
// same text without importing a game engine, account client or component.
export const catalogue={
  arcade:{
    title:'For fun',
    description:'Race in Crownpaw Grand Prix on Marco Ng’s arcade. The Last Lantern and Cell Sentinels are in progress.',
    alt:'The arcade posters show a kart-racing corgi, a keeper carrying a lantern and a pink axolotl chasing an invader.',
  },
  'long-dog-grand-prix':{
    title:'Crownpaw Grand Prix',
    description:'Race through Crownpaw Kingdom in a kart, on a bike or on an ATV. Drift through the palace and glide over the falls, then try sixteen Classic circuits.',
    alt:'Crownpaw Grand Prix. Mochi the corgi in a red racing kart on the palace parade route.',
  },
  'last-lantern':{
    title:'The Last Lantern',
    description:'Leave a light behind. Call it back through shadows to wake a city above the clouds in this twelve-stage action platformer.',
    alt:'The Last Lantern. A keeper in a red scarf raises a lantern over a city in the clouds.',
  },
  'cell-sentinels':{
    title:'Cell Sentinels',
    description:'Defend the heart through fifteen waves of invaders. Build a team of tiny sentinels, evolve their abilities and recall past victories to guard two winding routes.',
    alt:'Cell Sentinels. Gulp the pink axolotl reaches out with two huge suction mitts.',
  },
}
// Public links can change without renaming the ID used by old bookmarks,
// cloud rows, preferences, recordings, or the local asset distribution.
export const slug=(id:GameID|'arcade')=>id==='long-dog-grand-prix'?'crownpaw-grand-prix':id
export function entry(id:GameID|'arcade'='arcade'){
  const {title,description,alt}=catalogue[id]
  const domain='https://marco-ng.com'
  const path='/fun'+(id==='arcade'?'':'/'+slug(id))
  const url=domain+path
  const image=domain+'/arcade/links/'+slug(id)+'.jpg'
  const label=title+' — Marco Ng'
  return {
    title:label,url,path,
    tags:{
      description,'og:url':url,'og:title':label,'og:site_name':'Marco Ng','og:description':description,
      'og:image':image,'og:image:alt':alt,'twitter:title':label,
      'twitter:description':description,'twitter:image':image
    }
  }
}
