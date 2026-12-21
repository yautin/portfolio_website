import {clamp} from '../../platform/math'

export type Pen=CanvasRenderingContext2D
export type Ink=string|CanvasGradient|CanvasPattern
export const black='#091922'
export const gold='#f4bd62'
export const cream='#ffeba9'
export const red='#dc3925'
export const silk='#ffa045'
export const plum='#ad3867'
export const tau=2*Math.PI
export const mod=(a:number,b:number)=>((a%b)+b)%b
export function paint(c:Pen,fill?:Ink,stroke?:Ink,width=1){
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
const cuts=new Map<string,Path2D>()
/** Cache only static woodcuts, never a point interpolated each frame. */
export function path(c:Pen,shape:string,fill?:Ink,edge?:Ink,width=1){
  let d=cuts.get(shape)
  if(!d){d=new Path2D(shape);cuts.set(shape,d)}
  if(fill){c.fillStyle=fill;c.fill(d)}
  if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke(d)}
}
export function line(c:Pen,ink:Ink,width:number,...coords:number[]){
  c.beginPath()
  c.moveTo(coords[0],coords[1])
  for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
  paint(c,undefined,ink,width)
}
export function poly(c:Pen,ink:Ink,...coords:number[]){
  c.beginPath()
  c.moveTo(coords[0],coords[1])
  for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
  c.closePath()
  paint(c,ink)
}
export function box(c:Pen,ink:Ink,x:number,y:number,w:number,h:number){
  c.fillStyle=ink
  c.fillRect(x,y,w,h)
}
export function orb(c:Pen,x:number,y:number,rx:number,ry:number,colour:Ink,edge?:Ink,width=1){
  c.beginPath()
  c.ellipse(x,y,rx,ry,0,0,tau)
  paint(c,colour,edge,width)
}
export function gradient(c:Pen,x:number,y:number,x2:number,y2:number,...inks:string[]){
  const grad=c.createLinearGradient(x,y,x2,y2)
  inks.forEach((ink,i)=>grad.addColorStop(i/(inks.length-1),ink))
  return grad
}
export function turn(c:Pen,x:number,y:number,scale=1,angle=0){
  c.save()
  c.translate(x,y)
  if(angle)c.rotate(angle)
  if(scale!==1)c.scale(scale,scale)
}
export function layer(w:number,h:number){
  const canvas=document.createElement('canvas')
  canvas.width=Math.round(w);canvas.height=Math.round(h)
  const c=canvas.getContext('2d')!
  c.lineJoin=c.lineCap='round'
  return c
}

const stamps=new Map<string,HTMLCanvasElement>()
function glow(colour:string){
  let s=stamps.get(colour)
  if(!s){
    const c=layer(256,256)
    const g=c.createRadialGradient(128,128,0,128,128,128)
    g.addColorStop(0,colour+'ff')
    g.addColorStop(.17,colour+'a5')
    g.addColorStop(.43,colour+'4b')
    g.addColorStop(.74,colour+'10')
    g.addColorStop(1,colour+'00')
    box(c,g,0,0,256,256)
    s=c.canvas
    stamps.set(colour,s)
  }
  return s
}
export function halo(c:Pen,x:number,y:number,rx:number,ry:number,ink='#ffab3c',weight=1){
  c.save()
  c.globalAlpha*=clamp(weight)
  c.globalCompositeOperation='lighter'
  c.drawImage(glow(ink),x-rx,y-ry,rx*2,ry*2)
  c.restore()
}
