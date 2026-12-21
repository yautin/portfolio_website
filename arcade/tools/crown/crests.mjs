// Hand-drawn course pins and shuffle die. Run from the repository root with node arcade/tools/crown/crests.mjs.
// All art is in a 256-unit square. The common edge is a warm enamel lip over a navy strike.
import {mkdirSync,writeFileSync} from 'node:fs'
const out='public/arcade/long-dog-grand-prix/crown/crests'
mkdirSync(out,{recursive:true})
const ink='#18204a',cream='#fff8dc',white='#fff',brass='#97411c',shade='#391941'
// Gradient direction is horizontal (x), vertical (v), diagonal (d) or radial (r).
// Save only the paints actually used in the current SVG.
const palette={
 gold:['x','f59519 fff490 ffc622 ed7616 ffe467 c75a19'],
 rim:['v','fffbd0 ffe268 fda320 d65713'],
 pearl:['r','fff fff3ad ffb31e c45313'],
 scarlet:['d','ff8870 ff364a e20d3f 870a46'],
 jewel:['r','7ffbff 16c6ff 2466f4 2721a0'],
 satin:['d','fff fff6d4 ffc477'],
 milk:['d','fff fffff7 d3e0fc 90a2db'],
 deep:['d','565c9e 252954 0d1633'],
 teal:['d','5affd3 00c4ad 007a8c 00466c'],
 disc:['d','45468c 20154a 09112c 25245a 101439'],
 cyan:['d','ddffff 49feff 25b5ff 2268ff 25d6ff'],
 bolt:['v','fffbd0 ffe542 ffb516 f55a12'],
 fly:['v','ff9b57 ff3446 eb1332 b40636 670d38'],
 foil:['x','984618 f2a226 fffdc1 ffd05a bb4820'],
 lilac:['d','fffdff f5dcff c99aff 7355de 3843b5'],
 pink:['d','ffb0f5 ff389d e51272 6f1175'],
 lens:['r','eaffff 6bfcff 00cfff 4066f3 292099'],
 green:['d','56ecc5 0aac8b 087963 023f52'],
 forest:['x','39ce98 008170 034552 00735e'],
 glass:['d','bafffe 6ee6d3 208b99 284576'],
 pleat:['v','5055a4 2a2661 101433'],
 coal:['v','242347 191438 424076'],
 star:['d','fffcc5 ffe639 fc961b e75726'],
 icing:['v','fffdf9 fff2db ffb8b9'],
 sponge:['x','e77d2e ffbd56 ffe7a4 ffb149 d55b37'],
 berry:['r','ff8a7e ff3554 e30548 98103b'],
 jam:['x','cf1148 ff5262 ff96a6 fa3363 b10b46'],
 sky:['d','b4ffff 2ebeff 008bc4 125393'],
 hull:['v','4edfe0 00a8b2 006480 022d51'],
 china:['x','ffa161 fff9de fffefc dae6ff 8d85c2'],
 flame:['v','fffabd ffe12c ff8513 ff3721'],
 foam:['v','7effff fdfdff 98f7ff 208fff'],
 arc:['d','62fbef 5554ff ab70ff ff9bd9 31e7ff'],
 glaze:['x','b2064a f62657 ff425d d50542 8a0b3d'],
 linen:['v','fff9ba ffdb3c ff9921'],
 cone:['v','ffec80 fffabc ffc419 ff941a ca5315'],
 throat:['x','390f33 8d1141 ff572e']
}
const used=new Set()
function paint(name){
 if(!palette[name])return name
 used.add(name)
 return 'url(#'+name+')'
}
function gradient(name){
 const [dir,colors]=palette[name],type=dir==='r'?'radialGradient':'linearGradient'
 const angle={x:'',v:' x2="0" y2="1"',d:' y2="1"',r:' cx=".31" cy=".23" r=".78"'}[dir]
 const stops=colors.split(' ').map((c,i,a)=>{
  const offset=Number((i/(a.length-1)).toFixed(3))
  return '<stop'+(i?' offset="'+offset+'"':'')+' stop-color="#'+c+'"/>'
 }).join('')
 return '<'+type+' id="'+name+'"'+angle+'>'+stops+'</'+type+'>'
}
function style(fill,edge,width,opacity){
 return ' fill="'+paint(fill)+'"'+(edge?' stroke="'+paint(edge)+'" stroke-width="'+width+'"':'')+(opacity<1?' opacity="'+opacity+'"':'')
}
function path(d,fill,edge,width=4,opacity=1){return '<path d="'+d+'"'+style(fill,edge,width,opacity)+'/>'}
function line(d,edge,width=3,opacity=1){return path(d,'none',edge,width,opacity)}
function dot(x,y,r,fill,edge,width=4){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'"'+style(fill,edge,width,1)+'/>'}
function oval(x,y,rx,ry,fill,edge,width=4){return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'"'+style(fill,edge,width,1)+'/>'}
function group(t,svg){return '<g transform="'+t+'">'+svg+'</g>'}
function at(x,y,svg,r=0,s=1){return group('translate('+x+' '+y+')'+(r?' rotate('+r+')':'')+(s!==1?' scale('+s+')':''),svg)}
function use(id,t=''){return '<use xlink:href="#'+id+'"'+(t?' transform="'+t+'"':'')+'/>'}
function mirror(id,svg){return '<g id="'+id+'">'+svg+'</g>'+use(id,'translate(256 0) scale(-1 1)')}
function sparkle(x,y,s=1,color=white){return at(x,y,path('M0-14Q2-2 12 0Q2 2 0 14Q-2 2-12 0Q-2-2 0-14',color),0,s)}
function pin(name,cut,art,t='',extra=''){
 const edge='<g id="edge"><path d="'+cut+'"/>'+extra+'</g>'
 const lip='<g fill="'+ink+'" stroke="'+cream+'" stroke-width="17">'+use('edge','translate(0 2)')+'</g>'+
  '<g fill="'+ink+'" stroke="'+ink+'" stroke-width="10">'+use('edge','translate(0 4)')+use('edge')+'</g>'
 const paintwork=t?group(t,lip+art):lip+art
 save(name,paintwork,edge)
}
function save(name,paintwork,edge=''){
 const svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="256" height="256" viewBox="0 0 256 256" stroke-linecap="round" stroke-linejoin="round"><defs>'+
  Array.from(used,gradient).join('')+edge+'</defs>'+paintwork+'</svg>\n'
 writeFileSync(out+'/'+name+'.svg',svg)
 used.clear()
}

