import {hz,type Instrument,type Rack,type Timbre} from '../../audio/rack'
import {clamp} from '../../platform/math'
import {machines} from './fleet'

// Keep the onset of each noise effect under its attack envelope at both
// 44.1 and 48 kHz. The music path does not use this noise source.
function noise(r:Rack):Rack['hiss']{
 const rate=r.ctx.sampleRate
 return (frequency,t,...tail)=>r.hiss(frequency,Math.max(0,Math.round(t*rate)-.125)/rate,...tail)
}

// The rig opens in 0.29 seconds. Start the lift at contact and resolve
// on A as it locks. Each vehicle answers with a different instrument,
// rhythm and opening mechanism, even in an unfamiliar driver's hands.
function openWing(r:Rack,hiss:Rack['hiss'],id:number,t:number){
 const fx={bus:'fx' as const,send:.106}
 // Short note gestures stay beneath the first flight ring.
 const key=(dt:number,pitch:number,tone:Timbre,level:number,pan:number,d=.35)=>
  r.note(pitch,t+dt,d,level,{...fx,tone,pan,send:.29,attack:.007,decay:.44})
 hiss(421,t,.79,.169,.87,{...fx,end:3800,attack:.019})
 switch(machines[id]?.key??'colomba'){
  case 'colomba':
   for(const [i,p] of [62,69,74,78,81].entries())key(.054*i,p,i<2?'pluck':'glass',.081,(i-2)*.23)
   // Propellers catching one after another.
   for(const i of [0,1,2,3,4]){
    const at=t+[.035,.123,.189,.242,.286][i],pan=i%2?.42:-.42
    r.tone(86+19*i,at,.101,.112,{...fx,pan,tone:'bass',end:71+14*i,attack:.004})
   }
   break
  case 'firefly':
   // A turntable drag and quick cue forward.
   key(0,62,'bass',.167,-.14,.172)
   key(.202,78,'lead',.098,-.34,.17)
   key(.285,81,'pluck',.139,.34)
   for(const i of [0,1]){
    const at=t+.051+.108*i,pan=i?.46:-.46
    hiss(i?590:3100,at,.148,.277,3.42,{...fx,pan,end:i?3950:470})
    r.tone(i?211:617,at,.136,.127,{...fx,pan,end:i?839:121,tone:'wire',cut:1570})
   }
   break
  case 'bramble':
   // A wooden block and two notes of the harbour whistle.
   key(0,57,'bow',.142,-.36,.5)
   key(.097,62,'breath',.115,.28,.498)
   key(.226,81,'pluck',.075,.56,.33)
   for(const s of [-1,1]){
    const at=t+(s<0?.069:.189)
    hiss(313,at,.175,.316,1.06,{...fx,pan:s*.57,end:1493})
    r.tone(209,at+.014,.124,.089,{...fx,pan:s*.52,end:76,tone:'wire',cut:720})
   }
   r.tone(500,t+.252,.112,.095,{...fx,end:233,tone:'pluck'})
   break
  case 'orbit':
   // Engines slide up to an open fifth as the satellites separate.
   key(0,74,'glass',.082,-.05,.421)
   key(.208,90,'glass',.086,-.42,.32)
   key(.292,81,'sine',.071,.43,.43)
   for(const s of [-1,1]){
    const end=hz(s<0?74:81)
    r.tone(end*.31,t+.038,.442,.104,{...fx,attack:.069,pan:s*.61,end,tone:'sine'})
   }
   break
  case 'dingding':
   // Two soft strikes, each with a short inharmonic bronze edge.
   key(0,62,'pluck',.116,0,.23)
   key(.232,69,'sine',.068,0,.37)
   for(const s of [-1,1]){
    const at=t+(s<0?.029:.196),pan=s*.365
    r.note(81,at,.493,.114,{...fx,pan,tone:'glass',attack:.002,send:.33})
    r.tone(hz(81)*2.73,at+.002,.145,.057,{...fx,pan,attack:.002})
   }
   break
  case 'kage':
   // The two fans click outwards from the hub, rib by rib.
   key(0,62,'pluck',.137,.02,.238)
   key(.183,76,'breath',.093,-.43,.17)
   key(.256,81,'breath',.114,.39,.36)
   for(let i=0;i<7;i++){
    const at=t+.019+i*.038,pan=(i%2?1:-1)*(.16+.086*i)
    hiss(2660+304*i,at,.059,.293,1.92,{...fx,pan,end:1280,attack:.002})
    r.tone(710+94*i,at,.061,.139,{...fx,pan,end:280,tone:'pluck',attack:.002})
   }
   break
  case 'shortcake':
   // Alternating soft pops under the two mint wings.
   key(0,69,'triangle',.093,-.25,.24)
   key(.132,83,'glass',.081,.41,.29)
   key(.26,81,'glass',.089,-.25,.37)
   for(let i=0;i<3;i++){
    const at=t+.03+i*.097,pan=i%2?.46:-.46
    r.tone(224+63*i,at,.132,.138,{...fx,pan,end:hz([74,78,81][i]),tone:'breath'})
   }
   break
 }
}

