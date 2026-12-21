import {type Batch,cream,ink,lemon,pink,pi} from './vinyl'
import {dogs} from './grid'
export function driver(b:Batch,id:number,index:number,shirt:string,t:number,hero:boolean,pass:number,motion:number,hop:number){
  const f=b.part.bind(b)
  const [,,fur,dark,light]=dogs[id]
  const tension=0,sway=Math.sin(t*10+index)
  const blink=Math.sin(t*2.93+index)>.993,flop=[0,3,4,6,7,10,11].includes(id)
  const squat=[4,9,11].includes(id)
  const scowl=id===2||id===11
  f(squat?'loaf':'pearl',fur,0,.068,0,id===8?1.35:1.54,squat?1.18:1.362,1.322)
  if(id===5||id===6){
   for(let j=0;j<12;j++){
    const a=pi*j/6
    f('round',id===6?dark:light,.64*Math.cos(a),.64*Math.sin(a)+.15,.04,.55,.64,.65)
   }
  }
  if(id===10||id===3){
   for(const [x,y,z,size] of [[.26,.16,.58,.36],[-.28,.42,.472,.28],[.418,.492,.285,.21],[-.38,-.12,.513,.18],[.1,.648,.172,.186]])f('round',id===3?light:dark,x,y,z,size)
  }
  if(id===10){
   f('round',dark,-.19,.55,-.383,.232,.253,.24)
   f('round',dark,-.531,.34,-.351,.186)
  }
  if(id===11)f('loaf',cream,0,.15,0,.388,1.276,1.381)
  if(id===3||id===10)f('round',id===10?dark:cream,.365,.065,-.547,.48,.52,.26)
  f('round',light,0,-.193,-.216,1.39,.87,1.015)
  if(id===4||id===9){
   for(const i of [-1,1])f('pearl',dark,i*.327,.056,-.612,.614,.58,.286)
   f('pearl',light,0,-.163,-.62,1.19,.63,.48)
   if(id===4)for(const s of [-1,1]){
    f('pearl','#a26f51',s*.188,.421,-.652,.44,.052,.069,0,0,s*.16)
    f('round',cream,s*.34,.303,-.71,.162,.067,.123)
   }
  }
  if(id===11)for(const i of [-1,1])f('round',light,i*.267,-.235,-.628,.677,.61,.524)
  if(id===1||id===3||id===9)f('pearl',light,0,.126,id===9?-.5:-.397,.284,1.09,.595,-.15)
  if(id===11)for(const s of [-1,1])f('loaf',cream,s*.265,-.368,-.855,.138,.158,.088,-.34,0,s*.16)
  if(id===7)for(const s of [-1,1])f('round',light,s*.51,-.17,-.07,.666,.653,1.057)
  for(const s of [-1,1]){
   const lag=.14*sway*(motion+hop)+.04*Math.sin(3*t)
   if(flop){
    const short=id===4||id===11
    if(id===7||id===3)for(let j=0;j<3;j++)f('pearl',dark,s*(.685+j*.038),-.154-j*.121,.27-j*.18,.45,.636,.51,-.3)
    if(id===4)f('pearl',dark,s*.69,.535,-.145,.51,.577,.38,0,0,-s*.61)
    f('pearl',dark,s*.711,short?.44:-.045,.189,id===6?.62:.47,short?.654:id===7?1.05:1.31,.672,-.4-.5*tension-lag,0,s*(.088+hop*.51))
    if(id===6)f('round',dark,s*.83,-.427,.27,.72)
   }
   else {
    const turn=-s*(id===1?.48:id===2?.19:.32)+lag
    const h=id===8?1.34:id===9?1.11:id===1?.98:id===2?.747:.82
    f(id===9?'round':'ear',id===8?dark:fur,s*.557,.728,.045,.716,h,1.18,-.1-lag,0,turn)
    f(id===9?'round':'ear',pink,s*.558,.724,-.071,.477,h*.715,.936,-.11-lag,0,turn)
   }
   const z=squat?(id===11?-.696:-.762):s>0&&(id===3||id===10)?-.682:-.59
   if(id!==4)f('round',id===11?dark:light,s*.369,.328,squat?z+.024:-.536,.215,.099,.086,0,0,scowl?s*.47:-.18*s)
   f('pearl',ink,s*.35,.096,z,squat?.182:.154,blink?.025:scowl?.134:.224,.134)
   if(!blink)f('small','#ffffff',s*.35-.017,.122,z-.062,.052)
   f('round','#f88979',s*.486,-.082,squat?z:-.543,.165,.077,.063,0,-s*.62)
  }
  f('round','#582437',0,-.314,-.64,.54,.346,.238)
  if(id!==2||(!hero&&!pass))f('round','#ff6382',0,-.429-.05*motion,-.737,.286,.274,.166,.44)
  for(const s of [-1,1])f('pearl',light,s*.146,-.159,-.628,.446,.349,id===0?.687:.44)
  f('loaf',ink,0,-.039,id===0?-.958:-.842,.338,.211,.227)
  f('small','#928699',-.058,-.001,id===0?-1.071:-.957,.09,.041,.018)
  f('tin',shirt,0,-.51,0,1.03,.146,1.03)
  f('tin',lemon,0,-.546,-.53,.247,.079,.247,pi/2)
  // Leather racing goggles sit clear of the muzzle and fold behind the ears.
  for(const s of [-1,1]){
   f('ring','#65322a',s*.224,.584,-.342,.538,.51,.64,-.75,s*.22)
   f('pearl','#204267',s*.224,.598,-.362,.356,.383,.13,-.75,s*.22)
   f('small','#67dafa',s*.224-.037,.645,-.395,.167,.065,.08,-.72,0,.32)
  }
  f('loaf','#683c35',0,.539,-.504,.187,.083,.072)
}