// Crownpaw's race crown. The checkerboard follows the curve of the rolled brim.
{
 const cut='M24 98C7 92 13 65 31 68Q43 69 46 83C59 52 93 51 111 55C101 22 154 22 145 55C175 49 202 60 210 83C216 56 255 72 232 98L208 176Q219 181 211 195L211 207Q213 223 191 225Q128 216 65 225Q43 223 45 207L45 195Q37 181 48 176Z'
 const body=path('M40 120C27 36 102 50 128 59C154 50 229 36 216 120L200 172H55Z','scarlet',shade,5)+
  mirror('velvet',path('M50 95C51 64 89 56 108 68C86 70 64 88 68 121Z','#ff9e78',null,0,.52)+
   line('M56 81Q65 67 82 67','#ffdba7',4)+path('M45 99Q94 135 120 71L125 151H59Z','#910735')+
   path('M79 122Q84 70 119 59Q94 88 96 131Z','gold',brass,3))
 const cap=path('M20 85L47 185Q128 166 209 185L236 85C206 113 194 127 174 124C152 121 144 75 128 44C112 75 104 121 82 124C62 127 50 113 20 85Z','gold',brass,4)+
  path('M30 106Q83 163 110 112L128 69L146 112Q173 163 226 106L207 170Q128 145 49 170Z','rim')+
  line('M28 95Q89 166 113 91L126 60M140 80Q171 169 224 99','#fffbba',5)+
  mirror('facet',path('M30 105L52 171L67 168L50 125Z','#fff8b6',null,0,.7)+
   path('M46 151L58 137L76 147L67 165Z','#bb5012')+
   path('M47 148L57 135L73 145L64 161Z','scarlet','#ffe582',3)+
   line('M55 142L58 140','#ffd3ac',3))
 const orb=(x,y,r)=>dot(x,y,r,'pearl',brass,3)+oval(x-r*.28,y-r*.4,r*.35,r*.2,white)
 const top=orb(30,84,15)+orb(226,84,15)+orb(128,45,18)
 const checks=path('M49 177Q128 161 207 177L207 215Q128 204 49 215Z',cream,ink,4)+
  path('M49 177L69 174V194L49 197ZM69 194L89 192V211L69 213ZM89 171L109 170V190L89 192ZM109 190H128V209H109ZM128 169L148 170V190L128 189ZM148 190L168 192V211L148 209ZM168 171L187 174V194L168 192ZM187 194L207 197V215L187 213Z',ink)+
  path('M49 177Q128 159 207 177L207 190Q128 170 49 190Z','#58305a',null,0,.32)+
  path('M52 166Q128 150 204 166C218 169 214 186 203 184Q128 169 53 184C42 186 38 169 52 166Z','rim',brass,3)+
  line('M50 171Q128 155 206 171',cream,4)+
  path('M51 209Q128 197 205 209C218 210 214 225 201 224Q128 214 55 224C42 225 38 210 51 209Z','rim',brass,3)+
  line('M50 214Q128 201 206 214',cream,4)
 const gem=path('M128 96L167 144L128 194L89 144Z','#602045',brass,5)+
  path('M128 91L167 140L128 187L89 140Z','gold','#ffc531',3)+
  path('M128 102L157 140L128 175L99 140Z','jewel','#772c3e',4)+
  path('M128 104L114 138L101 140Z','#96ffff')+path('M128 104L143 138L155 140Z','#2275ff')+
  path('M102 141L114 138L128 173Z','#152c9e')+path('M154 141L142 138L128 173Z','#3dcaff')+
  path('M128 119L142 138L128 156L114 138Z','jewel')+
  sparkle(117,126,.85)+sparkle(70,121,.67)+sparkle(193,168,.65)
 pin('kingdom',cut,body+cap+top+checks+gem,'translate(10 -1) scale(.97) rotate(-6 128 128)')
}

