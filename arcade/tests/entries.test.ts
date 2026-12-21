import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, statSync} from 'node:fs'
import {entry,catalogue} from '../packages/platform/catalogue'
import {gameIds} from '../packages/platform/types'
import {levelCount} from '../packages/platform/book'
import {feature,playable,titles} from '../apps/foyer/programme'
import {page} from '../tools/entries.mjs'

const root=readFileSync('index.html','utf8')
const sitemap=readFileSync('public/sitemap.xml','utf8')
const {rewrites,redirects}=JSON.parse(readFileSync('vercel.json','utf8'))
const scripts=(markup:string)=>markup.match(/<script\b.*?<\/script>/gs)
test('the foyer, direct routes and local books agree on every title',()=>{
  assert.deepEqual(titles.map(game=>game.id),gameIds)
  for(const game of titles){
    assert.equal(game.levels.length,levelCount(game.id))
    assert.equal(catalogue[game.id].title,game.title)
    assert.ok(catalogue.arcade.description.includes(game.title))
  }
})
test('Crownpaw is the sole launch ticket and retains the original saved game',()=>{
  const id='long-dog-grand-prix'
  const race=feature('crownpaw-grand-prix')
  const {path,url,tags}=entry(id)
  const oldPath='/fun/'+id
  assert.equal(race?.id,id)
  assert.equal(race?.title,'Crownpaw Grand Prix')
  assert.equal(feature(id),race)
  assert.equal(feature('after-midnight'),undefined)
  assert.deepEqual(gameIds.filter(playable),[id])
  assert.equal(path,'/fun/crownpaw-grand-prix')
  assert.ok(!sitemap.includes('<loc>https://marco-ng.com'+oldPath+'</loc>'))
  assert.ok(sitemap.includes('<loc>'+url+'</loc>'))
  assert.equal(tags['og:image'],'https://marco-ng.com/arcade/links/crownpaw-grand-prix.jpg')
  assert.deepEqual(redirects.find(({source}:{source:string})=>source===oldPath),
    {source:oldPath,destination:path,permanent:true})
})

for(const id of Object.keys(catalogue) as Array<keyof typeof catalogue>){
  test('link preview and route metadata for '+id,()=>{
    const html=page(root,id)
    const {title,url,tags,path}=entry(id)
    const rewrite=rewrites.findIndex(({source}:{source:string})=>source===path)
    assert.ok(rewrite>=0 && rewrite<rewrites.length-1)
    assert.equal(rewrites[rewrite].destination,'/entries/'+id+'.html')
    assert.ok(sitemap.includes('<loc>'+url+'</loc>'))
    assert.ok(html.includes('<title data-home="Marco Ng — Medical Writer">'+title+'</title>'))
    assert.ok(html.includes('<link rel="canonical" href="'+url+'" data-home="https://marco-ng.com/"'))
    assert.ok(html.includes('<noscript><h1>'+catalogue[id].title+'</h1>'))
    assert.ok(html.includes('href="/arcade/fonts/space-grotesk.woff2"'))
    for(const [field,value] of Object.entries(tags)){
      const norm=html.replace(/\s+/g,' ')
      assert.ok(norm.includes('="'+field+'" content="'+value+'" data-home="'),field)
    }
    assert.ok(statSync('public'+new URL(tags['og:image']).pathname).size>0)
    assert.deepEqual(scripts(html),scripts(root),'inline bootstrap and CSP hashes must stay intact')
  })
}

test('fail the build if an essential home tag is removed',()=>{
  assert.throws(()=>page(root.replace('<title>','<missing>'),'arcade'),/Missing title/)
  assert.throws(()=>page(root.replace('name="description"','name="previous"'),'last-lantern'),/head template/)
})
