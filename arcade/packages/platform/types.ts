// New titles are local until explicitly admitted to the remote save contract.
export const cloudGameIds=['long-dog-grand-prix','last-lantern'] as const
export const gameIds=[...cloudGameIds,'cell-sentinels'] as const
export type GameID=typeof gameIds[number]
export type Quality='auto'|'high'|'low'
export type Action='left'|'right'|'up'|'down'|'a'|'b'|'c'|'d'
export type Controls = Record<Action,number> & {tapB?:boolean}
export type AudioSettings = { master:number; music:number; fx:number; ambience:number; mute:boolean; soft:boolean }
export type Preferences = {
  audio:AudioSettings; quality:Quality; touch:boolean; reduce:boolean; assist:boolean; throttle:boolean; sensitivity:number; deadzone:number
  bindings:Partial<Record<GameID,Partial<Record<Action,string>>>>
}
export type Standing={id:number;points:number;wins:number;elapsed:number;last:number}
export type Launch = { rider?:number; kingdom?:boolean; cup?:boolean;table?:Standing[]; id:GameID; level:number; vehicle:number; paint:number; trial:boolean; ghost:boolean; profile:string; generation?:number }
export type Finisher={id:number;rider:number;model:number;time:number}
export type KingdomStats = {order?:Finisher[];classified?:boolean;boosts:number;rings:number;highs:number;passes:number;laps:number[];lead?:number;ahead?:{id:number;gap:number}}
export type Result = { kingdom?:KingdomStats; place?:number;table?:Standing[];trialMedal?:number;trialOnly?:boolean; time:number; score:number; medal:number; memory?:boolean; trialTime?:number }
export type LevelInfo = {name:string; area:string; goal:string}
export type RecordBook = {version:1; stamp:number; reset?:number; results: Record<number,Result>}
export type DriverCue = 'count'|'go'|'boost'|'link'|'scrape'|'near'|'pass'|'gate'|'stumble'|'win'|'lose'|'jump'|'dash'|'strike'|'parry'|'hurt'|'cast'|'return'|'light'|'memory'|'step'|'warn'|'bell'|'shatter'|'hit'|'land'|'menu'|'chime'|'faint'|'block'|'settle'|'skip'|'swift'|'royal'|'delivered'|'gale'|'incoming'|'flutter'|'ricochet'
export type Cue = (event:DriverCue,pan?:number)=>void
export type SoundFrame = {driftStage?:number; offRoad?:number; roadContact?:number; throttle?:number; brake?:number; area:number; energy:number; model?:number; finale?:boolean; rpm?:number; gas?:number; skid?:number; tunnel?:boolean; speed?:number; pan?:number; danger?:number}
export type ItemReel={item:string;age:number;at:number;left:number;handoff?:number}
export type ScoreDisplay = {
  kingdom?:{letter?:boolean;gale?:{time:number;clear:boolean};royal?:boolean;primary?:ItemReel;reserve?:ItemReel;location:string;air:boolean;stage:number;rings:number;snag:number;count:number;wrong:boolean;ghost?:number;gap?:number;lead?:number}
  radar?:{box:string;path:string;forks?:string[];overpass?:string;dots:{x:number;z:number;rider?:number;yaw?:number}[]}
  lap?:number;place?:number;item?:string;tension?:number;fold?:number;shield?:boolean;photo?:boolean;ready?:boolean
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
  canRetryWave?():boolean
  retryWave?():void
  cancel?():void
  skip?():void
  destroy():void
  replay?():void
  watching?():boolean
  celebrationDuration?:number
  celebrate?(seconds:number):Result|void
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