// Pip's record. Two partial arcs of cool light reflect in the grooves.
{
 const cut='M13 133A101 101 0 1 1 215 133A101 101 0 1 1 13 133ZM170 30L231 22L197 93L236 91L131 228L150 148L114 151Z'
 const disc=dot(114,136,101,'jewel',ink,3)+dot(114,133,100,'cyan',ink,3)+
  dot(114,133,93,'disc',ink,4)+line('M19 129A95 95 0 0 1 145 44','#edffff',5)+
  path('M114 133L24 111A93 93 0 0 1 62 56Z','#3d72ff',null,0,.43)+
  path('M114 133L30 94A92 92 0 0 1 45 72ZM114 133L78 47L92 44Z','#abf8ff',null,0,.68)+
  path('M114 133L188 186A92 92 0 0 1 129 224Z','#902bfe',null,0,.52)+
  path('M114 133L158 213L145 219Z','#76baff',null,0,.8)+
  [90,80,71,62,53].map((r,i)=>dot(114,133,r,'none',['#9363f5','#5075bc','#453a8d','#4788dc','#7d46d8'][i],2)).join('')+
  line('M31 152A86 86 0 0 0 95 216M39 153A76 76 0 0 0 77 199','#627af5',3)+
  line('M62 74Q83 55 108 55M63 91Q84 68 104 69','#b4faff',3)
 const label=dot(114,133,47,'gold',ink,5)+dot(114,133,40,'scarlet',brass,2)+
  dot(114,133,33,'jewel',ink,3)+dot(114,133,12,'gold',ink,3)+dot(114,133,5,ink)
 const note=path('M83 129V68L137 52V101C132 120 104 115 105 103Q106 90 123 90V74L97 82V126C93 148 62 143 64 130Q65 117 83 117Z','cyan',ink,5)+
  line('M87 81V72L128 60M70 128Q73 123 79 123M111 101Q113 96 118 96',white,3)
 const bolt=path('M171 31L230 23L196 99L235 97L132 229L150 150L113 155Z',shade,ink,8)+
  path('M171 31L230 23L195 94L235 92L132 224L151 144L114 149Z','bolt',ink,5)+
  path('M176 36L219 30L198 42L169 105L185 110L123 140Z','#fffabc')+
  path('M179 104L194 93L225 94L207 106Z','#fff9be')+
  path('M198 42L224 29L194 93L179 105Z','#ff970b')+
  path('M135 217L167 127L152 143Z','#ffe48c')+
  path('M137 214L204 113L225 100Z','#fa7013')+
  line('M123 143L175 36L196 33',white,4)+
  line('M152 158L157 137L136 139','#fd8a0b',3)+
  sparkle(181,38,1)+sparkle(48,89,.9)
 pin('vinyl',cut,disc+label+note+bolt,'translate(5 0) scale(.99)')
}

