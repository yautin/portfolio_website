import {inscription} from './inscription'
import {Clay,Diorama,pi,turn,cream,white,red,blue,navy,gold,teal,rise,tint,type V} from './clay'
import {crown,flag,seal} from './royal'
import {offset} from '../../packages/long-dog-grand-prix/crown/course'
import {rng} from '../../packages/platform/math'

const ruby=0xe81940,ultra=0x173891,honey=0xffb735,orange=0xf78429
const colors=[ruby,honey,0x1392e4,white,teal,orange]
const brass=0xd57322,lemon=0xffdf67,plum=0x401f44

// Turn a continuous moulding from the bottom up. Carry the paint through
// each bevel in the same surface so the bands meet without buried caps.
export function lathe(b:Clay,n:number,rows:V[]){
 const last=rows.length-1,first=b.normals.length
 b.grid(n,last,(u,v)=>{
  const [y,r]=rows[Math.round(v*last)]
  return [Math.sin(u*turn)*r,y,Math.cos(u*turn)*r]
 },(_,v)=>rows[Math.round(v*last)][2])
 // Average the normals across the shared meridian of the turning.
 for(let i=first;i<b.normals.length;i+=(n+1)*3){
  for(let j=i;j<i+3;j++)b.normals[j]=b.normals[j+3*n]=(b.normals[j]+b.normals[j+3*n])*.5
 }
}

