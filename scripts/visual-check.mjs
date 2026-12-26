/** Exercise the self-contained local comparison page from an extracted checkout. */
import {createServer} from 'node:http'
import {launchBrowser,localOnly} from './browser.mjs'
import {mkdirSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const root=new URL('../',import.meta.url)
const out=new URL('docs/screenshots/',root)
mkdirSync(out,{recursive:true})
// A static loopback server exercises the page without Vite's HTML/style transforms.
const files=['docs/visual.html','public/fonts/text.woff','public/fonts/bold.woff','public/fonts/serif.woff',
  'docs/screenshots/cycles-1920.png','docs/screenshots/pilot-1920.png']
for(const n of ['01','02','03','04','05']){
  files.push('docs/iterations/'+n+'/street.png')
  if(n!=='04')files.push('docs/iterations/'+n+'/cycles.png')
}
const server=createServer((request,response)=>{
  const file=request.url.slice(1)
  if(request.method!=='GET'||!files.includes(file))return response.writeHead(404).end()
  const type=file.endsWith('woff')?'font/woff':file.endsWith('html')?'text/html; charset=utf-8':'image/png'
  response.writeHead(200,{'Content-Type':type})
  response.end(readFileSync(new URL(file,root)))
})
const b=await launchBrowser()
const viaDev=process.argv.includes('dev')
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const base=viaDev?'http://127.0.0.1:5173':'http://127.0.0.1:'+server.address().port
try{
  for(const [width,height,mobile] of [[1440,900,false],[390,844,true],[320,680,true]]){
    const p=await b.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,locale:'ko-KR'})
    const errors=await localOnly(p,base)
    const requests=new Set()
    p.on('request',r=>requests.add(r.url()))
    await p.goto(base+'/docs/visual.html')
    const click=s=>p.locator(s).click()
    const states=async()=>{
      const info=await p.evaluate(async()=>{
        await document.fonts.ready
        await Promise.all([...document.images].map(img=>img.decode()))
        return {width:document.documentElement.scrollWidth,images:[...document.images].map(img=>[img.naturalWidth,img.naturalHeight]),stat:document.querySelector('#stat').textContent.replaceAll(',','')}
      })
      assert.equal(info.width,width)
      for(const [w,h] of info.images)assert.equal(w/h,16/9)
      return info
    }
    const start=await states()
    assert.deepEqual(start.images,[[1920,1080],[1920,1080]])
    if(!viaDev&&width!==320)await p.screenshot({path:new URL((mobile?'mobile-':'')+'visual.png',out).pathname,fullPage:true})
    const range=p.locator('#slide')
    await range.focus()
    await range.press('ArrowRight')
    assert.equal(await range.inputValue(),'51')
    if(mobile){
      const a=await range.boundingBox()
      await p.touchscreen.tap(a.x+a.width*.24,a.y+a.height*.5)
    }else{
      const box=await range.boundingBox()
      await p.mouse.move(box.x+.51*box.width,box.y+box.height*.5)
      await p.mouse.down()
      await p.mouse.move(box.x+.25*box.width,box.y+box.height*.5,{steps:6})
      await p.mouse.up()
    }
    assert(Math.abs(Number(await range.inputValue())-25)<6)
    await click('#reset')
    assert.equal(await range.inputValue(),'50')
    for(const id of ['01','02','03','04','05']){
      await click('[data-id="'+id+'"]')
      const cpu=JSON.parse(readFileSync(id==='04'?'docs/screenshots/cycles-1920.json':'docs/iterations/'+id+'/cycles.json','utf8'))
      const result=await states()
      assert.equal(Number(result.stat),cpu.samples)
      assert.deepEqual(result.images[0],[cpu.width,cpu.height])
    }
    await click('[data-mode=history]')
    assert.equal(await p.locator('[data-id="01"]').isDisabled(),true)
    for(const id of ['02','03','04','05']){
      await click('[data-id="'+id+'"]')
      const web=JSON.parse(readFileSync('docs/iterations/'+id+'/stats.json','utf8'))
      assert.equal(Number((await states()).stat),web.stats.base.triangles)
    }
    assert.deepEqual(errors,[])
    for(const u of requests)assert.equal(new URL(u).origin,base)
    console.log(width+' × '+height,'9 comparisons, local requests',requests.size)
    await p.close()
  }
}finally{await b.close();server.close()}