// Express Post approaches head-on, banked left. The sealed letter rides on the top wing.
{
 const cut='M16 79Q13 55 34 54H84Q85 42 96 42H160Q171 42 172 54H222Q243 55 240 79L236 91Q233 100 220 100H212L204 147H218Q235 147 231 166L226 178Q223 188 208 188H190L193 205Q193 220 177 220Q160 220 160 208L159 198H97L96 208Q96 220 79 220Q63 220 63 205L66 188H48Q33 188 30 178L25 166Q21 147 38 147H52L44 100H36Q23 100 20 91Z'
 const gear=mirror('gear',path('M95 167L70 196L83 204L116 172Z','gold',ink,4)+
  path('M68 183Q82 177 93 188L94 207Q94 219 80 219Q65 219 65 207V194Q65 187 68 183Z','deep',ink,5)+
  line('M71 204V192Q72 185 78 185','#7583a9',4)+line('M90 201V210','#ebbb75',3))
 const low=path('M38 146H218Q235 146 231 165L226 177Q223 187 208 187H48Q33 187 30 177L25 165Q21 146 38 146Z','fly',ink,5)+
  path('M26 161H230L228 167H28Z','rim')+
  path('M49 148H65L83 185H65ZM191 148H207L191 185H173Z','satin')+
  line('M31 154Q32 150 41 150H215Q224 150 225 154','#ffd8a9',5)+
  line('M36 179Q39 183 48 183H208Q217 183 220 179','#dd1637',3)
 const struts=mirror('strut',line('M48 91L92 148M93 94L57 148','#ffd67b',2.5)+
  line('M47 92L57 149M86 94L92 149',ink,14)+line('M47 92L57 149M86 94L92 149','foil',8)+
  line('M47 103L55 145M85 103L90 145','#fff1a2',2)+
  oval(56,149,9,4,'pearl',ink,2)+oval(91,149,8,4,'pearl',ink,2))
 const high=path('M16 79Q13 55 34 54H222Q243 55 240 79L236 91Q233 100 220 100H36Q23 100 20 91Z','fly',ink,5)+
  path('M21 83H235L232 90H24Z','rim')+
  path('M35 57H52L73 97H55ZM204 57H221L201 97H183Z','satin')+
  path('M60 57H68L88 97H80ZM188 57H196L176 97H168Z','satin')+
  line('M22 70Q23 59 35 59H219Q232 59 234 70','#ffe3ba',4)+
  line('M24 91Q27 96 36 96H220Q229 96 232 91','#ff6344',3)
 const mail=path('M84 52Q84 42 95 42H161Q172 42 172 52V94Q172 105 162 105H94Q84 105 84 94Z','satin',shade,5)+
  path('M88 50L128 82L168 50V95L128 72L88 95Z','#f5ae56')+
  path('M88 49L128 74L168 49Z',white)+
  line('M88 51L128 78L168 51M89 97L115 74M167 97L141 74','#b5452e',3)+
  dot(128,77,11,'scarlet','#b42737',3)+line('M122 75Q123 71 127 71','#ffdf9f',3)
 const engine=dot(128,150,52,'fly',ink,5)+
  dot(128,148,44,'rim',brass,3)+dot(128,148,36,'deep',ink,4)+
  Array.from({length:6},(_,i)=>group('rotate('+(i*30)+' 128 148)',line('M128 115V181','#7e6681',6)+line('M128 115V181','#ffd978',2))).join('')+
  line('M87 129Q98 104 130 104','#fff2bb',5)+
  line('M86 171Q98 194 128 194','#fb3b39',4)
 const blade=path('M122 146C112 130 99 96 124 89C136 86 144 94 141 113L134 146Z','milk',ink,5)+
  path('M114 103Q116 90 128 91Q140 91 139 103Z','scarlet')+
  path('M121 119L136 112L131 140L124 138Z','#5c6594',null,0,.58)+
  line('M118 109Q117 98 125 96',white,3)
 const prop=group('rotate(55 128 148)','<g id="prop">'+blade+'</g>'+use('prop','rotate(180 128 148)'))+
  dot(128,149,20,'pearl',ink,4)+oval(122,141,6,3,white)+sparkle(84,129,.84)
 pin('post',cut,gear+low+struts+high+mail+engine+prop,'translate(14 4) scale(.93) rotate(-12 128 128)')
}

// Moonbeam. A pale cratered crescent cradles a tiny pink-tipped shuttle.
{
 const cut='M153 32C98 9 43 40 24 94C-1 168 56 238 137 228Q204 220 224 165C169 196 99 155 106 96Q111 54 153 32Z'
 const face=path(cut,'lilac',ink,4)+
  path('M136 31C74 65 79 148 143 176Q178 192 208 178C188 211 141 224 95 208C50 192 23 151 31 111C41 62 84 24 136 31Z','lilac')+
  path('M123 34C59 86 80 161 137 184Q169 197 202 182Q182 201 148 199C78 189 49 101 98 48Z','#fbddff',null,0,.53)+
  line('M26 129C25 66 81 25 126 31',white,6)+
  line('M48 180Q94 233 161 216','#7feaff',4)+
  line('M216 174C154 212 62 138 111 63','#ffbffc',4)
 const crater=(x,y,w,h,t)=>at(x,y,oval(0,3,w,h,'#fff7fd')+oval(0,0,w,h,'#7455bd')+
  oval(0,2,w-1,h-2,'#bb8ce6'),t)
 const marks=crater(56,93,10,17,30)+crater(69,150,17,22,-32)+crater(44,125,5,7,-23)+
  crater(128,202,13,7,10)+crater(97,185,7,5,10)+
  sparkle(75,64,.82)+sparkle(75,119,.68)+sparkle(39,111,.45)
 const rocket='M0-74Q34-52 32 9Q55 20 48 61L20 43L11 55Q7 75 0 89Q-14 68-14 51L-22 42L-47 62Q-55 21-31 8Q-32-51 0-74Z'
 const flight='translate(176 98) rotate(41)'
 const exhaust=path('M-17 47Q-17 70 0 88Q19 67 17 47Z','cyan',ink,3)+
  path('M-9 51Q-7 68 0 72Q10 60 8 51Z',white)+
  path('M-23 31L-19 50Q0 56 19 50L23 31Z','gold',ink,4)
 const wings=path('M-28 2Q-54 12-48 59L-21 39Q0 45 21 39L48 59Q54 12 28 2Z','pink',ink,4)+
  line('M-34 14Q-45 24-44 48M35 14Q45 25 44 43','#ffb6dc',4)
 const cabin=path('M0-74C-34-45-39 1-22 37Q0 45 22 37C39 1 34-45 0-74Z','milk',ink,5)+
  path('M0-71Q-14-60-25-36Q0-23 25-36Q18-55 0-71Z','pink')+
  path('M17-36Q36-10 18 33L5 37Q20 4 10-33Z','#7956d1',null,0,.5)+
  line('M-24-37Q0-23 24-37','#5e2672',3)+
  line('M-12-50Q-8-57-2-61','#ffd3fe',4)+
  path('M-27 22Q0 32 27 22L22 36Q0 43-22 36Z','pink')+
  dot(0,-3,22,'gold',ink,4)+dot(0,-3,16,'lens',ink,3)+oval(-5,-9,5,4,white)+
  line('M-22 29L-9 32','#ffc6fe',3)
 const star='M140 49Q144 68 157 71Q144 75 140 94Q136 74 121 71Q136 68 140 49Z'
 const stars=path(star,'rim',ink,4)+sparkle(140,70,.6)+sparkle(192,66,.85)
 pin('lunar',cut,face+marks+group(flight,exhaust+wings+cabin)+stars,'translate(6 0)',group(flight,'<path d="'+rocket+'"/>')+'<path d="'+star+'"/>')
}

