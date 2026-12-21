import {
  crossesVessel,dist,epsilon,fork,inSector,lerp,nearest,routes,locationError,
  type Lane,type Vec,type Span,type Disc
} from './geometry'
import {home,type World,type Unit,type Enemy} from './world'
import {catalogue,type Hero} from './content'

export function bases(w:World,ignore?:number) {
  const result:Disc[]=[]
  for(const u of w.units){
    if(u.id===ignore)continue
    const radius=catalogue[u.hero].footprint
    result.push({x:u.x,y:u.y,radius})
    if(u.perch)result.push({...u.perch,radius})
  }
  return result
}
export function placeError(w:World,hero:Hero,p:Vec,moveId?:number) {
  const card=catalogue[hero]
  if(card.unique&&w.units.some(u=>u.hero===hero&&u.id!==moveId))return 'Already deployed'
  if(moveId===undefined&&card.price>w.wallet)return 'Insufficient ATP'
  return locationError(p,card.footprint,bases(w,moveId))
}

export const mouth=58
export function reaches(u:Unit,p:Vec,lane?:Lane,d?:number) {
  const origin=home(u),r=dist(origin,p),s=u.stats
  if(u.patrol&&u.hero==='Zip'){
    const {lane:side,start,end}=u.patrol
    let routeD=d??nearest(p,lane??side).d
    if(lane&&side!==lane&&routeD>fork+epsilon){
      // After the merge, one physical patrol sees enemies from either lane.
      if(routeD<routes[lane].merge-epsilon)return false
      routeD+=routes[side].merge-routes[lane].merge
    }
    if(routeD<start-epsilon||routeD>end+epsilon)return false
  }
  if(s.reach>0&&r<=s.reach+epsilon)return inSector(origin,p,u.aim,s.angle)
  if(s.pivot&&Math.abs((d??nearest(p,lane).d)-fork)<=mouth+epsilon)return true
  return !!s.highGround&&r<=s.highGround+epsilon&&crossesVessel(origin,p)
}
export const vulnerable=(w:World,e:Enemy)=>e.hp>0&&e.immuneUntil<=w.time+epsilon&&!e.protection
export function eligible(w:World,u:Unit,e:Enemy) {
  if(e.hp<=0||e.immuneUntil>w.time+epsilon||u.hero==='Helio'||u.hero==='Mito')return false
  if(!e.protection)return true
  return u.stats.counters.includes(e.protection)||e.protection==='Reveal'&&u.stats.privateSight
}
export function canTarget(w:World,u:Unit,e:Enemy){
  if(!eligible(w,u,e))return false
  if(u.stats.pull&&e.protection===null&&!e.large&&dist(home(u),e)<=u.stats.pull+epsilon)return true
  return reaches(u,e,e.lane,e.d)
}

function append(spans:Span[],start:number,end:number){
  const last=spans.at(-1)
  if(last&&last.end+epsilon>=start)last.end=Math.max(last.end,end)
  else spans.push({start,end})
}

/** Clip each centreline chord at the circle, sector rays and route limits.
 * Only the optional line-of-fire test needs subdivision, with the exact
 * combat predicate used again to refine its entry and exit points. */
export function intervals(u:Unit,lane:Lane):Span[] {
  const origin=home(u),{points}=routes[lane],s=u.stats,spans:Span[]=[]
  if(!s.reach)return spans
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],len=b.d-a.d
    const dx=(b.x-a.x)/len,dy=(b.y-a.y)/len,x=origin.x-a.x,y=origin.y-a.y
    const k=dx*x+dy*y,cross=x*dy-y*dx
    const cuts=[0,len]
    function cut(t:number){if(t>0&&t<len)cuts.push(t)}
    function circle(r:number){
      const disc=r*r-cross*cross
      if(disc<0)return
      const root=Math.sqrt(disc)
      cut(k-root);cut(k+root)
    }
    circle(s.reach)
    if(s.angle<360)for(const sign of [-1,1]){
      const angle=u.aim+sign*s.angle*Math.PI/360,nx=Math.cos(angle),ny=Math.sin(angle)
      cut((x*ny-y*nx)/(dx*ny-dy*nx))
    }
    if(u.patrol){
      const offset=a.d>=routes[lane].merge?routes[lane].merge-routes[u.patrol.lane].merge:0
      cut(u.patrol.start+offset-a.d);cut(u.patrol.end+offset-a.d)
    }
    if(s.pivot){cut(fork-mouth-a.d);cut(fork+mouth-a.d)}
    if(s.highGround)circle(s.highGround)
    cuts.sort((v,w)=>v-w)
    const inside=(t:number)=>reaches(u,lerp(a,b,t/len),lane,a.d+t)
    for(let j=1;j<cuts.length;j++){
      const from=cuts[j-1],to=cuts[j],mid=(from+to)*.5
      const r=Math.hypot(dx*mid-x,dy*mid-y)
      if(s.highGround&&r>s.reach&&r<=s.highGround+epsilon){
        let start=from,yes=inside(from)
        const n=Math.ceil((to-from)*2)
        for(let h=1;h<=n;h++){
          const pos=from+h*(to-from)/n
          if(inside(pos)===yes)continue
          let lo=from+(h-1)*(to-from)/n,hi=pos
          while(hi-lo>.005){
            const m=(hi+lo)*.5
            if(inside(m)===yes)lo=m
            else hi=m
          }
          if(yes)append(spans,a.d+start,a.d+hi)
          start=hi;yes=!yes
        }
        if(yes)append(spans,a.d+start,a.d+to)
      }else if(inside(mid))append(spans,a.d+from,a.d+to)
    }
  }
  return spans
}

export function linkable(w:World,u:Unit) {
  return w.units.filter(v=>u.id!==v.id&&v.stats.cycle>0&&
    (u.hero==='Atlas'||dist(home(v),home(u))<=u.stats.reach+epsilon))
    .sort((a,b)=>dist(home(u),home(a))-dist(home(u),home(b))||a.id-b.id)
}