export function signals(r:Rack):Instrument['play']{
 let lastPass=-1,lastRub=-1,lastRing=-2,lastDash=-1,lastBoost=-1
 let lastOrb=-1,lastLetter=-1,lastBank=-1
 let rings=0,links=0,lap=0,counts=0
 const hiss=noise(r)
 return (cue,t,pan,frame)=>{
  const fx={bus:'fx' as const,pan,send:frame.tunnel?.35:.105}
  const side=pan||clamp((frame.pan||0)*.4,-.4,.4)
  const chime=(n:number,at:number,level:number,where=side)=>{
   r.note(n,at,.49,level,{...fx,tone:'glass',pan:where,send:.31})
   r.tone(hz(n)*2.015,at+.004,.16,level*.38,{...fx,pan:where})
   r.tone(hz(n)*3.04,at+.008,.086,level*.16,{...fx,pan:where})
   r.note(n-12,at,.19,level*.46,{...fx,tone:'pluck',cut:2510,pan:where})
  }
  switch(cue){
   case 'count':{
    // Three short starting lights. Keep the whistle fixed for timing,
    // opening its octave a little more on each mechanical click.
    const light=counts++%3
    r.note(69,t,.249,.179,{...fx,tone:'breath',attack:.004,decay:.69})
    r.tone(882,t+.003,.173,.056+.017*light,{...fx,attack:.003,decay:.62})
    r.tone(174,t,.114,.15,{...fx,tone:'bass',end:90,attack:.003})
    r.tone(2370,t,.046,.056,{...fx,end:1590,attack:.002})
    hiss(3830,t,.065,.099,1.29,{...fx,attack:.002,end:1670})
    break
   }
   case 'go':
    // The green light answers one octave up over a wide air valve.
    r.note(81,t,.59,.184,{...fx,tone:'breath',attack:.004,decay:.54,send:.25})
    r.note(74,t+.01,.5,.118,{...fx,tone:'lead',pan:-.19,cut:2650,decay:.61})
    r.tone(1764,t+.006,.364,.061,{...fx,pan:.24,decay:.51})
    r.tone(185,t,.261,.187,{...fx,tone:'bass',end:54,attack:.003})
    hiss(480,t,.484,.175,.82,{...fx,pan:-.43,end:3490})
    hiss(3750,t+.037,.465,.119,1.08,{...fx,pan:.43,end:980})
    break
   case 'win':case 'lose':
    // Effects-only finish marker when the recording is unavailable or off.
    r.tone(143,t,.24,.16,{...fx,end:48,attack:.004})
    r.tone(267,t+.075,.086,.077,{...fx,end:129,attack:.003,tone:'triangle'})
    break
   case 'gate':{
    links=0
    // The first bank of orbs is just before turn-in. Keep the tyre
    // impact but leave the high register to the glass when both fire.
    const bite=t-lastOrb<.15?.45:1
    r.tone(188,t,.16,.143,{...fx,end:79,tone:'bass',attack:.003})
    hiss(825,t,.21,.19,1.11,{...fx,end:2890,decay:.52})
    r.tone(488,t+.031,.146,.074*bite,{...fx,tone:'breath',end:934,decay:.58,cut:1870})
    hiss(1240,t+.063,.19,.216*bite,6.2,{...fx,end:710})
    break
   }
   case 'link':
    // Charge thresholds come directly from the driver. A boost can keep
    // frame.energy pinned at one through an entire second drift.
    links=Math.min(3,links+1)
    chime([0,74,78,81][links],t,.17)
    hiss(2870,t,.096,.113,1.29,{...fx,end:6190,attack:.002})
    if(links>=2)chime(links===2?81:86,t+.068,.083,-side*.7)
    if(links===3)hiss(4960,t+.061,.327,.063,1.29,{...fx,end:8400})
    break
   case 'boost':{
    // Launch pads can send dash and boost on the same simulation tick.
    if(t-lastDash<.079||t-lastBoost<.096)break
    lastBoost=t
    const stage=frame.skid?links:0
    const strength=stage/3
    r.tone(75,t,.294,.166,{...fx,tone:'bass',end:183+98*strength})
    hiss(531,t,.452+.195*strength,.219,1.21,{...fx,end:2630+strength*1300,pan:side})
    hiss(2980,t+.054,.35,.104,1.6,{...fx,end:910,pan:-side})
    if(stage){
     const key=[0,62,66,69][stage]
     r.note(key,t+.035,.341,.095,{...fx,tone:'lead',cut:1610})
     r.tone(hz(key)*1.51,t+.012,.181,.061,{...fx,pan:side,end:hz(key)*3,decay:.48})
     hiss(920,t+.094,.286,.16,1.38,{...fx,pan:-side,end:5360,attack:.065,decay:.54})
    }
    break
   }
   case 'jump':
    r.tone(165,t,.191,.123,{...fx,end:398,tone:'triangle'})
    hiss(736,t,.281,.114,1.3,{...fx,end:2350})
    break
   case 'dash':
    lastDash=t;rings=0;lastRing=-2
    openWing(r,hiss,frame.model??0,t)
    break
   case 'light':
    rings=t-lastRing<1.32?Math.min(2,rings+1):0
    lastRing=t
    chime([74,78,81][rings],t,.169)
    chime([81,83,86][rings],t+.086,.092,-side)
    break
   case 'chime':
    // A carved brass bell at the crest. Let the two brighter
    // partials die first, leaving a soft ringing octave.
    for(const [note,duration,gain] of [[69,1.06,.121],[81,.829,.112],[88,.478,.057]]){
     r.note(note,t,duration,gain,{...fx,tone:'glass',send:.44,pan:side})
    }
    chime(86,t+.171,.147)
    break
   case 'bell':{
    const final=++lap>=2
    for(const [i,note] of (final?[74,78,81,88]:[74,81]).entries()){
     const at=t+i*.102
     r.note(note,at,.7,.107,{...fx,tone:'glass',pan:i%2?.26:-.26,send:.48})
     r.note(note-12,at,.412,.081,{...fx,tone:'lead',cut:2400})
    }
    break
   }
   case 'menu':
    // A brittle split followed by four pitched flecks of glass. Give
    // the first cut a low impact so it also reads on small speakers.
    lastOrb=t
    r.tone(443,t,.083,.163,{...fx,tone:'triangle',end:99,attack:.001})
    r.tone(1206,t,.091,.097,{...fx,tone:'glass',end:1080,attack:.001})
    hiss(4170,t,.086,.194,.83,{...fx,attack:.001,end:1760})
    for(const [delay,pitch,pan] of [[.004,2635,-.2],[.013,3378,.42],[.029,2152,-.47]]){
     r.tone(pitch,t+delay,.062,.052,{...fx,tone:'glass',pan,attack:.001,send:.22})
     hiss(pitch*1.5,t+delay,.043,.063,1.72,{...fx,pan,attack:.001})
    }
    for(const [delay,key,gain,across] of [[.047,81,.121,-.29],[.084,90,.107,.44],[.128,86,.127,-.47],[.185,93,.092,.24]]){
     const note=hz(key),at=t+delay,where=side*.45+across
     r.tone(note,at,.297,gain,{...fx,tone:'glass',pan:where,send:.34,attack:.002})
     r.tone(note*2.39,at+.002,.083,gain*.33,{...fx,pan:where,attack:.002})
    }
    // Two ratchet teeth as the reel slows, before the latch below.
    for(const dt of [.274,.399])r.tone(894,t+dt,.048,.062,{...fx,tone:'triangle',end:390,attack:.001})
    break
   case 'settle':
    r.tone(640,t,.063,.094,{...fx,tone:'triangle',end:181,attack:.002})
    chime(90,t+.008,.094)
    break
   case 'block':
    // Bubbles inflate from opposite sides, then lock with one glass ping.
    for(let i=0;i<2;i++)r.tone(i?367:241,t+i*.079,.232,.127,
     {...fx,tone:'glass',end:i?853:566,pan:i?.26:-.26})
    chime(81,t+.167,.099)
    break
   case 'cast':
    r.tone(420,t,.235,.151,{...fx,tone:'breath',end:107})
    r.tone(254,t+.117,.18,.088,{...fx,tone:'triangle',end:71})
    hiss(1700,t+.12,.154,.094,1.3,{...fx,end:612})
    break
   case 'skip':
    // Hollow pop at the kart. Only an actual rebound gets a second sound.
    r.tone(486,t,.14,.17,{...fx,tone:'pluck',end:286,attack:.002})
    r.tone(1278,t+.002,.059,.052,{...fx,tone:'triangle',end:918,attack:.002})
    hiss(620,t+.012,.122,.092,1.45,{...fx,end:1470,attack:.01})
    break
   case 'ricochet':{
    // A short woodblock with a brighter rim and a little debris. The
    // timing and stereo position come from the curb the acorn touched.
    if(t-lastBank<.055)break
    lastBank=t
    const pitch=pan<0?628:758
    r.tone(pitch,t,.112,.142,{...fx,tone:'pluck',end:pitch*.76,attack:.002})
    r.tone(pitch*2.28,t+.001,.043,.055,{...fx,tone:'triangle',end:pitch*1.75,attack:.001})
    hiss(1840,t,.059,.121,1.1,{...fx,end:841,attack:.001})
    break
   }
   case 'swift':
    // The paper wings give a little double flap as the post takes off.
    for(let j=0;j<2;j++){
     const at=t+j*.113,pan=j?.37:-.37
     hiss(3250,at,.171,.183,1.8,{...fx,pan,end:1231,attack:.017})
     r.tone(j?743:383,at,.218,.136,{...fx,tone:'breath',end:j?1552:1027,pan,attack:.021})
    }
    break
   case 'flutter':
    // A brief paper flutter from the side a letter is arriving on.
    if(t-lastLetter<.45)break
    lastLetter=t
    for(let i=0;i<2;i++){
     const at=t+i*.115
     hiss(1620,at,.146,.142,1.21,{...fx,end:3440,attack:.018})
     r.tone(i?494:587,at,.151,.092,{...fx,tone:'breath',end:i?560:660,attack:.012,cut:1920})
    }
    break
   case 'gale':
    // A rising gust followed by distant thunder as the cloud leaves.
    hiss(430,t,.46,.166,1.15,{...fx,end:2530,attack:.029})
    r.tone(118,t,.31,.145,{...fx,tone:'wire',end:376,cut:1490,attack:.009})
    r.tone(116,t+.191,.39,.23,{...fx,tone:'pluck',end:48,pan:-.17})
    break
   case 'incoming':
    // Three descending pairs, with time to move before the lock expires.
    for(const dt of [0,.28,.52]){
     r.tone(826,t+dt,.101,.124,{...fx,tone:'breath',end:571,attack:.007,cut:2330})
     r.tone(380,t+dt+.054,.124,.106,{...fx,tone:'wire',end:241,cut:1350})
    }
    break
   case 'delivered':
    r.tone(276,t,.114,.137,{...fx,tone:'pluck',end:149,attack:.002})
    chime(86,t+.023,.105)
    chime(90,t+.119,.088)
    break
   case 'royal':
    // Crown’s small brass flourish resolves to the chime on the last beat.
    for(const [i,key] of [62,66,69,74].entries()){
     const at=t+.095*i
     r.note(key,at,i===3?.53:.19,.143,{...fx,tone:'lead',cut:2803,attack:.012,send:.21})
     r.note(key+12,at+.016,.29,.078,{...fx,tone:'glass',pan:i%2?.31:-.31})
    }
    chime(90,t+.382,.09)
    break
   case 'strike':
    // Two short yaps. The higher formant opens on the second syllable.
    for(let i=0;i<2;i++){
     const at=t+i*.159
     r.tone(i?394:327,at,.199,.145,{...fx,tone:'wire',end:i?221:166,cut:1680})
     r.tone(i?801:652,at+.009,.149,.071,{...fx,tone:'triangle',end:i?522:348})
     hiss(1270,at,.126,.121,1.38,{...fx,end:603})
    }
    break
   case 'near':
    hiss(590,t,.407,.122,1.15,{...fx,end:2360,attack:.064,pan:-.28})
    r.tone(143,t+.035,.31,.079,{...fx,tone:'triangle',end:362,pan:.29})
    break
   case 'pass':{
    if(t-lastPass<.435)break
    lastPass=t
    const where=side||-.46
    hiss(2090,t,.272,.087,1.2,{...fx,pan:-where,end:359})
    r.tone(181,t+.024,.276,.062,{...fx,tone:'bass',pan:where,end:85})
    break
   }
   case 'scrape':
    if(t-lastRub<.231)break
    lastRub=t
    hiss(1450,t,.166,.11,1.43,{...fx,end:536})
    r.tone(171,t,.126,.089,{...fx,tone:'wire',end:81,cut:1410})
    break
   case 'hit':
    r.tone(211,t,.248,.178,{...fx,tone:'bass',end:49})
    hiss(2822,t,.194,.154,.98,{...fx,end:580})
    r.tone(402,t+.074,.261,.093,{...fx,tone:'wire',end:144,cut:1890})
    break
   case 'land':
    r.tone(117,t,.228,.145,{...fx,tone:'bass',end:49})
    hiss(711,t,.16,.096,1.18,{...fx,end:1910})
    r.tone(253,t+.055,.089,.082,{...fx,tone:'triangle',end:139})
    break
   case 'stumble':{
    // The driver is rescued after 0.88 s. A falling whistle follows the
    // open edge, then a low impact spreads into spray and two bubbles.
    links=rings=0;lastRing=-2
    const water=t+.455
    r.tone(732,t,.406,.096,{...fx,tone:'breath',end:143,attack:.026,decay:.61})
    hiss(2910,t,.49,.176,1.4,{...fx,end:528,attack:.046,decay:.72})
    hiss(562,t+.164,.347,.125,.88,{...fx,end:2140,attack:.154,decay:.75})
    r.tone(121,water,.258,.172,{...fx,end:43,tone:'bass',attack:.004})
    hiss(647,water,.341,.245,.85,{...fx,end:1965,pan:side-.28,decay:.57})
    hiss(3290,water+.027,.35,.174,.83,{...fx,end:872,pan:side+.28,decay:.61})
    r.tone(337,water+.115,.134,.096,{...fx,end:841,pan:side+.17})
    r.tone(221,water+.194,.157,.082,{...fx,end:573,pan:side-.17})
    break
   }
   case 'warn':
    // A short reverse run resolves up an octave on recovery.
    links=0
    hiss(2230,t,.31,.115,1.1,{...fx,end:532})
    for(const [i,pitch] of [69,66,62,74].entries())
     r.note(pitch,t+i*.094,i===3?.58:.206,.144,
      {...fx,tone:i===3?'glass':'breath',pan:(i-1.5)*.18,send:.26})
    break
  }
 }
}