// The conductor's green tram. The trolley pole, two decks and hanging fender
// echo the silhouette of a Hong Kong tram even without a route number.
{
 const cut='M30 54L66 45L122 45L176 15Q186 8 192 20Q195 31 182 31L137 46L210 56Q223 58 221 75L216 80V193L201 199Q197 222 180 213L154 222Q153 235 136 230L126 235L37 221L36 210L25 204V74Q13 59 30 54Z'
 const wheel=path('M33 173L212 174V193L202 197Q197 217 181 212L155 221Q151 232 138 228L132 231L34 216Z','deep',ink,4)+
  oval(188,197,12,16,'deep',ink,4)+oval(189,198,6,10,'rim',ink,3)+
  oval(143,214,13,16,'deep',ink,4)+oval(144,214,6,10,'rim',ink,3)
 const body=path('M26 68L129 64L216 76V186L128 216L26 201Z','green',ink,5)+
  path('M128 65L215 76V187L128 216Z','forest',ink,4)+
  path('M26 177L37 190L119 202L128 191V211L26 197Z','#005961')+
  path('M129 184L214 164V184L129 212Z','#083e4d')+
  line('M31 79V189M134 72V201','#9cffd0',4)
 const sideGlass=path('M139 74L207 80V111L139 114ZM139 131L207 125V157L139 170Z','glass',ink,4)+
  path('M141 91L156 76L168 78L141 107ZM167 112L199 80H206V84L183 111ZM141 146L158 131L168 131L141 157ZM166 163L202 127H206V137L185 160Z','#c7ffff',null,0,.72)+
  line('M159 77V112M177 80V111M193 80V110M159 130V164M177 129V162M193 127V159',ink,5)
 const wind=path('M38 74L116 70V113L38 111ZM38 130L116 133V164L38 157Z','glass',ink,5)+
  path('M41 90L56 76H70L41 106ZM67 109L99 73H113L81 110ZM41 150L59 133H72L49 159L41 158ZM79 162L106 135H114V144L96 163Z','#eaffff',null,0,.7)+
  line('M62 75V111M91 73V111M62 132V161M91 133V165',ink,6)+
  line('M41 80L113 77M41 136L113 139','#fff',3,.7)
 const trim=path('M23 108L128 111L218 109L218 122L128 132L23 127Z','satin',ink,4)+
  path('M129 112L216 111V120L129 129Z','#deb56e')+
  line('M27 113L128 116L214 113',white,3)+
  line('M27 124L128 128L214 120','#e89237',3)+
  path('M23 194L128 207L218 181V192L128 221L23 205Z','gold',ink,5)+
  path('M35 207L126 220L122 234L37 222Z','deep',ink,4)+
  line('M43 215L118 226','#fab53f',4)+
  line('M26 198L128 211L210 187','#fffbca',3)+
  line('M140 191L203 175','#24b794',4)+line('M43 189L55 191M97 196L111 198','#53d3ac',3)
 const pole=line('M113 54L181 21',ink,10)+line('M113 54L181 21','rim',5)+
  dot(181,21,8,'pearl',ink,4)+path('M100 48Q111 23 133 43L147 49Z','rim',ink,4)
 const roof=path('M25 72C16 68 18 53 29 52Q82 35 128 43L210 55Q229 59 217 78L128 69Z','green',ink,5)+
  path('M23 63L128 59L219 69V76L128 68L25 72Z','rim',brass,3)+
  line('M29 56Q72 41 123 47L201 57','#baffcf',4)+
  path('M55 65V53Q55 44 65 43L91 42Q101 42 101 52V66Z','deep','#ffe080',4)+
  path('M66 59Q70 58 70 54C70 45 85 45 85 54Q85 58 89 59Z','rim')+
  dot(77,61,2,cream)
 const lamps=dot(76,182,19,'gold',ink,4)+dot(76,182,13,'pearl',brass,3)+dot(73,179,8,white)+
  dot(41,176,7,'scarlet',ink,3)+dot(110,183,7,'scarlet',ink,3)+
  dot(39,174,2,white)+dot(108,181,2,white)+sparkle(61,169,.8)+sparkle(134,61,.6)
 pin('tram',cut,wheel+body+sideGlass+wind+trim+pole+roof+lamps,'translate(17 14) scale(.94) rotate(-7 128 128)')
}

