import type {CSSProperties} from 'react'
import {title} from '../../../packages/long-dog-grand-prix/crown/info'
export const modes=['Race','Expert','Time trial']
export const graphics='/arcade/long-dog-grand-prix/crown/'
export type SelectionStep='course'|'driver'|'kart'
export type Step='title'|SelectionStep
export const stages:Step[]=['title','course','driver','kart']

// Only the first card resolves to a level. The other seven are invitations
// to look at the driver's theme, never launch ids or progression slots.
export const cards=[
 {key:'kingdom',name:title.levels[0].name,owner:-1,sky:'#60cdff',ink:'#2378de'},
 {key:'post',name:'Postmark Peaks',owner:0,sky:'#ffb862',ink:'#f14141'},
 {key:'vinyl',name:'Vinyl City',owner:1,sky:'#75b5ff',ink:'#643dde'},
 {key:'lunar',name:'Lunar Relay',owner:2,sky:'#edacff',ink:'#8b4eda'},
 {key:'tram',name:'Lantern Line',owner:3,sky:'#61e8b6',ink:'#00a1a1'},
 {key:'shadow',name:'Shadow Shrine',owner:4,sky:'#ff908d',ink:'#b72f69'},
 {key:'sugar',name:'Sugarcap Summit',owner:5,sky:'#ffb3c6',ink:'#fa5685'},
 {key:'anchor',name:'Anchor Bay',owner:6,sky:'#74ecf8',ink:'#0d87d1'}
] as const

export function theme(i:number){
 const {sky,ink}=cards[i]
 return {'--sky':sky,'--accent':ink} as CSSProperties
}
