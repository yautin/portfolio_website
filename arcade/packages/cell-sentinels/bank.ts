import {linkable} from './coverage'
import {fx,notify,type Unit,type World} from './world'

export const bankUnit=(w:World)=>w.units.find(u=>u.hero==='Mito')
export type Draw='withdraw'|'side'|'advance'
export function schedule(w:World,mito=bankUnit(w)){
  const [courier,vault,pulse]=mito?.build??[0,0,0]
  const bank=w.bank
  const principal=25*(bank.pearls-Number(bank.spent))
  const perWave=[0,32,34,34,36,38][courier]
  const full=100+[20,30,40,40,55,70][vault]
  const left=4-bank.pearls
  const cyclesLeft=Math.max(0,15-w.wave-Number(w.state==='running'&&!bank.eligible))
  const next=courier?(bank.advanced?0:perWave):full-Number(bank.spent)*25
  const gross=courier?perWave*(cyclesLeft-Number(bank.advanced)):
    Math.floor((cyclesLeft+bank.pearls)/4)*full+((cyclesLeft+bank.pearls)%4)*25-Number(bank.spent)*25
  return {courier,vault,pulse,principal,perWave,full,left,cyclesLeft,next,gross:Math.max(0,gross)}
}
function payout(w:World,u:Unit,amount:number){
  w.wallet+=amount
  w.bank.paid+=amount
  if(amount>0)fx(w,'payout',u,u,.82,amount,'Mito')
}
function empty(w:World){
  w.bank.pearls=0
  w.bank.spent=false
}
export function convert(w:World,u:Unit){
  payout(w,u,schedule(w,u).principal)
  empty(w)
}
export function drawAmount(w:World,method:Draw){
  if(w.state!=='planning'||!bankUnit(w))return 0
  const s=schedule(w)
  if(method==='advance')return s.courier>=3&&s.cyclesLeft&&!w.bank.advanceUsed?s.perWave:0
  if(method==='side')return s.vault>=3&&s.principal>0&&!w.bank.spent?25:0
  return s.principal
}
export function draw(w:World,method:Draw){
  const amount=drawAmount(w,method),u=bankUnit(w)
  if(!u||!amount)return
  if(method==='advance')w.bank.advanced=w.bank.advanceUsed=true
  else if(method==='side')w.bank.spent=true
  else empty(w)
  payout(w,u,amount)
  notify(w,'Mito deposited '+amount+' ATP')
}
export function settle(w:World){
  const u=bankUnit(w),b=w.bank
  b.glow=0
  b.glowUntil=0
  if(!u||!b.eligible||w.wave>=15)return 0
  b.eligible=false
  b.clears++
  const {courier,pulse,next}=schedule(w,u)
  if(courier){
    b.advanced=false
    payout(w,u,next)
    return next
  }
  if(++b.pearls<4){
    fx(w,'pearl',u,u,.65,0,'Mito')
    return 0
  }
  payout(w,u,next)
  empty(w)
  if(pulse>=3){
    b.glow=pulse===5?.35:.15
    b.glowUntil=pulse===5?6:4
  }
  return next
}
export function pulseBonus(w:World,u:Unit){
  const mito=bankUnit(w)
  if(!mito?.stats.links||u.hero==='Mito')return 0
  const b=w.bank
  const rate=b.glowUntil>w.time?b.glow:Math.min(3,b.pearls)*.05
  if(!rate)return 0
  return linkable(w,mito).slice(0,mito.stats.links).includes(u)?rate:0
}