// Shadow Fan. Alternating folded panels carry the brass ribs and the star pin.
{
 const rib=(i,r)=>{
  const t=(i-8)*Math.PI/28
  return [Math.round(128+Math.sin(t)*r),Math.round(181-Math.cos(t)*r)].join(' ')
 }
 const outer=i=>rib(i,i%2?129:146)
 const edge=Array.from({length:17},(_,i)=>outer(i)).join('L')
 const cut='M'+edge+'L141 186Q143 195 133 202Q140 221 124 238L93 227Q111 214 118 198L113 185Z'
 const fan=path('M'+edge+'L128 186Z','pleat',ink,6)
 let silk='',spokes=''
 for(let i=0;i<16;i++){
  const wedge='M'+outer(i)+'L'+outer(i+1)
  silk+=path(wedge+'L128 181Z',i%2?'coal':'pleat')+
   path(wedge+'L'+rib(i+1,i%2?119:106)+'L'+rib(i,i%2?106:119)+'Z',i%2?'#bc1146':'scarlet')+
   line('M'+rib(i,i%2?106:119)+'L'+rib(i+1,i%2?119:106),'#ffc348',2)
 }
 for(let i=0;i<=16;i+=2){
  const spine='M'+outer(i)+'L128 181'
  spokes+=line(spine,ink,i%16===0?13:6)+line(spine,'rim',i%16===0?8:3.5)
 }
 const seal=dot(128,102,45,'deep','#ffab27',5)+dot(128,102,39,'#1c1b43','#8f79dc',2)
 const blade='M0-40Q7-22 18-18L40 0Q22 7 18 18L0 40Q-7 22-18 18L-40 0Q-22-7-18-18Z'
 const star=at(128,102,path(blade,'star',ink,3)+
  path('M0-38L2-8L-17-17ZM38 0L8 2L17-17ZM0 38L-2 8L17 17ZM-38 0L-8-2L-17 17Z','#fff9a4')+
  dot(0,0,13,'scarlet',shade,3)+oval(-3,-5,5,3,white),-20)
 const tail=path('M121 189Q117 212 93 227L125 239Q145 217 133 191Z','scarlet',ink,4)+
  path('M127 199Q127 219 110 232L124 235Q139 217 132 201Z','#a41148')+
  line('M122 207Q115 220 104 225','#ffb567',4)+
  line('M119 199L135 203',ink,12)+line('M119 199L135 203','rim',7)+
  dot(128,182,16,'pearl',ink,4)+dot(128,182,8,'scarlet',brass,3)+dot(126,179,3,white)
 const rim=line('M'+edge,'rim',4)+line('M'+outer(0)+'L'+outer(1)+'L'+outer(2),cream,3)+
  sparkle(95,78,.9)+sparkle(56,133,.75)
 pin('shadow',cut,fan+silk+spokes+rim+seal+star+tail,'translate(-1 -4) scale(.96) rotate(10 128 128)')
}

