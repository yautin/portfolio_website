import {inscription} from './inscription'
import {Clay,Diorama,pi,turn,cream,white,red,blue,navy,gold,teal,rise,tint} from './clay'
import {crown,flag} from './royal'
import {rng} from '../../packages/platform/math'

const ruby=0xe81940,ultra=0x173891,honey=0xffb735,orange=0xf78429
const colors=[ruby,honey,0x1392e4,white,teal,orange]

export function corgi(b:Clay,coat:number,belly:number,detail=0,wink=false){
 const nose=0x361b27,n=detail?13:7,t=detail?9:4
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
  b.bulb(s*.239,-.243,.593,.559,.392,.226,belly,n,t)
  const prior=b.wind
  if(wink&&s>0)b.wind=235
  b.bulb(s*.368,.037,.792,.094,.132,.067,nose,7,5)
  if(detail)b.bulb(s*.368+.022,.079,.851,.031,.036,.026,white,7,4)
  b.wind=prior
  if(detail){
   b.bulb(s*.532,-.133,.788,.113,.063,.044,0xff875e,7,4)
   b.bulb(s*.348,.349,.742,.121,.052,.046,cream,7,4,[0,0,-.24*s])
  }
 }
 b.bulb(0,.096,.742,.169,.523,.144,belly,n-1,t)
 b.bulb(0,-.357,.784,.172,.139,.111,nose,n-1,t)
 b.bulb(0,-.47,.863,.083,.124,.041,0xff525b,n-1,t)
 b.bulb(0,-.226,.843,.331,.214,.153,belly,n,t)
 b.bulb(0,-.107,.981,.151,.108,.081,nose,n-1,t)
}
// A small family of vinyl supporters. The front of a cheek, muzzle or
// glassy eye is a shallow dome. Its open rim seats inside the face.
function supporter(b:Clay,i:number,coat:number,suit:number){
 const dog=i===0,bear=i===1,lop=i===2,mask=i===3,cat=i===4
 const milk=0xfff5d8,pink=0xff8590,ink=0x27162a
 const patch=(x:number,y:number,z:number,w:number,h:number,r:number,c:number,turnY=0,roll=0)=>{
  b.at(x,y,z,[0,turnY,roll],()=>{
   b.grid(8,2,(u,v)=>{
    const radius=v===0?1:v===.5?.717:.002
    return [w*Math.sin(turn*u)*radius,h*Math.cos(turn*u)*radius,r*(v===.5?.75:v)]
   },c,0,[1,1,0],true)
  })
 }
 b.bulb(0,0,0,.692,.586,.574,rise(coat,.27),12,6)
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
 b.bulb(0,.397,.018,.483,.437,.399,rise(jersey,.32),8,5)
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
 // Cant the pennant back towards the canopy, clear of the next face.
 if(i%2)b.at(.618,1.03,.49,.72,()=>flag(b,0,0,0,.387,suit))
 // Every vertex receives its spectator's origin at load.
 b.paint.fill(0)
 b.wind=0
}
export function swag(b:Clay,span:number,sag=1.58,mini=false){
 const count=mini?13:22
 for(let j=0;j<count;j++){
  const cord=(a:number)=>-sag*Math.sin(a*pi)
  const u=j/count,v=(j+1)/count
  b.strut([span*(u-.5),cord(u),0],[span*(v-.5),cord(v),0],mini?.021:.041,0x774444,5)
  b.wind=41
  b.grid(2,1,(f,k)=>{
   const a=(j+.085+f*.83)/count
   return [span*(a-.5),cord(a)-(1-k)*(f===.5?span/count*1.26:.036),.02+.33*(1-k)]
  },rise(colors[j%6],.11))
  b.wind=0
 }
}
// Anchor each bunch to the parade rail. Give the cord tip, knot, shell and
// painted highlight the same wind weight so they stay together in motion.
export function balloons(b:Clay,c:number,seed:number){
 b.wind=234
 for(let i=0;i<3;i++){
  const start=b.positions.length/3
  const x=(i-1)*.884,y=i===1?4.623:3.151+i*.177,z=Math.sin(seed+i)
  const neck=y-1.003,colour=i===1?c:colors[(seed+i)%6]
  b.strut([0,0,0],[x,neck,z],.022,cream,4)
  b.drum(x,neck,z,.116,.173,colour,6,.22)
  b.bulb(x,y,z,.796,1.012,.77,(_u,v)=>tint(0x911848,colour,.27+v),11,8,[0,0,x*-.107])
  b.bulb(x-.26,y+.457,z+.617,.079,.173,.052,0xfff4df,6,4,[0,0,-.43])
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
  b.drum(x,4.62,0,1.175,11.3,rise(cream),14,.855)
  for(let i=0;i<5;i++)b.drum(x,1.53+i*1.692,0,1.23-i*.023,.729,i===0?navy:ruby,14)
  for(const y of [1.2,6.92,9.84])b.drum(x,y,0,1.4,.396,gold,14)
  b.bulb(x,10.81,0,1.06,1.162,1.061,ruby,12,8)
  crown(b,x,11.5,0,1.09)
  flag(b,x,12.7,0,1.291,blue)
  b.box(s*9.31,8.26,0,3.29,3.33,1.19,navy)
  for(let j=0;j<4;j++)for(let k=0;k<4;k++)if((j+k)%2)
   for(const u of [-1,1])b.box(s*(8.183+k*.766),7.121+j*.786,u*.611,.778,.79,.061,white)
 }
 b.round(0,8.62,0,16.324,3.322,1.63,.515,gold)
 for(const s of [-1,1]){
  b.at(0,8.6,s*.81,s<0?pi:0,()=>{
   b.round(0,0,0,15.835,2.775,.528,.262,ultra)
   b.at(0,0,.297,0,()=>inscription(b))
  })
 }
 b.at(0,11.691,0,0,()=>corgi(b,0xff972e,cream,1),[2.147,2.08,2.06])
 crown(b,0,12.954,0,.896)
 for(let i=-1;i<=1;i++){
  b.box(i*1.67,6.762,0,1.641,1.441,1.11,navy)
  b.disc(i*1.67,6.762,.57,.521,0x391b38)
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
 for(let j=0;j<9;j++){
  const x=Math.cos(3.34*j)*.72,z=(j-4)*.391
  const y=.416+.325*Math.sin(j*.399)
  b.bulb(x,y-.329,z,.569,.459,.419,rise(0x5eba45,.61),6,4,0,14)
  b.bulb(x,y+.011,z,.277,.229,.247,j%3?colour:0xffdfa2,6,4)
  b.bulb(x*.86,y+.173,z,.134,.125,.128,gold,6,3)
 }
}
export function pageant(w:Diorama){
 const random=rng(5230)
 // Freestanding arch. Give the finish camera an unobstructed view along the stripe.
 w.at(w.part('finish',finish),0,0,0,0,1,8)
 const dogs=colors.slice(0,5).map((c,i)=>w.part('pup'+i,b=>bystander(b,c,i)))
 const pots=colors.slice(0,4).map((c,i)=>w.part('dahlia'+i,b=>flowers(b,c)))
 const up=colors.slice(0,3).map((c,i)=>w.part('balloon'+i,b=>balloons(b,c,i+1)))
 const post=w.part('pennon',b=>{
  b.drum(0,3.8,0,.119,8.574,gold,9)
  b.drum(0,1.24,0,.29,2.76,navy,9)
  b.bulb(0,8.32,0,.251,.34,.251,gold,9,5)
  b.round(0,5.15,0,1.518,4.647,.27,.111,ruby)
  b.crest(0,6.142,.166,.67)
  b.face(0,4.02,.162,1.4,1.61,white,11)
 })
 const bunting=w.part('festival',b=>swag(b,23.81))
 const yard=w.part('race stand',b=>{
  b.box(0,.49,0,9,1.641,2.85,navy)
  for(let s=-1;s<=1;s+=2){
   b.box(4.06*s,2.91,0,.228,6.51,.224,gold)
   b.box(4.075*s,2.778,1.631,.191,5.849,.217,navy)
   b.box(4.067*s,1.45,1.626,.344,.511,.328,cream)
   b.strut([4.07*s,4.047,1.667],[4.07*s,5.568,.259],.094,navy)
   b.strut([4.07*s,5.65,1.631],[4.07*s,6.172,-1.772],.134,cream)
   flag(b,s*4.06,6,0,1)
  }
  for(let i=0;i<10;i++){
   const col=i%2?red:cream
   b.box((i-4.5)*.963,5.941,0,.971,.271,4.63,col,[.154,0,0])
   b.box((i-4.5)*.963,5.371,2.214,.968,.551,.14,col)
   b.bulb((i-4.5)*.963,5.114,2.229,.483,.318,.12,col,8,4)
  }
 })
 for(const s of [-1,1]){
  for(const a of [-44,-21,21,50,85,-59]){
   if(w.course.grass(a,s)>0)continue
   const yaw=s<0?pi*.5:-pi*.5
   const other=w.course.at(a)
   const camera=s>0&&Math.abs(a)<=45
   w.at(yard,a,(other.width+3.61)*s,0,yaw,1,camera?8:1)
   for(let j=-2;j<=2;j++){
    const id=Math.floor(random()*dogs.length)
    w.at(dogs[id],a+j*1.645,s*(other.width+3.09),1.258,yaw+(random()-.5)*.49,.902+random()*.22,camera?8:3)
   }
   w.at(up[Math.floor(random()*3)],a+5.83,s*(other.width+2.88),1.386,yaw,1.21,camera?8:2)
  }
  for(let a=7;a<142;a+=5.9){
   const p=w.course.at(a)
   if(w.course.grass(a,s)>0||a>125)continue
   w.at(pots[Math.floor(random()*4)],a,s*(p.width+2.788),.731,0,1.172,s>0&&a<45?8:2)
  }
 }
 for(const a of [32,-41,-27]){
  const p=w.course.at(a),width=2*p.width+4.862
  w.at(bunting,a,0,7.96,0,[width/23.81,1,1],a===-27?8:1)
  for(const s of [-1,1])w.at(post,a,s*width*.5,-Math.tan(p.bank)*s*width*.5,-.76*s,1,a===-27&&s>0?8:1)
 }
 const float=colors.slice(0,3).map((c,i)=>w.part('sky ship'+i,b=>aerial(b,c)))
 w.place(float[2],36,32,-90,-.51,1.23,15)
 w.place(float[1],-44,34,-63,.54,1.407,15)
 w.place(float[1],228,48,-111,2.57,1.518,15)
 w.place(float[0],74,36.5,64,1.382,1.714,15)
 w.place(float[2],-208,48,217,2.574,1.882,15)
}
