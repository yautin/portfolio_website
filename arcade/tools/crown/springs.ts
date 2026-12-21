import {Clay,rise,tint,pi,turn,type V} from './clay'
import {rng} from '../../packages/platform/math'

// Each spring reuses this local frame. Its rippled bed, upper pool and curved
// front share the same lip. UV.y measures time spent falling rather than
// altitude, so a patch of foam accelerates as it travels down the rock.
export function cascade(b:Clay,seed:number){
 const r=rng(seed)
 const moss=0x97d539,fern=0x228457
 function shelf(x:number,y:number,z:number,radius:number,leafy=true){
  const stone=r()<.5?0x75536b:0x946873
  b.drum(x,y*.5-1.8,z,radius,3.6+y,rise(stone,.41),8,.86,0,16,2,4)
  b.drum(x,y-.73,z,radius*.881,1.38,rise(0xcc8c79,.35),8,.95,0,16,1,1)
  if(!leafy)return
  b.bulb(x,y-.08,z,radius*.966,.41+radius*.288,radius*.92,rise(tint(fern,moss,r()*.4+.6),.49),11,7,0,14)
  for(let j=0;j<6;j++){
   const a=pi*(.5-j/5),k=.67+r()*.44
   b.bulb(x+Math.sin(a)*radius*.768,y-.164,z+Math.cos(a)*radius*.76,radius*.235,k*radius*.314,
    radius*.268,rise(tint(fern,moss,r()*.58+.26),.396),7,5,[0,0,-.33*Math.sin(a)],14)
  }
 }
 b.box(0,14.73,-6.37,21.4,34.42,12.69,0x655370,0,16,3)
 b.box(0,31.448,-5.74,20.989,1.26,13.22,0x397787)
 // Stagger the height of the two rims and recess the face behind the curtain.
 for(let j=-2;j<=2;j++)shelf(j*5.23,33.64+4*r(),-11.93,4.24+1.144*r())
 for(const side of [-1,1]){
  shelf(side*10.64,35.19+2.4*r(),-5.56,3.69)
  shelf(side*10.11,33.03+.876*side,.68,2.67)
  shelf(side*11.27,21.68-5.362*side,2.67,2.193)
  shelf(side*10.13,11.38+1.05*side,side<0?5.154:3.838,1.791)
  for(let j=0;j<9;j++){
   const a=turn*r(),dx=Math.sin(a)*1.62,dz=Math.cos(a)*1.96
   const x=side*10.11+dx,z=.68+dz
   const cover=Math.sqrt(1-(dx/2.58)**2-(dz/2.46)**2)
   const y=32.95+.876*side+1.178*cover+r()*.139
   b.bulb(x,y,z,.286,.18,.244,j%3?0xffc317:0xff8263,6,4)
   if(j%2)b.bulb(x-.09,y+.12,z,.137,.12,.138,0xffede3,5,3)
  }
 }
 // Pinch the neck of the sheet as it clears the ledge and let it fan
 // into the spray. The shallow return at each edge gives the curtain
 // thickness when the player passes it side-on.
 function water(u:number,d:number,extra=0):V{
  const k=d>0?1-Math.exp(-d*7.63):0
  const edge=.249*Math.sin(23.8*u)+.122*Math.sin(61*u)+.063*Math.cos(102*u)
  const width=17.489+2.424*d*d-1.026*k
  const x=(u-.5)*width+.278*k*Math.sin(24*u+1.33*d)
  const y=32.876-33.76*Math.max(0,d)**2+edge*(1-k)-Math.min(0,d)*.81
  const curl=.785*(2*u-1)**26
  const z=1.212+.393*Math.cos(12*u)+2.572*k+2.026*d+Math.min(0,d)*56+
   edge*(.66+.943*k)-curl+.665*d**8+extra
  return [x,y,z]
 }
 b.wind=214
 b.grid(72,26,(u,v)=>water(u,1-1.18*v),
  (u,v)=>tint(0x026ebe,0x57eede,.487+.26*Math.cos(22*u)+.14*Math.sin(36.72*u)+v*.21))
 // A few lifted streams catch the light. Vary the projection and the
 // length in pairs and pinch both ends to keep the highlights tapered.
 b.wind=215
 const streams=[.061,.098,.204,.276,.31,.426,.516,.563,.689,.771,.864,.919]
 for(const [j,a] of streams.entries()){
  const w=.008+.017*r(),reach=.176+.348*r()
  const end=.303+.559*r()
  b.grid(2,14,(u,v)=>{
   const d=.012+end*(1-v)
   const radius=.009+Math.sin(pi*v)**.79*(.308+1.31*v)
   const q=a+(u-.5)*w*radius+.009*Math.sin(d*7.51+33*a)
   return water(q,d,.169+.022*Math.sin(pi*u)*radius+d*reach)
  },j%4?0x8ffbff:0xe1feff,0,[1,end,0])
 }
 // Two connected rolls spread into the basin, folding over one another.
 // The front runs below the lowest tide, even when the crest lifts.
 b.wind=216
 for(let j=0;j<2;j++){
  b.grid(82,7,(u,v)=>{
   const angle=pi*v,arc=Math.sin(angle),rim=Math.cos(angle)
   const ridge=Math.sin(33*u+5*j)+.45*Math.cos(59*u-2*j)+.25*Math.sin(87*u+j)
   const taper=1-(2*u-1)**14
   const x=(u-.5)*(21.96-j*1.58)+.11*ridge*arc
   const y=(j?2.27:1.31)*(.95+.21*ridge)*arc*taper-.53
   const z=(j?6.38:8.14)+(2.81+.33*ridge)*rim+.39*ridge+(j?.34:-.81)*arc
   return [x,y,z]
  },j?0xfcffff:0x83eeff)
 }
 b.wind=0
}