// Sugar Wings becomes a shortcake with whipped cream, cut berries and a heart buckle.
{
 const cut='M35 107Q36 82 57 81Q60 57 87 66Q89 44 109 43L104 30L125 38Q131 20 145 19L147 34L168 30L161 49L174 63Q197 57 201 81Q223 87 223 107V180Q244 190 231 203C204 235 52 235 25 203Q12 190 35 180Z'
 const plate=path('M19 194C19 159 237 159 237 194C237 242 19 242 19 194Z','rim',ink,5)+
  oval(128,192,108,29,'teal',ink,4)+
  line('M28 198C52 230 209 224 228 197','#b0ffcf',4)
 const sponge=path('M36 113Q128 146 220 113V188C220 220 36 220 36 188Z','sponge',shade,4)+
  path('M38 174C53 209 203 209 218 174V182C202 217 51 217 38 182Z','#d94834',null,0,.63)+
  path('M37 121C65 146 186 146 219 121V149Q130 197 37 149Z','#a21142',null,0,.39)+
  path('M36 130C53 164 203 164 220 130V170C203 207 53 207 36 170Z','icing',shade,3)+
  path('M38 141C64 176 192 176 218 141V166C192 202 64 202 38 166Z','jam')+
  mirror('fruit',path('M48 169Q60 136 75 179Q60 186 48 169ZM81 182Q100 141 111 188Q93 193 81 182Z','berry','#fff4c5',3)+
   line('M56 166L58 164M63 173L65 171M90 180L94 174','#ffd568',3))
 const icing=path('M34 106C33 64 222 64 222 106V131C221 145 202 144 198 135C197 165 170 165 161 146C156 173 107 176 96 146C88 167 59 164 58 139C54 148 34 148 34 132Z','icing','#882148',4)+
  oval(128,106,89,29,'#fffdf2')+
  path('M38 114Q125 158 219 114V125Q125 162 38 125Z','#ff8ea4',null,0,.73)+
  line('M43 99C61 79 196 77 213 97',white,5)+
  line('M108 151Q128 166 148 151M69 149Q77 157 87 151M175 150Q183 156 190 149',white,4)
 const creamPuff=mirror('puff',path('M49 106Q41 86 59 78Q63 64 84 61Q84 77 101 79Q121 92 108 108Q79 127 49 106Z','icing','#af4960',3)+
  path('M53 103Q69 101 77 79Q82 103 100 108Q76 117 53 103Z',white)+
  line('M59 90Q64 81 72 81',white,5))
 const berry=oval(129,111,43,10,'#ff9c98')+
  path('M125 116C105 108 78 78 88 57Q97 37 130 46C167 34 191 60 160 92Q137 119 125 116Z','berry',shade,4)+
  path('M121 49Q106 45 103 29Q119 29 127 38Q130 20 145 19Q150 29 143 39Q156 27 171 32Q168 44 155 50Q172 52 175 67Q156 66 141 56Q140 67 128 73Q122 62 123 56Q110 66 102 62Q107 51 121 49Z','teal',ink,4)+
  line('M110 34L121 40M139 27L135 37M147 46L162 37','#baffaa',3)+
  [ [102,72],[114,85],[141,80],[127,98],[153,66],[151,90] ].map(([x,y])=>oval(x,y,2.4,3.7,'#ffe993')).join('')+
  oval(106,57,7,4,white)+sparkle(99,64,.75)
 const heart=path('M128 204C123 200 97 184 106 170Q114 159 128 169Q142 159 150 170Q160 184 128 204Z','gold',shade,4)+
  path('M128 197C118 188 108 181 114 174Q119 169 128 177Q137 169 142 174Q148 181 128 197Z','scarlet')+
  line('M115 179L119 176',white,3)+sparkle(163,160,.76)+sparkle(52,114,.6)
 pin('sugar',cut,plate+sponge+icing+creamPuff+berry+heart,'translate(7 1) rotate(6 128 128)')
}

