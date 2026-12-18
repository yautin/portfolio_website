import {clamp,mix,smooth} from '../platform/math'

export type Span=[start:number,end:number]
type Turn=[distance:number,heading:number,elevation:number]
export type Course={
  name:string; area:0|1|2; turns:Turn[]; tunnels:Span[]; bridges:Span[]
  kind:'run'|'drift'|'sprint'|'finale'; cutoff:number; silver:number; gold:number; target:number
  transfers?:[number,number]; signals:Span[]; required:number; spacing:number; seed:number; wet:number; narrative:string
}
export const districts=['Harbour','Central','Summit']
export const models=[
  {name:'Arc 86',type:'Grand tourer',power:12.8,top:52,grip:1,yaw:1,catch:1,length:4.48,shift:1},
  {name:'Kite S',type:'Rally special',power:14,top:50,grip:1.15,yaw:1.18,catch:1.14,length:4.08,shift:1.09},
  {name:'Tempest',type:'Longtail',power:13.8,top:57,grip:.95,yaw:1.08,catch:.84,length:4.85,shift:.93}
]
export const finishes=[
  {name:'Porcelain',hex:'#fff5e4'},{name:'Saffron',hex:'#ff9b29'},{name:'Cerulean',hex:'#62c1ed'},
  {name:'Cinnabar',hex:'#ed3a35'},{name:'Orchid',hex:'#cc94f8'},{name:'Graphite',hex:'#50526a'}
]
const first:Course={
  signals:[[285,-4.55],[915,4.5],[1420,-3.4],[1890,-4.2],[2390,4.55],[3100,-4.45],[3800,-4.6],[4410,4.1]],required:3,
  name:'Signal found',area:0,kind:'run',seed:1238,wet:.75,cutoff:146,silver:110,gold:93,target:0,spacing:300,
  narrative:'The last ferry has gone. Pick up the signal across the bay.',
  turns:[
    [170,0,1],[320,-32,5],[260,14,2],[225,37,-3],[225,6,-2],
    [205,-22,1],[350,17,4],[280,-24,3],[180,-12,1],[265,33,-3],
    [200,38,-2],[210,-9,1],[185,-40,2],[280,23,3],[200,14,1],
    [225,-27,-1],[235,-26,2],[310,23,6],[280,0,5],[230,0,2]
  ],
  tunnels:[[1190,1540],[3100,3410]],bridges:[[260,800],[3740,4500]]
}

