import type {Launch} from '../../platform/types'
import {crownBook,recordKey} from './records'
import {cast,machines} from './fleet'

// Kept apart from the 3D frame and film classes. The grid can check an
// available recording without loading the renderer or reconstructing poses.
export const stride=4
export const maxSeconds=360
export const capacity=maxSeconds*60/stride+1
export const channels=['s','x','y','z','ground','spin','speed','tilt','bank','heading','yaw','steer','lean','bounce','flight','thrust','slide','brake','wobble','route','plunge','offRoad'] as const
interface Roll{type:number;rider:number;time:number;frames:number[][]}

export function parseLine(raw:string):Roll|undefined{
 try{
  const {type,time,rider=0,frames}=JSON.parse(raw)
  if(!Number.isInteger(rider)||rider<0||rider>=cast.length)return
  if(!Number.isInteger(type)||type<0||type>=machines.length||!Number.isFinite(time)||time<=0||time>maxSeconds||
    !Array.isArray(frames)||frames.length<2||frames.length>capacity||Math.abs(frames.length-time*60/stride-1)>1.05)return
  for(const row of frames){
   if(!Array.isArray(row)||row.length!==channels.length||!row.every(v=>Number.isInteger(v)&&Math.abs(v)<1000000))return
  }
  return {type,time,rider,frames}
 }catch{/* Broken or incomplete data is never used on the track. */}
}

export function matchingLine(l:Launch,best=crownBook(l).results[0]?.trialTime){
 if(!l.trial||!best)return
 try{
  const raw=localStorage.getItem(recordKey(l,true))
  const line=raw?parseLine(raw):undefined
  // A small personal best can fit the remaining quota even when the
  // companion recording cannot. Never offer a line from a slower finish.
  if(line&&line.time===best)return line
 }catch{/* A solo trial is always available. */}
}