// Trade Wind. Red pennant, ivory sail and blue enamel anchor from Bosun's glider.
{
 const cut='M22 157L91 47Q105 22 116 18Q146 23 184 26L169 41L184 55L145 57Q209 88 220 153L236 151L215 190Q226 198 233 211Q218 204 205 217Q186 234 158 220Q133 239 104 222Q85 235 53 221L23 216L34 199L18 157Z'
 const pole=line('M119 25V167',ink,13)+path('M115 25H123V167H115Z','gold')
 const pennant=path('M119 22C139 9 166 40 190 20L175 42L190 54Q169 63 147 53Q133 46 120 55Z','scarlet',ink,4)+
  path('M122 25Q136 19 151 27L147 50Q135 45 122 51Z','#fb3b44')+
  line('M127 26Q134 24 150 31','#ffd48f',4)+dot(117,20,8,'pearl',ink,3)
 const jib=path('M110 37L103 158L23 151Q60 79 110 37Z','satin',ink,5)+
  path('M31 143Q43 120 63 96L104 107L100 153Z','sky')+
  path('M61 96L80 74L105 81L104 107Z','scarlet')+
  path('M90 61L107 43L101 151L81 150Z',ink,null,0,.24)+
  line('M45 132Q59 103 90 70','#fff',4)+
  line('M34 144L98 151','#10e5c1',6)
 const sail=path('M127 44Q202 65 220 150Q178 142 128 157Q145 96 127 44Z','satin',ink,5)+
  path('M131 49Q181 67 201 104Q173 87 138 86Z','scarlet')+
  path('M154 58Q190 85 201 144L216 147Q202 88 154 58Z',ink,null,0,.23)+
  path('M136 141Q168 131 214 139L216 148Q173 139 133 154Z','teal')+
  line('M138 56L153 64','#ffebaf',4)
 const anchor=dot(167,98,7,'none',ink,5)+
  line('M167 107V131M156 110H178M150 119Q167 141 186 117',ink,5)+
  path('M144 113L158 115L149 126ZM191 111L178 115L188 124Z',ink)
 const hull=path('M18 155Q124 182 236 145Q231 183 183 214L63 217Q36 202 18 155Z','hull',ink,5)+
  path('M20 156Q127 180 236 144L230 160Q129 195 26 172Z','rim',ink,4)+
  line('M26 161Q126 185 227 151',cream,4)+
  path('M39 192Q125 218 213 182Q200 200 181 212L65 214Q41 204 39 192Z','scarlet')+
  line('M44 192Q127 216 211 180',cream,4)+
  [58,88,118].map((x,i)=>dot(x,[187,190,191][i],6,ink,'#fff2aa',3)).join('')
 const ring=at(173,181,dot(0,0,25,'scarlet',ink,4)+
  path('M-21-8Q-16-19-7-21L-3-12L-13-4ZM8-21Q19-16 21-7L12-3L4-12ZM21 8Q16 19 7 21L3 12L13 4ZM-8 21Q-19 16-21 7L-12 3L-4 12Z','milk')+
  dot(0,0,11,'deep',ink,3)+line('M-20-3Q-21-11-11-17',white,3),-15)
 const surf=path('M22 216Q41 193 66 206Q89 218 106 204Q132 218 158 204Q178 213 198 201C211 193 227 196 235 211Q219 206 206 218Q181 234 160 221Q133 241 104 223Q84 237 55 222Q38 211 22 216Z','sky',ink,4)+
  line('M36 210Q48 201 68 211Q89 220 106 209Q133 223 158 209Q174 217 202 204Q212 199 222 204','#c7ffff',5)+
  sparkle(61,105,.72)+sparkle(152,164,.65)
 pin('anchor',cut,pole+jib+sail+anchor+pennant+hull+ring+surf,'translate(-2 1) rotate(-5 128 128)')
}

// The roulette icons are made directly from the prize models in prizes.mjs.

// Random driver or vehicle. A single cube projection sets the one, five and
// three faces, with inset ruby pips and a gold turn of speed under the die.
{
 const cube='M48 68L111 31Q122 24 135 30L203 59Q216 65 218 78L226 149Q228 163 216 170L153 207Q141 214 128 208L61 179Q48 173 46 159L38 89Q36 75 48 68Z'
 const sweep='M45 142C-5 218 109 224 203 185C134 240 14 244 17 186Q18 158 45 142Z'
 const flare='M203 28Q206 53 227 58Q205 62 203 87Q199 63 177 58Q199 54 203 28Z'
 const top=path(cube,'milk',ink,5)+
  path('M49 70L112 33Q122 27 135 32L202 61Q216 66 203 74L142 110Q129 117 116 111L50 83Q36 76 49 70Z',white)+
  line('M48 77L110 41Q122 34 134 39L193 64','#fff7d6',6)
 const left=path('M40 84Q43 87 52 91L114 118Q126 123 128 134L136 199Q137 207 128 205L63 176Q50 170 49 159Z','satin')+
  path('M43 88L57 150Q60 163 70 167L135 194L128 133Q125 122 114 118Z','#fffef4')+
  line('M47 89L112 118Q125 123 127 134L134 198',white,4)
 const right=path('M137 133Q136 122 147 115L210 77L219 151Q220 160 212 165L151 202Q144 206 144 196Z','milk')+
  path('M209 79L217 150Q219 159 211 164L151 200Q145 204 145 192L145 184L197 153Q204 149 206 133Z','#787fbc',null,0,.49)+
  line('M141 138Q139 125 150 119L204 86','#fff9fc',5)
 const pip=(x,y,r=11)=>dot(x,y+2,r+1,white)+dot(x,y,r,'berry','#711137',2.4)+
  oval(x-r*.3,y-r*.42,r*.33,r*.18,'#ffc2a6')
 const pips=group('matrix(.93 .41 -.87 .51 123 24)',pip(50,50,21))+
  group('matrix(.93 .41 .12 .98 36 75)',pip(25,26)+pip(75,26)+pip(50,50)+pip(25,74)+pip(75,74))+
  group('matrix(.87 -.51 .12 .98 129 116)',pip(29,72,12)+pip(51,50,12)+pip(73,28,12))
 const motion=path(sweep,'rim',ink,4)+
  line('M29 166Q10 202 58 213Q112 225 174 199','#fffad1',5)+
  path(flare,'rim',ink,4)+sparkle(203,58,1.06)+sparkle(40,209,.65)
 pin('shuffle',cube+sweep+flare,top+left+right+pips+motion,'translate(5 6) scale(.95) rotate(-14 128 128)')
}