const breakwater:Course={
  name:'Breakwater',area:0,kind:'drift',seed:331,wet:.89,cutoff:158,silver:15600,gold:42800,target:4200,spacing:427,
  required:0,signals:[[348,4.2],[717,-4.2],[1558,4.38],[2030,-4.3],[2790,4.3],[3370,-4.2],[4290,4.2],[4760,-4.1]],
  narrative:'The decks are live. Link the long corners to bring in the lead synth.',
  turns:[
    [140,0,1],[310,49,4],[178,18,6],[284,-38,4],[184,0,2],
    [211,41,1],[305,-25,4],[206,39,7],[147,20,6],[270,-42,1],
    [210,-8,-2],[247,52,1],[198,-6,6],[215,-47,5],[282,14,1],
    [198,-37,2],[226,28,6],[178,43,5],[260,-35,1],[198,9,3],
    [255,47,0],[183,-4,1],[209,-28,4],[224,0,2],[131,0,2]
  ],tunnels:[[1016,1272],[2312,2688],[3848,4232]],bridges:[[160,832],[2872,3568]]
}
const crossing:Course={
  name:'Final ferry',area:0,kind:'sprint',seed:33,wet:.45,cutoff:142,silver:119,gold:104,target:0,spacing:227,
  required:4,signals:[[432,4.1],[1130,-4.42],[1560,4.44],[2220,-4.25],[2780,4.5],[3190,-4.1],[3991,-4.64],[4628,4.3],[5240,-4.2]],
  narrative:'Race the morning ferry across the water. Boost out of the tunnel.',
  turns:[
    [195,0,1],[360,38,8],[197,38,12],[300,-12,7],[230,-26,1],
    [288,9,-3],[296,41,-2],[242,10,2],[189,-23,6],[248,12,8],
    [321,45,6],[162,34,1],[282,-8,-1],[330,35,3],[208,31,2],
    [352,-29,6],[398,-30,10],[235,21,7],[197,9,5],[274,0,1],[257,0,0]
  ],tunnels:[[1384,1792],[2656,3248]],bridges:[[240,1200],[3624,4784]]
}
const market:Course={
  name:'Night market',area:1,kind:'run',seed:404,wet:.92,cutoff:158,silver:121,gold:100,target:0,spacing:208,
  required:4,signals:[[301,-4.24],[863,4.36],[1301,-4.41],[1866,4.32],[2475,-4.1],[2990,4.28],[3460,-4.4],[3977,4.23],[4750,-4.45],[5240,4.11]],
  narrative:'Follow the market lights. Thread the traffic for an extra burst of charge.',
  turns:[
    [145,0,0],[214,-49,4],[171,-48,7],[281,17,8],[184,17,5],[208,-23,3],
    [244,-38,2],[173,11,4],[152,11,9],[212,49,12],[206,43,8],[240,-16,4],
    [218,-38,3],[222,8,4],[160,33,7],[206,-15,5],[237,-51,2],[282,28,6],
    [148,28,9],[266,-17,7],[190,20,9],[277,-38,10],[291,6,5],[236,0,2],[181,0,1]
  ],tunnels:[[2048,2352],[3792,4032]],bridges:[]
}
const staticRun:Course={
  name:'Dead air',area:1,kind:'drift',seed:5014,wet:1,cutoff:176,silver:20900,gold:47500,target:6300,spacing:306,
  required:0,signals:[[482,-4.28],[1035,4.12],[1561,-4.29],[2290,4.18],[3013,4.55],[3592,-4.2],[4218,-4.45],[5010,4.54]],
  narrative:'A blackout at the station. Keep the song alive from one bend to the next.',
  turns:[
    [160,0,2],[226,43,4],[225,-19,9],[186,-53,11],[255,28,6],[189,44,7],
    [205,-23,10],[163,7,13],[263,-51,7],[276,15,2],[174,46,1],[271,-26,7],
    [193,-23,9],[182,37,8],[185,-16,12],[236,-53,8],[245,18,6],[180,49,11],
    [213,-27,9],[197,-38,5],[282,34,3],[176,-16,6],[252,44,7],[241,-29,4],
    [263,0,0],[176,0,0]
  ],tunnels:[[896,1152],[2632,3016],[4352,4704]],bridges:[[3328,3888]]
}
const arterial:Course={
  name:'Five past two',area:1,kind:'sprint',seed:7217,wet:.68,cutoff:150,silver:123,gold:107,target:0,spacing:181,
  required:5,signals:[[388,4.18],[940,-4.44],[1520,-4.18],[2134,4.11],[2742,-4.2],[3292,4.22],[3881,-4.33],[4420,4.11],[5131,-4.1],[5611,4.2]],
  narrative:'The midnight train takes the high line. Get to North Gate before it pulls out.',
  turns:[
    [210,0,2],[244,34,5],[169,36,3],[294,-16,4],[263,-22,12],[312,-39,14],
    [206,15,8],[208,48,4],[189,36,6],[268,-17,3],[255,-13,8],[224,-47,9],
    [183,-47,10],[275,7,12],[187,43,10],[278,-11,7],[171,-6,8],[194,44,4],
    [251,29,10],[219,-18,7],[291,12,14],[215,-39,11],[309,37,7],[199,9,4],
    [212,0,2],[170,0,1]
  ],tunnels:[[536,896],[1552,1792],[2688,2960],[4584,4904]],bridges:[[3000,3600]]
}
const ridge:Course={
  name:'Above the clouds',area:2,kind:'run',seed:903,wet:.45,cutoff:174,silver:131,gold:108,target:0,spacing:288,
  required:5,signals:[[340,-4.1],[905,4.01],[1521,-4.1],[2142,4.13],[2616,-4.21],[3150,4.08],[3810,-4.22],[4270,4.22],[4900,-4.2],[5490,4.21]],
  narrative:'Climb above the last streetlight. Brake before the tightest bends.',
  turns:[
    [201,0,4],[225,-45,14],[257,-12,20],[210,45,33],[188,14,35],[243,-52,46],
    [229,-30,49],[268,18,56],[189,56,67],[239,-17,78],[212,-25,85],[185,27,87],
    [287,-42,98],[219,-18,103],[251,46,117],[212,-17,119],[151,-42,123],[268,28,135],
    [265,-46,144],[213,-28,149],[187,29,152],[279,-38,165],[259,19,174],[190,9,179],
    [267,0,189],[183,0,191]
  ],tunnels:[[934,1272],[2464,2736],[4472,4736]],bridges:[[3000,3632]]
}
const snakes:Course={
  name:'Serpentine',area:2,kind:'drift',seed:941,wet:.55,cutoff:181,silver:27700,gold:57800,target:9800,spacing:383,
  required:0,signals:[[361,4.1],[892,-4.21],[1392,4.24],[2119,-4.19],[2733,4.1],[3218,-4.2],[3877,4.18],[4487,-4.07],[5132,4.21]],
  narrative:'Send an answer across the valley. Slide through the hairpins without breaking the chain.',
  turns:[
    [169,0,6],[207,56,17],[252,-31,24],[230,-55,35],[264,31,40],[162,42,49],
    [232,-38,60],[168,9,65],[169,41,70],[241,-47,79],[163,-22,88],[237,58,96],
    [211,4,101],[165,-41,111],[224,33,115],[189,4,116],[177,-34,117],[277,52,118],
    [168,48,112],[258,-39,98],[174,-58,89],[248,29,79],[180,-12,74],[255,48,68],
    [231,-37,58],[272,0,53],[154,0,51]
  ],tunnels:[[1208,1536],[3520,3784]],bridges:[[1664,2256],[4536,5008]]
}
const descent:Course={
  name:'Sun line',area:2,kind:'sprint',seed:11024,wet:.26,cutoff:155,silver:126,gold:111,target:0,spacing:252,
  required:5,signals:[[320,-4.16],[811,4.18],[1432,-4.23],[1890,-4.24],[2552,4.1],[3030,-4.1],[3676,4.13],[4210,-4.2],[4766,4.12],[5310,-4.16],[5830,4.14]],
  narrative:'The road drops away towards the city. Save a boost for the final straight.',
  turns:[
    [173,0,2],[221,-38,12],[238,14,18],[205,48,29],[211,-14,38],[225,-48,47],
    [228,17,58],[196,43,66],[215,-13,71],[242,-33,77],[182,21,76],[229,51,66],
    [262,-14,53],[228,-45,42],[194,9,34],[256,32,22],[205,-33,13],[253,19,2],
    [180,49,-3],[216,-8,-13],[168,-44,-16],[261,38,-26],[177,-9,-32],[233,20,-41],
    [263,-28,-49],[180,-12,-52],[226,0,-61],[206,0,-62]
  ],tunnels:[[1208,1528],[2624,3040],[4720,5144]],bridges:[[512,904],[3496,4152]]
}
/** Continuous finale with two transitions hidden by the tunnel crests. */
const encore:Course={
  name:'Last transmission',area:0,kind:'finale',seed:80386,wet:.74,cutoff:332,silver:270,gold:229,target:0,spacing:251,
  required:12,transfers:[3968,8096],
  signals:[[374,-4.4],[957,4.42],[1593,-4.32],[2150,4.22],[2731,-4.15],[3225,4.22],[3820,-4.13],
    [4440,4.28],[5021,-4.28],[5504,4.13],[6210,-4.15],[6789,4.35],[7372,-4.15],[7928,4.2],
    [8584,-4.1],[9128,4.1],[9832,-4.2],[10394,4.13],[10913,-4.12],[11516,4.12],[12022,-4.17]],
  narrative:'One uninterrupted broadcast from the ferry pier to the first light on the ridge.',
  turns:[
    [171,0,1],[299,-43,5],[241,-26,7],[272,31,10],[263,6,4],[236,-41,2],[221,8,6],[267,43,8],
    [276,-25,2],[251,-25,0],[292,14,6],[193,50,9],[221,-19,12],[301,28,6],[266,0,0],[258,0,2],
    [215,13,4],[272,-53,11],[174,-53,11],[253,8,9],[196,-41,5],[248,38,7],[229,-25,11],
    [170,14,8],[201,54,9],[282,-12,3],[229,-38,6],[178,11,9],[251,53,12],[243,-24,11],
    [193,-38,8],[273,18,5],[229,0,2],[289,0,3],
    [235,-48,12],[256,14,18],[234,48,27],[241,-21,36],[265,-51,49],[224,18,53],[186,43,62],
    [247,-37,69],[221,-17,77],[223,52,83],[257,-25,94],[257,14,105],[192,-37,110],
    [289,47,126],[170,12,132],[292,-33,143],[276,0,153],[218,0,156]
  ],tunnels:[[1408,1648],[3776,4208],[5328,5704],[6392,6688],[7872,8296],[9992,10328],[11168,11408]],
  bridges:[[320,1088],[2200,2896],[8912,9536],[11784,12208]]
}
export const courses:Course[]=[first,breakwater,crossing,market,staticRun,arterial,ridge,snakes,descent,encore]

