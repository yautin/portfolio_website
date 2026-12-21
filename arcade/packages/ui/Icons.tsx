const paths={
  coffee:'M4 8h13v5a6 6 0 0 1-6 6H9a5 5 0 0 1-5-5ZM17 9h2a3 3 0 1 1 0 6h-2M3 21h16M7 5V3m4 2V2m4 3V3',
  film:'M3 8h18v12H3ZM3 8 2 4l18-2 1 4M9 4 7 7m8-4-2 4m-3 5 5 2-5 3Z',
  screen:'M3 4h18v13H3ZM12 17v3M7 20h10',
  keyboard:'M2 5h20v14H2ZM6 9h.2m3.7 0h.2m3.9 0h.2m3.7 0h.2M6 12h.2m3.7 0h.2m3.9 0h.2m3.7 0h.2M8 15h8',
  mobile:'M7 2h10q1 0 1 1v18q0 1-1 1H7q-1 0-1-1V3q0-1 1-1ZM11 18h2',
  back:'M20 12H4m7-7-7 7 7 7',
  next:'M4 12h16m-7-7 7 7-7 7',
  pause:'M8 5v14M16 5v14',
  play:'M6 4v16l13-8Z',
  full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  restore:'M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5',
  close:'M5 5l14 14M5 19 19 5',
  sound:'M3 9h4l5-4v14l-5-4H3ZM16 8c2 2 2 6 0 8m3-11c4 4 4 10 0 14',
  muted:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m-6 0 6-6',
  left:'M15 5l-7 7 7 7',
  right:'M9 5l7 7-7 7',
  settings:'M4 6h5m4 0h7M4 12h9m4 0h3M4 18h3m4 0h9M9 4v4h4V4ZM13 10v4h4v-4ZM7 16v4h4v-4Z',
  profile:'M5 20a7 6 0 0 1 14 0M12 12a4.4 4.4 0 1 1 0-8.8 4.4 4.4 0 0 1 0 8.8Z',
  retry:'M5 11a7.4 7.4 0 1 1 2 6m-2-6V4m0 7h7',
  lock:'M6 10h12v10H6ZM8 10V7a4 4 0 0 1 8 0v3M12 14v2',
  check:'M4 12l5 5L20 6',
  external:'M5 19 19 5M7 5h12v12',
  wave:'M2 10v4m4-9v14m4-16v18m4-14v10m4-12v14m4-9v4',
  medal:'M12 3l2.93 5.99 6.62.93-4.78 4.68 1.12 6.61-5.89-3.14-5.89 3.14 1.12-6.61-4.78-4.68 6.62-.93Z',
  lightning:'M14 2 4 14h7l-1 8 10-12h-7Z',
  up:'M5 12l7-7 7 7M12 5v15',
  skip:'M4 5v14l10-7ZM19 5v14',
  lantern:'M7 6h10l2 3v7l-3 2H8l-3-2V9ZM8 3h8M9 21h6m-6-9h6m-3-3v6',
  crane:'M2 8l6 2 2-7 4 8 5-5 3 2-3 .5-6 11-3-4-5-2ZM8 10l2 5m4-4-1 8',
  flame:'M12 2c4 4 7 8 7 12a7 7 0 0 1-14 0c0-4 3-8 7-12ZM12 12c1 2 2 2 2 4a2 2 0 0 1-4 0c0-2 1-2 2-4Z',
  pad:'M6 7h12c2 0 3 7 3 10s-4 0-6-2H9c-2 2-6 5-6 2S4 7 6 7ZM6 11h4m-2-2v4m7-1h.2m2-2h.2'
}
export type SymbolName=keyof typeof paths
export function Icon({name,size=22}:{name:SymbolName;size?:number}){
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={name==='play'?'currentColor':'none'} stroke="currentColor" strokeWidth={name==='pause'?3.7:1.9} strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>
}
