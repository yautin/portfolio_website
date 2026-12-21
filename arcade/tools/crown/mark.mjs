import {writeFileSync} from 'node:fs'
// Original lettering for the title, theatre poster and trailer. The paw
// is cut out of the O, leaving the rest of the word legible at phone size.
const ink='#142350'
const letters={
 C:[90,'M32 0H60Q90 0 90 29V40H59V34Q59 24 49 24H42Q31 24 31 35V65Q31 76 42 76H49Q59 76 59 66V60H90V71Q90 100 60 100H32Q0 100 0 69V31Q0 0 32 0Z'],
 W:[130,'M0 0H31L38 62L53 12H77L92 62L99 0H130L112 100H79L65 54L51 100H18Z'],
 N:[90,'M0 0H32L61 51V0H90V100H59L29 49V100H0Z'],
 G:[91,'M32 0H62Q91 0 91 29V34H60V31Q60 23 50 23H42Q31 23 31 34V67Q31 76 41 76H50Q61 76 61 68V61H46V41H91V79Q91 100 60 100H31Q0 100 0 69V32Q0 0 32 0Z'],
 D:[92,'M0 0H58Q92 0 92 35V65Q92 100 57 100H0ZM32 25V75H47Q60 75 60 61V39Q60 25 47 25Z'],
 O:[107,'M53 0C91 0 107 15 107 50S91 100 53 100 0 85 0 50 16 0 53 0ZM53 44C44 44 29 60 29 69 29 78 36 79 43 77Q53 73 63 77C70 79 77 78 77 69 77 60 62 44 53 44ZM42 18C30 18 34 39 43 39 54 39 52 18 42 18ZM64 18C54 18 52 39 63 39 72 39 76 18 64 18ZM25 34C14 34 19 53 29 53 38 53 34 34 25 34ZM81 34C72 34 68 53 77 53 87 53 92 34 81 34Z'],
 R:[90,'M0 0H59Q89 0 89 26V40Q89 55 74 62L93 100H60L44 66H30V100H0ZM30 24V44H49Q59 44 59 34Q59 24 49 24Z'],
 A:[99,'M27 0H72L100 100H68L64 82H35L31 100H0ZM49 22L40 61H59Z'],
 P:[86,'M0 0H56Q86 0 86 28V40Q86 70 56 70H31V100H0ZM31 24V46H45Q56 46 56 35Q56 24 45 24Z'],
 I:[30,'M0 0H30V100H0Z'],
 X:[94,'M0 0H34L47 28L61 0H94L66 49L96 100H61L47 71L33 100H-2L27 49Z'],
 ' ':[21,'']
}
function word(str,centre,y,width,height=width,gap=6){
 let w=-gap
 const paths=[...str].map((ch,i)=>{
  const [advance,d]=letters[ch]
  // Tuck the foot of the A underneath the open bowl of the P.
  if(ch==='A'&&str[i-1]==='P')w-=13
  const x=w+gap
  w+=advance+gap
  return d?'<path transform="translate('+x+')" d="'+d+'"/>':''
 }).join('')
 return '<g fill-rule="evenodd" transform="translate('+(centre-w*width*.5)+' '+y+') scale('+width+' '+height+')">'+paths+'</g>'
}
const headline=word('CROWNPAW',362,39,.81,.94,7)
const second=word('GRAND PRIX',361,158,.469,.469,9.7)
const flag='<path fill="#fff4dc" d="M0 0H80V40H0Z"/><path fill="'+ink+'" d="M0 0H20V20H0ZM40 0H60V20H40ZM20 20H40V40H20ZM60 20H80V40H60Z"/>'
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1540" height="536" viewBox="0 0 770 268" role="img" aria-label="Crownpaw Grand Prix">
<defs>
 <g id="name">${headline}</g>
 <g id="subtitle">${second}</g>
<linearGradient id="cream" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fffef9"/><stop offset=".51" stop-color="#fff8e2"/><stop offset=".52" stop-color="#ffe49b"/><stop offset="1" stop-color="#ffa71a"/></linearGradient>
<linearGradient id="vermilion" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ff5230"/><stop offset=".42" stop-color="#f52832"/><stop offset="1" stop-color="#c80637"/></linearGradient>
</defs>
<g transform="translate(48 10) rotate(-3 350 120) skewX(-10)" stroke-linejoin="round">
 <path stroke="#fff7da" stroke-width="27" fill="#fff7da" d="M50 44H673L669 125L650 143H707L665 178L690 215H30L54 180L17 143H70L35 103Z"/>
 <path fill="${ink}" stroke="${ink}" stroke-width="12" d="M49 61H674L664 138H709L677 180L701 211H580L567 228H156L144 211H22L47 180L15 138H85Z"/>
 <g transform="translate(62 155)">${flag}</g><g transform="translate(580 155)">${flag}</g>
 <g stroke="#fff8db" stroke-width="27" fill="#fff8db"><use href="#name"/></g>
 <g stroke="${ink}" stroke-width="16" fill="${ink}" transform="translate(0 8)"><use href="#name"/></g>
 <g stroke="${ink}" stroke-width="16" fill="${ink}"><use href="#name"/></g>
 <path fill="${ink}" d="M36 54H678V139H36Z"/><g transform="translate(0 6)" fill="#bd3819"><use href="#name"/></g>
 <g stroke="#fff1a8" stroke-width="2.25" fill="url(#cream)"><use href="#name"/></g>
 <g transform="translate(215 35) rotate(-7) scale(.84)">
 <path fill="#fff8db" stroke="#fff8db" stroke-width="19" d="M-38 -29L-18 -17L-2 -38L15 -17L38 -29L29 1H-29Z"/>
 <path fill="#ffb22c" stroke="${ink}" stroke-width="12" d="M-38 -29L-18 -17L-2 -38L15 -17L38 -29L29 1H-29Z"/>
 <path fill="#fff17c" d="M-38 -29L-18 -17L-2 -38L15 -17L38 -29L29 1H-29Z"/>
 <path fill="#ff960d" d="M-33 -19L-17 -13L-1 -27L14 -12L34 -18L29 1H-29Z"/>
 <path fill="#e53037" d="M-4 -20H5L10 -12L0 -4L-9 -12Z"/>
 <path fill="#fff9d8" d="M-5 -18H1L-4 -12H-8Z"/>
</g>
 <path fill="#830835" stroke="${ink}" stroke-width="10" d="M116 151H606L573 223H147Z"/>
 <path fill="url(#vermilion)" stroke="#fa7845" stroke-width="3" d="M119 146H603L573 215H147Z"/>
 <g transform="translate(0 4)" fill="#aa1230"><use href="#subtitle"/></g><g fill="#fffbea"><use href="#subtitle"/></g>
</g></svg>`
writeFileSync('public/arcade/long-dog-grand-prix/crown/royal-mark.svg',svg)

