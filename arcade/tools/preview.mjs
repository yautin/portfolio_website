// Loopback-only production preview. Reuse the public response headers from
// the hosting configuration and refuse private routes on this static server.
import { readFile } from 'node:fs/promises'
import { preview } from 'vite'

const config = JSON.parse(await readFile('vercel.json','utf8'))
const publicRoute = config.headers.find(rule => rule.source === '/(.*)')
const headers = Object.fromEntries(publicRoute.headers.map(({key,value})=>[key,value]))
const server = await preview({
  preview: { host: '127.0.0.1', port: Number(process.env.ARCADE_PORT || 4212), strictPort: true, headers },
  plugins: [{
    name: 'static-arcade-preview',
    configurePreviewServer(server) {
      server.middlewares.use((req,res,next)=>{
        if (/^\/(api|medical-portfolio)([/?]|$)/.test(req.url || '')) {
          res.statusCode=404
          res.end()
          return
        }
        const url=req.url||'/'
        const requestPath=url.split('?',1)[0]
        const path=requestPath.replace(/\/$/,'')
        const query=url.slice(requestPath.length)
        const moved=config.redirects?.find(item=>item.source===path&&item.destination.startsWith('/fun/'))
        if(moved){
          res.writeHead(moved.permanent?308:307,{Location:moved.destination+query})
          res.end()
          return
        }
        const rule=config.rewrites.find(item=>item.source===path&&item.destination.startsWith('/entries/'))
        if(rule)req.url=rule.destination+query
        next()
      })
    }
  }]
})
server.printUrls()
