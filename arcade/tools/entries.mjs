import {catalogue,entry} from '../packages/platform/catalogue.ts'

const escape=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
function change(html,pattern,value){
  if(!pattern.test(html))throw Error('Unexpected head template for '+pattern)
  return html.replace(pattern,(_,prefix,home)=>prefix+escape(value)+'" data-home="'+home+'"')
}

export function page(html,id){
  const {url,tags,title}=entry(id)
  const heading=/<title>([^<]*)<\/title>/
  if(!heading.test(html))throw Error('Missing title in portfolio HTML')
  let out=html.replace(heading,(_,home)=>'<title data-home="'+escape(home)+'">'+escape(title)+'</title>')
  out=change(out,/(<link rel="canonical" href=")([^"]*)"/,url)
  for(const [property,value] of Object.entries(tags)){
    const key=property.startsWith('og:')?'property':'name'
    out=change(out,new RegExp('(<meta '+key+'="'+property+'"\\s+content=")([^"]*)"'),value)
  }
  return out.replace('/fonts/mona-sans-latin.woff2','/arcade/fonts/space-grotesk.woff2')
    .replace(/<noscript>[\s\S]*?<\/noscript>/,
      '<noscript><h1>'+escape(catalogue[id].title)+'</h1><p>'+escape(tags.description)+
      '</p><p>Enable JavaScript to play. <a href="/">Return to Marco Ng</a></p></noscript>')
}

// The public arcade shares the same scripts, CSS and security policy as
// the host. Only the initial social, search and preload metadata differ.
export function arcadeEntries(){
  return {
    name:'arcade-entry-pages',
    apply:'build',
    enforce:'post',
    generateBundle:{
      order:'post',
      handler(_,bundle){
        const html=bundle['index.html']?.source
        // The standalone production studio uses a different HTML input.
        if(typeof html!=='string'||!html.includes('rel="canonical"'))return
        for(const id of Object.keys(catalogue)){
          this.emitFile({type:'asset',fileName:'entries/'+id+'.html',source:page(html,id)})
        }
      }
    }
  }
}