export function corgi(b:Clay,coat:number,belly:number,detail=0,wink=false){
 const nose=0x361b27,n=detail?14:8,t=detail?9:5
 b.bulb(0,0,0,1,.849,.85,rise(coat,.24),n+3,t+1)
 for(const s of [-1,1]){
  // softly triangular ears, a colour change at the tips
  const ear=(u:number,v:number)=>[s*(.57+v*.386)+.38*Math.sin(turn*u)*(1-v**1.95),.303+1.021*v,.21*Math.cos(turn*u)*(1-v*v)] as [number,number,number]
  b.grid(detail?10:7,detail?5:3,ear,(_u,v)=>tint(coat,0xae421e,v*v))
  b.grid(detail?4:3,detail?4:2,(u,v)=>{
   const p=ear((u-.5)*.245,.239+.638*v)
   p[2]+=.018
   return p
  },0xff9284)
  b.bulb(s*.236,-.243,.593,.559,.392,.226,rise(belly,.105),n,t,[0,.216*s,0])
  const prior=b.wind
  if(wink&&s>0)b.wind=235
  b.bulb(s*.368,.037,.792,.098,.136,.067,nose,detail?10:7,detail?7:5)
  if(detail)b.disc(s*.368+.022,.079,.859,.033,white,0,9)
  b.wind=prior
  if(detail){
   b.bulb(s*.54,-.122,.738,.104,.061,.034,0xff8060,9,5,[0,.37*s,.103*s])
   b.bulb(s*.348,.349,.72,.113,.047,.046,cream,9,5,[0,.213*s,-.24*s])
  }
 }
 b.bulb(0,.096,.742,.169,.523,.144,belly,n-1,t)
 b.bulb(0,-.357,.784,.172,.139,.111,nose,n-1,t)
 b.bulb(0,-.47,.863,.083,.124,.041,0xff525b,n-1,t)
 b.bulb(0,-.226,.843,.331,.214,.153,belly,n,t)
 b.bulb(0,-.107,.981,.151,.108,.081,nose,n-1,t)
 if(detail)b.bulb(-.034,-.061,1.051,.051,.019,.009,0x995865,7,3,[0,0,.176])
}
// A small family of vinyl supporters. The front of a cheek, muzzle or
// glassy eye is a shallow dome. Its open rim seats inside the face.
function supporter(b:Clay,i:number,coat:number,suit:number){
 const dog=i===0,bear=i===1,lop=i===2,mask=i===3,cat=i===4
 const milk=0xfff5d8,pink=0xff8590,ink=0x27162a
 const patch=(x:number,y:number,z:number,w:number,h:number,r:number,c:number,turnY=0,roll=0)=>{
  b.at(x,y,z,[0,turnY,roll],()=>{
   b.grid(w>.17?10:8,2,(u,v)=>{
    const radius=v===0?1:v===.5?.717:.002
    return [w*Math.sin(turn*u)*radius,h*Math.cos(turn*u)*radius,r*(v===.5?.75:v)]
   },c,0,[1,1,0],true)
  })
 }
 b.bulb(0,0,0,.692,.586,.574,rise(coat,.235),12,7)
 for(const s of [-1,1]){
  if(bear){
   b.bulb(s*.476,.413,-.014,.222,.227,.148,coat,8,4)
   b.disc(s*.487,.447,.144,.116,0x7c322c,0,9)
  }else if(lop){
   // Soft, weighted ears turned forward with peach linings.
   const tilt=s*.124
   b.bulb(s*.632,.015,.13,.153,.557,.169,cream,7,5,[0,0,tilt])
   patch(s*.652,-.025,.271,.077,.408,.047,pink,.369*s,tilt)
  }else{
   // Ears curl out for the corgi and in for the cat. The raccoon has
   // smaller, round-tipped ears set further apart.
   const height=mask?.409:cat?.549:.62
   const point=(u:number,v:number,z=0):[number,number,number]=>{
    const k=1-v**(mask?3:1.38)
    return [s*(.417+(dog?.222:.125)*v)+.231*k*Math.sin(turn*u),.234+height*v,.029+.18*k*Math.cos(turn*u)+z]
   }
   b.grid(7,3,point,(_u,v)=>tint(coat,mask?0x2c2242:0x992938,v*v*.49))
   b.grid(2,2,(u,v)=>point((u-.5)*.223,.31+v*.513,.028),mask?ink:pink)
  }
 }
 if(mask){
  for(const side of [-1,1]){
   // A dark mask wraps beside the muzzle and tapers below the ears.
   patch(side*.285,.007,.491,.323,.197,.071,0x564867,.509*side,-.212*side)
   patch(side*.272,.244,.448,.119,.047,.019,milk,.469*side,-side*.289)
  }
 }
 if(cat||dog)patch(0,.024,.537,cat?.105:.123,cat?.298:.402,.073,milk)
 for(const s of [-1,1]){
  const x=.269*s
  if(bear){
   // Tightly scrunched, smiling eyes under round ears.
   b.at(x,.038,.549,[0,s*.439,0],()=>{
    b.grid(6,1,(u,v)=>[(u-.5)*.181,.065*Math.sin(pi*u)-.025+.043*v,.019*Math.sin(pi*u)],ink)
   })
  }else{
   const depth=mask?.585:.53
   if(mask||cat)b.disc(x,.048,depth-.009,.114,cat?0xffbf69:0xb7a3ad,0,10,[0,s*.439,0])
   patch(x,.048,depth,.096,.113,.047,ink,s*.439)
   b.disc(x+.004,.087,depth+.049,.03,white,0,6,[0,.34*s,0])
  }
  if(cat)for(const sign of [-1,1]){
   b.face(.455*s,-.119+sign*.045,.436,.176,.019,milk,0,[0,.665*s,s*sign*.21])
  }
  if(cat||dog)patch(s*.172,-.145,.509,cat?.219:.25,.171,.092,milk,s*.296)
  if(lop||bear)patch(s*.397,-.094,.437,.096,.054,.044,pink,s*.687)
 }
 // Smiling mouth tucked below a snout, with a small pink tongue.
 patch(0,-.236,.532,.15,.133,.068,ink)
 patch(.005,-.307,.577,.084,.062,.025,0xff617b)
 patch(0,-.112,.55,bear?.248:.188,bear?.15:.119,.148,milk)
 patch(0,-.065,.668,bear?.118:.082,bear?.085:.06,.073,cat||lop?0xdd4565:ink)
 if(dog||cat){
  b.bulb(0,.482,.021,.398,.214,.42,rise(suit),8,4)
  b.bulb(0,.458,.443,.417,.064,.284,suit,8,3)
  b.disc(0,.545,.432,.077,cream,0,7)
 }else if(lop){
  for(const s of [-1,1])b.bulb(-.345+s*.113,.433,.331,.141,.127,.098,ruby,6,3,[0,0,s*.302])
  b.bulb(-.345,.433,.412,.079,.074,.061,honey,6,3)
 }
}

