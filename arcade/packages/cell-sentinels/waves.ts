import type {Counter,Kind} from './content'
import type {Lane} from './geometry'

export type Spawn={tick:number;lane:Lane;kind:Kind;segment?:number;group?:number}
type Profile={hp:number;speed:number;large:boolean;armor:Counter|null;hint:string}
export const foes:Record<Kind,Profile>={
  Blip:{hp:22,speed:90,large:false,armor:null,hint:'Gulp eats small foes whole.'},
  Dashbug:{hp:27,speed:107,large:false,armor:null,hint:'Doubles its speed out of bends. Try a net.'},
  Splitzy:{hp:46,speed:94,large:false,armor:null,hint:'Splits into two runners. Bind the pair with Tight Weave.'},
  Sporeball:{hp:81,speed:80,large:true,armor:null,hint:'Drops three Blips on the first straight.'},
  Sludge:{hp:113,speed:74,large:true,armor:null,hint:'Film halves incoming damage. Boomi scrubs it.'},
  Wriggles:{hp:85,speed:77,large:true,armor:null,hint:'Each of four segments costs one beat. Line up harpoons.'},
  Capsulo:{hp:38,speed:87,large:false,armor:'Peel',hint:'Peel the dome before attacking.'},
  Mimic:{hp:37,speed:100,large:false,armor:'Reveal',hint:'Reveal the mask for everyone or use Vesper’s private sight.'},
  Hijack:{hp:43,speed:91,large:false,armor:'Extract',hint:'Extract the red star to free the courier.'},
  Prince:{hp:235,speed:54,large:true,armor:'Peel',hint:'Peel, Reveal, then Extract. Recall only opens escorts.'},
}
export const families={Peel:'Capsulo',Reveal:'Mimic',Extract:'Hijack'} as const
// Every string is an explicit set of arrivals in seconds, relative to launch.
// Uppercase initials distinguish Blip / Sporeball (O), Splitzy (S) and Sludge (L).
const codes:Record<string,Kind>={B:'Blip',D:'Dashbug',C:'Capsulo',M:'Mimic',H:'Hijack',S:'Splitzy',O:'Sporeball',L:'Sludge',W:'Wriggles',P:'Prince'}
function lanePlan(lane:Lane,line:string):Spawn[]{
  if(!line)return []
  return line.split(' ').map(token=>({lane,kind:codes[token[0]],tick:Math.round(Number(token.slice(1))*60)}))
}
function wave(title:string,upper:string,lower=''){
  return {title,spawns:[...lanePlan('upper',upper),...lanePlan('lower',lower)].sort((a,b)=>a.tick-b.tick)}
}
export const waves=[
  wave('First contact','B0 B2 B7 B12 B17 B22.5'),
  wave('A second route','B0 B1 B6 B10 B15 B16 B22','D4 D20'),
  wave('Under the dome','B0 B2 C6 B7 B8 B12 B16 B20 B24'),
  wave('Shell parade','C0 B1 C3 B4 C7 B9 B15 B19','D2 B5 D10 D18 D24'),
  wave('Behind the smile','B2 D5 B9 D15 B20 B24','B0 B6 M7 B8'),
  wave('Four bells','C0 C2 C5 C9 B13 B16 B19','B1 B2 B3 B4 B8 B9 B10 D24'),
  wave('Rescue mission','H0 B1 B3 C6 D10 B18 D24','B2 B5 H8 H10 B11 M18 B24'),
  wave('Better together','S0 B2 S4 S6 D10 C12 S14 D24','O1 B3 S7 B8 H11 M12 S17'),
  wave('Sticky business','L0 C1 C2 C3 B5 S8 M10 D17 D19','D2 L5 C6 C7 H8 B10 H12 B13 C18'),
  wave('The masquerade','C0 C1 C2 M5 M6 B7 S10 M14 D17 M19','M0 B3 C5 M7 S9 B11 M15 D17 D19'),
  wave('Four of a kind','D0 D1 S3 O5 M7 H9 C11 M13 D16','W0 B3 B4 L6 W8 C10 C11 H13 S14 D17'),
  wave('Search and rescue','H0 H1 H2 B3 O5 H7 S9 H10 H11 D14 D16','M0 M1 M2 S5 M7 M8 M9 L11 C13.5 C14.5 C15.5'),
  wave('Switchback','D0 D1 D2 D3 M5 M6 M7 L8 W10 M12 S14 C15 D17','D0 D1 D2 D3 H4 H5 H6 O7 C9 S11 H12 H13 H14 D17'),
  wave('All hands','C0 C.65 C1.3 M2 M2.65 M3.3 H4 H4.65 H5.3 L7 H8 H8.65 H9.3 C11 C11.65 C12.3 M14 M14.65 M15.3 D17',
    'M0 M.65 M1.3 H2 H2.65 H3.3 C4 C4.65 C5.3 W7 C9 C9.65 C10.3 M11 M11.65 M12.3 H13 H13.65 H14.3 D17'),
  wave('The Patchwork Prince','P0')
]
export const escorts:Kind[][]=[
  ['Capsulo','Blip','Dashbug'],['Mimic','Mimic','Blip'],['Hijack','Hijack','Dashbug']
]
