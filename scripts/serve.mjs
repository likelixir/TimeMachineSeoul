/**
 * Minimal local player for an already-built museum. No npm dependencies,
 * directory listings, browser launching, uploads or client data logging.
 */
import {createServer} from 'node:http'
import {createReadStream,existsSync,readdirSync,statSync} from 'node:fs'
import {extname,join} from 'node:path'
import {fileURLToPath} from 'node:url'

const folder=fileURLToPath(new URL('../dist/',import.meta.url))
const host='127.0.0.1'
const port=4173
if(!existsSync(join(folder,'index.html'))){
  console.error('dist/index.html 파일이 없습니다. 소스에서는 npm run build를 먼저 실행하세요.')
  process.exit(1)
}
const types={
  '.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json','.woff':'font/woff',
  '.txt':'text/plain; charset=utf-8','.hdr':'image/vnd.radiance','.webp':'image/webp',
  '.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg',
}
const files=new Map()
function collect(directory,url){
  for(const f of readdirSync(directory,{withFileTypes:true})){
    if(f.name.startsWith('.')||f.isSymbolicLink())continue
    const path=join(directory,f.name)
    if(f.isDirectory())collect(path,url+f.name+'/')
    if(f.isFile()&&Object.hasOwn(types,extname(f.name)))files.set(url+f.name,path)
  }
}
collect(folder,'/')
files.set('/',files.get('/index.html'))
const server=createServer((req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Cross-Origin-Resource-Policy','same-origin')
  if(![host+':'+port,'localhost:'+port].includes(req.headers.host))return res.writeHead(403).end()
  if(!['GET','HEAD'].includes(req.method))return res.writeHead(405,{Allow:'GET, HEAD'}).end()
  const path=files.get(req.url.split('?')[0])
  if(!path)return res.writeHead(404).end()
  const info=statSync(path,{throwIfNoEntry:false})
  if(!info?.isFile())return res.writeHead(404).end()
  res.writeHead(200,{'Content-Type':types[extname(path)],'Content-Length':info.size})
  if(req.method==='HEAD')return res.end()
  const stream=createReadStream(path)
  stream.on('error',()=>res.destroy())
  res.on('close',()=>stream.destroy())
  stream.pipe(res)
})
server.on('error',err=>{
  console.error(err.code==='EADDRINUSE'?'4173 포트를 다른 프로그램에서 사용 중입니다.':err.message)
  process.exitCode=1
})
server.listen(port,host,()=>{
  console.log('TimeMachineSeoul · 1975년 계획도 속을 걷기')
  console.log('브라우저에서 http://'+host+':'+port+'/ 를 여세요. 종료하려면 Ctrl+C를 누르세요.')
})
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{
  server.close()
  server.closeAllConnections()
})