function bystander(b:Clay,suit:number,i:number){
 const coat=[0xff9c24,0xd27b3a,0xffefdf,0x9796ac,0x27253b][i]
 const trim=i===3?ruby:cream,jersey=i===1?0x096d77:suit
 b.wind=211
 // Jersey with a rounded hem. Keep the boots clear of the flared edge.
 b.bulb(0,.397,.018,.483,.437,.399,rise(jersey,.32),8,4)
 b.drum(0,.684,.018,.422,.121,trim,9,.913,0,0,1,1,true)
 b.bulb(0,.571,.405,.105,.115,.058,gold,6,3)
 for(const s of [-1,1]){
  const glove=i===1||i===3?coat:0xfff3d8
  b.bulb(.214*s,.061,.265,.189,.159,.218,glove,6,4)
  const h=s>0&&i%2?.853:s<0&&i!==2?.94:.73
  const x=i===2?.351:.538
  b.bulb(.412*s,.612,.265,.178,.196,.19,jersey,6,3)
  b.bulb(x*s,h,.411,.163,.286,.154,glove,6,4,[0,0,s*(i===2?.708:-.37)])
 }
 b.at(0,1.259,.096,[0,0,i===2?-.089:0],()=>supporter(b,i,coat,suit))
 // The cloth sleeve bounces with the mitten. Only the free end gets
 // the extra waving motion, keeping the silk attached on every frame.
 if(i%2){
  const first=b.paint.length
  b.at(.618,1.078,.49,.479,()=>flag(b,0,0,0,.416,i===1?0xffa12c:ruby))
  for(let j=first;j<b.paint.length;j+=2)if(b.tiles[j+1]===75&&b.paint[j]===0)b.tiles[j+1]=211
 }
 // Every vertex receives its spectator's origin at load.
 b.paint.fill(0)
 b.wind=0
}
export function swag(b:Clay,span:number,sag=1.58,mini=false){
 const count=mini?13:22,r=mini?.021:.039
 const cord=(a:number)=>-sag*Math.sin(a*pi)
 b.grid(count,5,(u,v)=>[span*(u-.5),cord(u)+r*Math.sin(turn*v),r*Math.cos(turn*v)],0x774444)
 for(let j=0;j<count;j++){
  // Pin the sleeve to the cord and let the rest of the silk trail in the wind.
  const before=b.positions.length/3
  const col=colors[j%6]
  b.grid(3,2,(u,v)=>{
   const a=(j+.5+(u-.5)*(.814*v+.028))/count,t=1-v
   return [span*(a-.5),cord(a)-t*span/count*1.194,.028+.294*t*t+.095*Math.sin(pi*u)*t]
  },(u,v)=>tint(col,cream,.197*Math.sin(pi*u)*v))
  for(let i=before;i<b.positions.length/3;i++)b.tiles[i*2+1]=Math.round(64*b.paint[i*2+1])
 }
}
// Anchor each bunch to the parade rail. Give the cord tip, knot, shell and
// painted highlight the same wind weight so they stay together in motion.
export function balloons(b:Clay,c:number,seed:number){
 b.wind=234
 for(let i=0;i<3;i++){
  const start=b.positions.length/3
  const x=(i-1)*.982,y=i===1?4.852:3.151+i*.063,z=Math.sin(seed+i)
  const tilt=-.124*x,neck=y-1.016*Math.cos(tilt),colour=i===1?c:colors[(seed+i)%6]
  b.strut([0,0,0],[x+1.016*Math.sin(tilt),neck,z],.022,cream,4)
  b.at(x,y,z,[0,0,tilt],()=>{
   b.drum(0,-1.016,0,.116,.173,colour,6,.22)
   b.bulb(0,0,0,.796,1.012,.77,(_u,v)=>tint(0x801c50,colour,.299+v),12,8)
   b.bulb(-.264,.445,.639,.086,.163,.034,0xfff4df,7,4,[-.387,-.343,-.468])
   b.disc(-.391,.242,.65,.043,cream,0,7,[-.179,-.481,0])
  })
  for(let j=start;j<b.positions.length/3;j++){
   b.paint[2*j]=seed*1.761+i*.583
   b.paint[2*j+1]=b.positions[3*j+1]>neck*.5?neck:0
  }
 }
 b.wind=0
}
function finish(b:Clay){
 for(const s of [-1,1]){
  const x=s*11.63
  b.at(x,0,0,0,()=>{
   const bands:V[]=[[-1.061,1.212,navy],[.631,1.21,ultra],[.746,1.238,brass],
    [1.036,1.249,lemon],[1.113,1.231,cream],[1.179,1.246,navy],[1.912,1.224,ultra],
    [1.979,1.219,brass],[2.085,1.196,lemon],[2.114,1.119,cream]]
   for(let i=0;i<3;i++){
    const y=2.818+i*1.562,r=1.123-i*.031
    bands.push([y-.049,r-.036,cream],[y,r,0xa1264a],[y+.063,r+.025,ruby],
     [y+.584,r+.016,0xff3346],[y+.639,r-.008,0xff8e62],[y+.659,r-.039,cream])
   }
   bands.push([6.874,.998,cream],[6.925,1.072,navy],[7.019,1.187,ultra],
    [7.104,1.291,brass],[7.314,1.329,lemon],[7.371,1.211,cream],
    [7.428,1.079,0xf53b49],[9.514,1.077,0xc40e41],[9.579,1.18,navy],
    [9.765,1.262,ultra],[9.841,1.342,brass],[10.038,1.368,gold],
    [10.117,1.326,lemon],[10.174,1.013,cream],[10.192,.819,brass])
   lathe(b,16,bands)
   b.bulb(0,10.828,0,1.061,1.161,1.061,rise(ruby,.302),16,9)
   crown(b,0,11.5,0,1.09)
   flag(b,0,12.7,0,1.291,blue)
   for(const face of [0,pi])b.at(0,8.516,0,face,()=>seal(b,0,0,1.1,.696))
  })
  // The checks are inlaid on a level field between two brass rails.
  b.box(s*9.323,8.602,0,3.213,2.788,1.278,navy)
  for(const y of [7.13,10.074])b.box(s*9.323,y,0,3.23,.169,1.369,rise(gold))
  for(let j=0;j<4;j++)for(let k=0;k<4;k++)if((j+k)%2)
   for(const u of [-1,1])b.face(s*(8.19+k*.697),7.5565+j*.697,u*.651,.697,.697,white,0,u===1?0:pi)
 }
 b.round(0,8.939,0,16.324,3.069,1.63,.457,rise(gold,.31))
 for(const s of [-1,1]){
  b.at(0,8.938,s*.81,s<0?pi:0,()=>{
   b.round(0,0,0,15.835,2.662,.528,.262,(_u,v)=>tint(0x132159,ultra,v))
   b.at(0,0,.297,0,()=>inscription(b))
   for(const x of [-7.492,7.492])b.disc(x,0,.291,.126,lemon,0,4)
  })
 }
 b.at(0,11.814,0,0,()=>corgi(b,0xff972e,cream,1),[2.147,2.08,2.06])
 crown(b,0,13.23,0,.896)
 for(const s of [-1,1]){
  b.bulb(s*1.738,10.471,.766,.488,.337,.436,rise(cream),11,6,[.116,0,-.184*s])
 }
 // The live lenses in Tokens have a fixed radius and centre. Recess their
 // brass bezels clear of the lettering and keep the dark sockets underneath.
 b.round(0,6.762,-.031,5.44,1.606,1.063,.313,rise(0x122655,.262))
 for(let i=-1;i<=1;i++){
  b.at(i*1.67,6.762,0,[pi*.5,0,0],()=>{
   lathe(b,20,[[.479,.68,navy],[.536,.666,brass],[.604,.611,lemon],
    [.623,.566,gold],[.602,.526,plum],[.528,.485,0x120f2a]])
  })
  b.disc(i*1.67,6.762,.546,.506,0x240f2a,0,20)
 }
}
// The Sky Falls airship carries the royal post. The four smaller ships share
// the same pattern with lighter rigging and no ceremonial wings.
function aerial(b:Clay,shade:number){
 const royal=shade===ruby
 const panels=12,steps=royal?4:3
 const hem=0xffcc41,porcelain=0xfff7dc,enamel=0x143e80
 const base=royal?0xa90e42:shade===honey?0xe25617:0x104290
 // The burner lights the underside of the scalloped panels before each rise.
 // Build each gore from its own arc to preserve a soft ridge at the seam.
 b.wind=232
 const arc=[[2.19,1.171],[2.91,1.77],[3.58,2.513],[4.41,3.236],[5.23,3.761],
  [6.16,4.124],[7.15,4.312],[8.12,4.274],[9.11,3.96],[9.897,3.451],
  [10.588,2.673],[11.175,1.62],[11.401,.674]]
 for(let j=0;j<panels;j++){
  const paint=j%2?(royal?0xffe5ae:porcelain):shade
  const panel=(u:number,t:number):[number,number,number]=>{
   const a=(j+u-.5)*turn/panels
   const lo=Math.min(Math.floor(t),arc.length-2),f=t-lo
   const [y,r]=arc[lo],[nextY,nextR]=arc[lo+1]
   const rad=(r+f*(nextR-r))*(.972-.036*Math.cos(u*turn))
   return [Math.sin(a)*rad,y+f*(nextY-y),Math.cos(a)*rad]
  }
  // Adjacent bands share the same sampling grid so no two colours ever
  // compete for the same pixel at a seam, including the zigzag piping.
  const edge=(u:number)=>3.42+.53*Math.cos(u*turn)
  b.grid(steps,4,(u,v)=>panel(u,edge(u)*v),rise(shade,.364))
  b.grid(steps,2,(u,v)=>panel(u,edge(u)+.514*v),hem)
  b.grid(steps,2,(u,v)=>panel(u,edge(u)+.514+.766*v),royal?0xffefe0:enamel)
  b.grid(steps,8,(u,v)=>panel(u,(edge(u)+1.28)*(1-v)+12*v),(u,v)=>{
   const tone=.82+.18*Math.sin(u*pi)
   return tint(base,paint,tone*(.88+.12*v))
  })
 }
 b.drum(0,11.381,0,.851,.235,hem,16,.72)
 if(royal)crown(b,0,11.103,0,1.51)
 const faceY=7.51,faceHeight=2.239
 b.at(0,faceY,3.693,0,()=>corgi(b,0xffa026,porcelain,royal?1:0,royal),[2.287,faceHeight,1.547])
 if(royal){
  for(const sign of [-1,1]){
   b.bulb(sign*1.181,5.966,3.98,.478,.421,.445,porcelain,9,5)
   // Lift the tips and leave the roots sewn into the side panels.
   b.wind=233
   for(let j=0;j<3;j++){
    const x=sign*(4.81-j*.218),y=7.62-j*.931
    b.bulb(x,y,.24,1.84-.27*j,.544-j*.034,.526-j*.053,rise(porcelain),11,6,[0,0,(.696-j*.187)*sign])
   }
   b.wind=232
  }
 }
 // Brass suspension hoop, open wicker basket and illuminated burner.
 b.wind=230
 b.drum(0,2.243,0,1.34,.328,enamel,16,1.059)
 b.drum(0,2.087,0,1.393,.134,hem,16)
 for(let i=0;i<4;i++){
  const a=i*pi/2+pi/4,x=Math.sin(a),z=Math.cos(a)
  b.strut([x*1.453,-.341,z*1.453],[x*2.34,3.613,z*2.34],.091,enamel)
  b.bulb(x*1.495,-.296,z*1.495,.156,.192,.156,hem,7,4)
 }
 b.drum(0,-1.157,0,1.187,1.491,rise(0xd8752c),12,1.216,0,0,1,1,true)
 b.drum(0,-1.951,0,1.191,.253,enamel,12)
 b.drum(0,-.41,0,1.426,.291,enamel,12,1.023,0,0,1,1,true)
 b.ring(0,-.316,0,1.462,.163,hem,14,[pi*.5,0,0])
 for(let i=0;i<8;i++)b.at(0,0,0,i*pi/4,()=>{
  b.strut([0,-1.857,1.146],[0,-.481,1.406],.053,hem,5)
 })
 b.drum(0,-.646,0,.421,1.536,enamel,10)
 b.drum(0,.092,0,.418,.256,hem,12,1.329)
 if(royal){
  b.at(0,-1.086,1.343,[.116,0,0],()=>{
   b.round(0,0,0,1.713,1.02,.157,.062,enamel)
   b.face(0,0,.097,1.545,.862,porcelain)
   for(const sign of [-1,1])b.strut([0,-.079,.111],[sign*.74,.41,.111],.042,ruby,5)
   b.disc(0,-.063,.145,.167,ruby,0,8)
  })
 }
 b.wind=231
 b.grid(10,6,(u,v)=>{
  const a=u*turn,r=.312*(1-v)+.356*Math.sin(pi*v)
  return [r*Math.sin(a),.122+2.14*v,r*Math.cos(a)]
 },0xff8f0a)
 b.wind=0
 // Reuse the solid-colour UVs for the bind height and airborne animation.
 for(let i=0;i<b.positions.length/3;i++){
  const tag=b.tiles[2*i+1],y=b.positions[3*i+1]
  const wing=Math.max(0,(Math.abs(b.positions[3*i])-3.777)/2.59)
  const closure=tag===235 ? .872*(1-(faceY+.037*faceHeight)/y) : 0
  b.paint[2*i]=tag===233?wing:closure
  b.paint[2*i+1]=y
 }
}
export function flowers(b:Clay,colour:number){
 for(let j=0;j<6;j++){
  const x=(j-2.5)*.661,z=.147*Math.cos(2.53*j)
  const y=.441+.304*Math.sin(j*.627)
  b.bulb(x,y-.198,z,.597,.438,.554,rise(0x5eba45,.53),6,4,0,14)
  // A single cupped, five-lobed rim turns up to the sunlight. Set the
  // centre into the hedge and vary the angle of each head along the row.
  const petal=j%3?colour:0xffefc4
  b.at(x,y+.197,z+.359,[-.779+.153*Math.cos(4.31*j),.168*Math.sin(3.55*j),j],()=>{
   b.grid(30,1,(u,v)=>{
    const a=u*turn,k=Math.abs(Math.sin(2.5*a))
    const r=v===0?.184+.151*k:.091
    return [Math.sin(a)*r,Math.cos(a)*r,v===0?.041+.067*k:.014]
   },(_,v)=>v===0?tint(petal,white,.243):petal,0,[1,1,0],true)
   b.grid(8,2,(u,v)=>{
    const r=v===0?.118:v===.5?.091:.002
    return [Math.sin(turn*u)*r,Math.cos(turn*u)*r,v===0?.018:v===.5?.071:.089]
   },(_,v)=>v===0?0xff8524:lemon,0,[1,1,0],true)
  })
 }
}
const seatX=(j:number)=>j*1.608,seatZ=(j:number)=>j%2?.631:.432
function stand(b:Clay){
 // The deck stays level on the slope. The cast foot ends below the hedge.
 b.box(0,.328,0,8.83,1.803,3.289,rise(navy))
 b.box(0,1.139,0,8.908,.158,3.373,rise(gold))
 b.box(0,1.254,0,8.972,.146,3.451,0x294892)
 for(let j=-2;j<=2;j++){
  b.at(seatX(j),1.341,seatZ(j)+.24,[-pi*.5,0,0],()=>{
   b.disc(0,0,0,1,(u,v)=>tint(0x101847,0x294892,2*Math.hypot(u-.5,v-.5)),0,10)
  },[.664,.426,1])
 }
 const slope=(v:number)=>5.658+.823*(1-(1-v)**2)
 for(const s of [-1,1]){
  const x=4.137*s
  b.drum(x,3.084,-.816,.113,6.703,rise(gold),8)
  b.at(x,0,1.581,0,()=>lathe(b,7,[[.329,.161,navy],[1.224,.174,navy],[1.276,.211,brass],
   [1.386,.211,gold],[1.424,.173,cream],[1.684,.153,cream],[1.709,.124,brass],
   [1.749,.113,gold],[1.796,.107,navy],[5.473,.104,navy],[5.562,.148,gold],[5.783,.162,cream]]))
  b.strut([x,4.077,1.581],[x,6.163,.274],.093,navy)
  for(const beam of [x,4.878*s])b.grid(3,1,(u,v)=>[beam,slope(u)+.176*(v-1)+(beam===x?.064:0),2.214-4.407*u],
   (_,v)=>v?cream:gold,0,[1,1,0],s<0)
  flag(b,x,6.277,-.816,.918)
 }
 // Each panel's rounded leading edge rolls into a gold-bound scallop.
 // The canopy and hanging hem meet on the same row of vertices.
 for(let i=0;i<9;i++){
  const col=i%2?cream:red
  const x=(u:number)=>(i+u-4.5)*1.084
  const ridge=(u:number)=>.082*Math.sin(pi*u)
  const top=(u:number)=>slope(0)+ridge(u)
  b.grid(5,3,(u,v)=>[x(u),slope(v)+ridge(u),2.214-4.407*v],
   (u,v)=>tint(col,white,.176*Math.sin(pi*u)+.071*v))
  b.grid(5,3,(u,v)=>{
   const y=top(u)-.472-.497*Math.sin(pi*u)
   const hem=v===0?0:v===1?top(u)-y:v<.5?.067:.094
   return [x(u),y+hem,2.214+(v===1?0:.129)+ridge(u)*(1-v)]
  },(_u,v)=>v===0?brass:v<.5?lemon:col)
 }
}
export function pageant(w:Diorama){
 const random=rng(5230)
 // Freestanding arch. Give the finish camera an unobstructed view along the stripe.
 w.at(w.part('finish',finish),0,0,0,0,1,8)
 const dogs=colors.slice(0,5).map((c,i)=>w.part('pup'+i,b=>bystander(b,c,i)))
 const pots=colors.slice(0,4).map((c,i)=>w.part('dahlia'+i,b=>flowers(b,c)))
 const up=colors.slice(0,3).map((c,i)=>w.part('balloon'+i,b=>{
  lathe(b,6,[[-1.527,.087,navy],[-.139,.083,navy],[-.092,.137,brass],[.038,.139,gold],[.112,0,cream]])
  balloons(b,c,i+1)
 }))
 const post=w.part('pennon',b=>{
  lathe(b,8,[[-4.177,.236,navy],[2.673,.226,navy],[2.768,.274,brass],
   [2.887,.281,lemon],[2.947,.172,cream],[7.841,.114,brass],[8.126,.137,gold]])
  b.bulb(0,8.276,0,.229,.359,.229,rise(gold),8,5)
  b.drum(0,7.336,.082,.084,1.958,gold,8,1,[0,0,pi/2])
  for(const s of [-1,1])b.bulb(s*.968,7.336,.082,.116,.126,.126,gold,6,3)
  const tail=(u:number,v:number):V=>[(u-.5)*1.562,7.349-(1-v)*(4.139+.546*(1-Math.abs(2*u-1))),.162+.044*Math.cos(u*turn*2)]
  b.grid(8,2,tail,u=>tint(0xb20f44,ruby,.587+.398*Math.cos(u*turn*2)))
  b.grid(8,1,(u,v)=>{
   const [x,y,z]=tail(u,v*.029)
   return [x,y,z+.014]
  },(_,v)=>v?lemon:brass)
  for(const s of [-1,1])b.grid(1,2,(u,v)=>{
   const [x,y,z]=tail(.5+s*(.441+.049*u),v)
   return [x,y,z+.024]
  },u=>u?lemon:gold)
  seal(b,0,6.218,.236,.616)
  b.face(0,4.354,.219,1.337,1.681,white,11)
 })
 const bunting=w.part('festival',b=>swag(b,23.81))
 const yard=w.part('race stand',stand)
 // Leave the tight descending bend to the orange garden. The level
 // forecourt has room for five seats plus the balloon moorings.
 for(const s of [-1,1]){
  for(const a of [-44,-21,21,50]){
   if(w.course.grass(a,s)>0)continue
   const other=w.course.at(a)
   const camera=s>0&&Math.abs(a)<=45
   const yaw=-s*pi*.5-other.yaw
   const origin=offset(other,(other.width+3.61)*s)
   const place=(i:number,x:number,y:number,z:number,angle:number,scale:number,t:number)=>{
    w.place(i,origin.x+x*Math.cos(yaw)+z*Math.sin(yaw),origin.y+y,
     origin.z-x*Math.sin(yaw)+z*Math.cos(yaw),yaw+angle,scale,camera?8:t)
   }
   place(yard,0,0,0,0,1,1)
   // Seat each family in the stand's frame so the outside seats neither
   // sink into the platform nor hover on the banked, uphill sections.
   const seats=dogs.slice()
   for(let j=-2;j<=2;j++){
    const id=seats.splice(Math.floor(random()*seats.length),1)[0]
    const looking=s*.434+(random()-.5)*.483,k=.893+random()*.167
    place(id,seatX(j),1.324+.092*k,seatZ(j),looking,k,3)
   }
   place(up[Math.floor(random()*3)],-s*7.465,1.343,-1.544,0,1.223,2)
  }
  for(let a=7;a<=125;a+=5.9){
   const p=w.course.at(a)
   if(w.course.grass(a,s)>0)continue
   const under=Math.abs(a-21)<7||s<0&&Math.abs(a-50)<7
   w.at(pots[Math.floor(random()*4)],a,s*(p.width+(under?2.09:2.698)),under?.613:.713,-s*pi*.5,
    under?[.873,.893,.467]:1.172,s>0&&a<45?8:2)
  }
 }
 for(const a of [32,-37.886,-27]){
  const p=w.course.at(a),width=2*p.width+4.862
  const lift=a===32?1.774:2.508
  w.at(bunting,a,0,7.96+lift,0,[width/23.81,1,1],a===-27?8:1)
  for(const s of [-1,1])w.at(post,a,s*width*.5,lift-Math.tan(p.bank)*s*width*.5,-.76*s,1,a===-27&&s>0?8:1)
 }
 const float=colors.slice(0,3).map((c,i)=>w.part('sky ship'+i,b=>aerial(b,c)))
 w.place(float[2],36,32,-90,-.51,1.23,15)
 w.place(float[1],-44,34,-63,.54,1.407,15)
 w.place(float[1],228,48,-111,2.57,1.518,15)
 w.place(float[0],74,36.5,64,1.382,1.714,15)
 w.place(float[2],-208,48,217,2.574,1.882,15)
}
