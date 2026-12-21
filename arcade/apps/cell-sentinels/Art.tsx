import {heroes,kinds,type Hero,type Kind,type Build} from '../../packages/cell-sentinels/content'
const shapes={
  heart:<><path fill="#ff607c" d="M12 21C11 20 1.5 14 1.5 7.7A5.5 5.5 0 0 1 12 5.4a5.5 5.5 0 0 1 10.5 2.3C22.5 14 13 20 12 21Z"/><path d="M5 9q0-3 3-3" strokeWidth="1.7"/></>,
  atp:<><path d="m12 1 9.6 5.4v11.2L12 23l-9.6-5.4V6.4Z" fill="#ffbd3e" stroke="#ffe899"/><path d="m13.2 3.7-7.1 10h5L10 20.3l8-11h-5.8Z" fill="#824012" stroke="none"/></>,
  wave:<><path d="M1.6 8q3 4 6.9 0T15 8t7.4 0M1.6 14q3 4 6.9 0t6.5 0q3.5 4 7.4 0"/></>,
  undo:<><path d="M8 5 2.5 10 8 15"/><path d="M2.5 10H15q6 0 6 5t-6 5h-3"/></>,
  guide:<><path d="M2 5Q6 2 12 5q6-3 10 0v15q-5-3-10 0-6-3-10 0ZM12 5v15M6 9l2 .5m8 0 2-.5M6 13l2 .5m8 0 2-.5"/></>,
  close:<path d="m6 6 12 12M6 18 18 6"/>,
  back:<path d="m15 5-7 7 7 7"/>,
  crown:<><path d="M4 17 2 6l6 4 4-7 4 7 6-4-2 11Z" fill="#ffd15c"/><path d="M5 20h14"/></>,
  ghost:<><path d="M3.5 20v-9a8.5 8.5 0 0 1 17 0v9L16 17l-4 4-4-4Z" fill="#c2f6ff"/><path d="M9 11v1m6-1v1" stroke="#154662" strokeWidth="2.8"/></>,
  launch:<path d="M6 3.5q0-1.5 1.5-.7l13.2 8.4q1.2.8 0 1.6L7.5 21.2Q6 22 6 20.5Z" fill="currentColor" stroke="none"/>,
  tree:<><path d="M5 5v6l7 3v5m0-5 7-3V5m-7 9V6"/><circle cx="5" cy="4" r="2"/><circle cx="12" cy="4" r="2"/><circle cx="19" cy="4" r="2"/><circle cx="12" cy="20" r="2"/></>,
  next:<path d="m9 5 7 7-7 7"/>,
  aim:<><circle cx="12" cy="12" r="8"/><path d="M2 12h5m10 0h5M12 2v5m0 10v5"/><circle cx="12" cy="12" r="1"/></>,
  lock:<><path d="M5 10h14v11H5Zm3 0V7a4 4 0 0 1 8 0v3M12 15v2"/></>,
  speed:<path d="M4 5l7 7-7 7m9-14 7 7-7 7"/>,
  check:<path d="m4 13 5 5L20 6"/>,
  warning:<path d="M12 3 1.5 21h21L12 3Zm0 6v5m0 3v.3"/>,
  up:<path d="m6 15 6-6 6 6"/>,
  down:<path d="m6 9 6 6 6-6"/>,
  Peel:<><path d="M4 17V11a8 8 0 0 1 16 0v6m-16 0h16l2 4H2ZM12 3v5l-2 3 3 3v3"/></>,
  Reveal:<><path d="M2 4q10 4 20 0 0 14-10 17Q2 18 2 4ZM6 10l3 1m9-1-3 1m-6 4q3 3 6 0"/></>,
  Extract:<><circle cx="12" cy="12" r="10"/><path d="m12 5 2 5 5 .5-4 3 1 5-4-3-4 3 1-5-4-3 5-.5Z" fill="#ed5c56"/></>
}
export function Icon({name,size=20}:{name:keyof typeof shapes;size?:number}){
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.1}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[name]}</svg>
}
export function Portrait({hero,kind}:{hero?:Hero;kind?:Kind}){
  const i=hero?heroes.indexOf(hero):kinds.indexOf(kind!)
  return <span aria-hidden="true" className={'cs-portrait'+(hero?'':' cs-foe')}
    style={{backgroundPosition:(i%5)*25+'% '+(i>=5?100:0)+'%'}}/>
}
export function Model({hero,build}:{hero:Hero;build:Build}){
  return <canvas className="cs-model" width={160} height={160}
    data-cs-portrait={hero+'-'+build.join('')} aria-label={hero+' '+build.join(' / ')}/>
}
export function ATP({value}:{value:number}){
  return <span className="cs-price"><Icon name="atp" size={17}/>{value}<span className="cs-reader"> ATP</span></span>
}
