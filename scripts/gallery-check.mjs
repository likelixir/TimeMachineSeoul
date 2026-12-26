/** Test both the source album and self-contained HTML on loopback. No outgoing asset requests. */
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {extname} from 'node:path'
import assert from 'node:assert/strict'
import {launchBrowser,localOnly} from './browser.mjs'
const root=new URL('../',import.meta.url)
const albumFile=process.argv[2]||'.work/TimeMachineSeoul-gallery.html'
const standalone=readFileSync(albumFile)
const html=readFileSync(new URL('docs/gallery.html',root),'utf8')
const names=[...html.matchAll(/^ \['[^']+','([^']+)'/mg)].map(m=>m[1])
assert.equal(names.length,19)
const files=['docs/gallery.html','public/mark.svg','public/fonts/serif.woff','public/fonts/text.woff','public/fonts/bold.woff',
  ...names.map(n=>'docs/screenshots/'+n+'.png')]
const map=new Map(files.map(n=>[new URL(n,'http://localhost/').pathname,new URL(n,root)]))
const mime={'.png':'image/png','.html':'text/html; charset=utf-8','.woff':'font/woff','.svg':'image/svg+xml'}
const server=createServer((req,res)=>{
 const key=req.url.split('?')[0]
 if(req.method!=='GET'||!map.has(key)&&key!=='/album.html')return res.writeHead(404).end()
 const body=key==='/album.html'?standalone:readFileSync(map.get(key))
 res.writeHead(200,{'Content-Type':mime[extname(key)],'Content-Length':body.length})
 res.end(body)
})
const b=await launchBrowser()
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const origin='http://127.0.0.1:'+server.address().port
const report=[]
mkdirSync('docs/screenshots',{recursive:true})
try{
 for(const [width,height,stand] of [[1440,900,false],[320,568,false],[1440,900,true],[390,844,true]]){
  const mobile=width<760
  const page=await b.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,locale:'ko-KR',serviceWorkers:'block'})
  const errs=await localOnly(page,origin)
  const seen=[]
  page.on('request',r=>seen.push(r.url()))
  const path=stand?'/album.html':'/docs/gallery.html'
  await page.goto(origin+path+'#04')
  const check=async(n)=>{
    const shot=await page.evaluate(async()=>{
      const img=document.querySelector('#frame')
      await document.fonts.ready
      await img.decode()
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      const pos=Number(document.querySelector('#pos').textContent)
      const rect=img.getBoundingClientRect()
      return {pos,hash:location.hash,photo:!document.querySelector('#source').hidden,
        area:[rect.width,rect.height],menu:document.querySelectorAll('nav button[aria-current=true]').length,
        title:document.querySelector('h1').textContent,documentWidth:document.documentElement.scrollWidth,
        size:[img.naturalWidth,img.naturalHeight]}
    })
    assert.equal(shot.documentWidth,width)
    assert.ok(shot.area[0]>=308&&shot.area[1]>=160)
    assert.equal(shot.menu,1)
    assert.equal(shot.pos,n)
    assert.equal(Number(shot.hash.slice(1)),n)
    assert.equal(shot.photo,n===13)
    const png=readFileSync(new URL('docs/screenshots/'+names[n-1]+'.png',root))
    assert.deepEqual(shot.size,[png.readUInt32BE(16),png.readUInt32BE(20)])
    return shot
  }
  await check(4)
  if(stand)await page.screenshot({path:'docs/screenshots/'+(mobile?'mobile-':'')+'album.png',fullPage:true})
  await page.keyboard.press('Home')
  const titles=[]
  for(let n=1;n<=names.length;n++){
    titles.push((await check(n)).title)
    if(n===13){
      assert.equal(await page.locator('#photo').getAttribute('href'),'https://data.si.re.kr/photo/01R03803Da3000')
      if(!stand&&mobile)await page.screenshot({path:'.work/small-photo-album.png',fullPage:true})
    }
    await page.keyboard.press('ArrowRight')
  }
  assert.equal(new Set(titles).size,names.length)
  await check(1)
  await page.locator('#prev').click()
  await check(19)
  await page.locator('#next').click()
  await check(1)
  await page.locator('nav button').nth(4).click()
  await check(15)
  await page.locator('#zoom').click()
  await page.locator('dialog[open] img').evaluate(e=>e.decode())
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('dialog').isVisible(),false)
  if(mobile){
    await page.locator('#image').tap()
    await page.waitForSelector('dialog[open]',{timeout:5000})
    assert.equal(await page.locator('dialog').isVisible(),true)
    await page.locator('form button').tap()
    await page.locator('nav button').nth(1).tap()
    await check(4)
  }else{
    await page.locator('nav button').nth(1).click()
    await check(4)
    const box=await page.locator('#image').boundingBox()
    const x=box.x+box.width*.5,y=box.y+box.height*.5
    await page.mouse.move(x,y)
    await page.mouse.down()
    await page.mouse.move(x-105,y,{steps:5})
    await page.mouse.up()
    assert.equal(await page.locator('dialog').isVisible(),false)
    await check(5)
  }
  assert.deepEqual(errs,[])
  if(stand)assert.deepEqual(seen,[origin+path])
  report.push({width,height,standalone:stand,count:titles.length,requests:seen.length,errors:errs})
  console.log(report.at(-1))
  await page.close()
 }
 writeFileSync('docs/bench/gallery.json',JSON.stringify({browser:b.version(),report},null,2)+'\n')
}finally{
 await b.close()
 server.closeAllConnections()
 server.close()
}