export const distance=(course:Course)=>course.turns.reduce((n,k)=>n+k[0],0)
export const spans=(ranges:Span[],s:number)=>ranges.some(([a,b])=>a<=s&&s<b)
export function environment(course:Course,s:number){
  if(!course.transfers)return course.area
  return s<course.transfers[0]?0:s<course.transfers[1]?1:2
}
export const width=(area:number)=>[8.15,7.9,7.2][area]

/** Road-fixed coordinates. s measures distance along the centre, u to the right. */
export type Point={x:number;y:number;z:number;h:number;grade:number;k:number}
export class Track {
  readonly length:number
  private samples:Point[]=[]
  constructor(readonly course:Course){
    this.length=distance(course)
    let x=0,z=0,h=0,y=0
    const events:Turn[]=[...course.turns,[600,0,course.turns.at(-1)![2]]]
    for(const [d,target,altitude] of events){
      const from=h,base=y
      for(let i=0;i<d;i++){
        const v=(i+1)/d
        const next=mix(from,target*Math.PI/180,smooth(0,1,v))
        const height=mix(base,altitude,smooth(0,1,v))
        this.samples.push({x,y,z,h,grade:height-y,k:next-h})
        x+=Math.sin((h+next)*.5)
        z-=Math.cos((h+next)*.5)
        h=next
        y=height
      }
    }
  }
  at(s:number,u=0):Point{
    if(s<0)return {x:u,y:0,z:-s,k:0,grade:0,h:0}
    const i=Math.min(Math.floor(s),this.samples.length-2)
    const a=this.samples[i],b=this.samples[i+1],f=clamp(s-i)
    const h=mix(a.h,b.h,f)
    return {
      x:mix(a.x,b.x,f)+u*Math.cos(h),
      z:mix(a.z,b.z,f)+u*Math.sin(h),
      y:mix(a.y,b.y,f),h,
      grade:mix(a.grade,b.grade,f),
      k:mix(a.k,b.k,f)
    }
  }
  area(s:number){return environment(this.course,s)}
  half(s:number){return width(this.area(s))}
  tunnel(s:number){return spans(this.course.tunnels,s)}
  bridge(s:number){return spans(this.course.bridges,s)}
}
