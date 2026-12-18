export type GameID='after-midnight'|'last-lantern'
export type Quality='auto'|'high'|'low'
export type Action='left'|'right'|'up'|'down'|'a'|'b'|'c'|'d'
export type Controls = Record<Action,number>
export type AudioSettings = { master:number; music:number; fx:number; ambience:number; mute:boolean; soft:boolean }
export type Preferences = {
  audio:AudioSettings; quality:Quality; touch:boolean; reduce:boolean; assist:boolean; throttle:boolean; sensitivity:number; deadzone:number
  bindings:Partial<Record<GameID,Partial<Record<Action,string>>>>
}
export type Launch = { id:GameID; level:number; vehicle:number; paint:number; trial:boolean; ghost:boolean; profile:string; generation?:number }
export type Result = { time:number; score:number; medal:number; memory?:boolean; trialTime?:number }
export type LevelInfo = {name:string; area:string; goal:string}
export type RecordBook = {version:1; stamp:number; reset?:number; results: Record<number,Result>}
export type DriverCue = 'count'|'go'|'boost'|'link'|'scrape'|'near'|'pass'|'gate'|'stumble'|'win'|'lose'|'jump'|'dash'|'strike'|'parry'|'hurt'|'cast'|'return'|'light'|'memory'|'step'|'warn'|'bell'|'shatter'|'hit'|'land'|'menu'|'faint'|'block'
export type Cue = (event:DriverCue,pan?:number)=>void
export type SoundFrame = {area:number; energy:number; model?:number; finale?:boolean; rpm?:number; gas?:number; skid?:number; tunnel?:boolean; speed?:number; pan?:number; danger?:number}
export type ScoreDisplay = {
  time:number; score:number; progress:number; message:string; caption?:string; pad?:boolean
  speed?:number; rpm?:number; boost?:number; combo?:number; sliding?:boolean; limit?:number; split?:number; signals?:number; signal?:[number,number]; gear?:number; turn?:number; charge?:boolean; chain?:number
  hearts?:number; health?:number; vow?:number; fuel?:number; light?:string; found?:boolean; boss?:number; seals?:number
}
export type View = {width:number; height:number; ratio:number; low:boolean; reduce:boolean}
export interface Session {
  mount(host:HTMLElement,signal:AbortSignal,loaded:(progress:number)=>void):Promise<void>
  resize(view:View):void
  step(keys:Controls,prefs:Preferences):void
  render(alpha:number):void
  sound():SoundFrame
  hud():ScoreDisplay
  status():'playing'|'lost'|'won'
  result():Result
  restart():void
  destroy():void
  replay?():void
  watching?():boolean
  saveReplay?():Promise<void>
  debug?():unknown
  summary?():string
}
export type Create = (launch:Launch, cue:Cue)=>Session
export interface GameMeta {
  id:GameID; title:string; genre:string; description:string
  controls:Partial<Record<Action,[label:string,key:string,short:string]>>
  levels:LevelInfo[]
  load:()=>Promise<{create:Create;score:import('../audio/rack').Score}>
}
