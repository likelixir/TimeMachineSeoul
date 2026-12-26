/** Production smoke test with ordinary URLs, HiDPI, physical rotation emulation and GL loss. */
import {launchBrowser,localOnly} from './browser.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await launchBrowser(), origin='http://127.0.0.1:4173'
const folder='docs/screenshots/player'
mkdirSync(folder,{recursive:true})
const tests=[]
try {
 for(const mobile of [false,true]){
  const viewport=mobile?{width:390,height:844}:{width:1440,height:900}
  const p=await b.newPage({locale:'ko-KR',viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,
    serviceWorkers:'block',reducedMotion:'reduce'})
  p.setDefaultTimeout(65000)
  const errors=await localOnly(p,origin)
  const outbound=[]
  p.on('request',req=>{
    const url=new URL(req.url())
    if(['http:','https:'].includes(url.protocol)&&(req.method()!=='GET'||url.origin!==origin))outbound.push([req.method(),url.origin])
  })
  const act=async k=>{
    const button=p.locator('[data-action="'+k+'"]:visible').first()
    if(mobile)await button.tap()
    else await button.click()
  }
  const wait=async()=>{
    await p.waitForSelector('#museum.ready #city')
    return await p.evaluate(async()=>{
      await document.fonts.ready
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      const canvas=document.querySelector('#city')
      return {viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,canvas:[canvas.width,canvas.height],
        css:[canvas.clientWidth,canvas.clientHeight],needle:document.querySelector('#needle')?.getAttribute('transform'),
        fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
        ready:performance.getEntriesByName('scene-ready')[0].startTime,now:performance.now(),
        instrumented:'exhibitQA' in window,query:location.search}
    })
  }
  const shot=async name=>p.screenshot({path:folder+'/'+name+'.png',animations:'disabled'})
  await p.goto(origin+'/')
  const start=await wait()
  console.log('normal mode',start)
  assert.equal(start.instrumented,false)
  assert.equal(start.query,'')
  assert(start.fcp>0&&start.ready<=start.now)
  assert.equal(start.dpr,mobile?2:1)
  assert.equal(await p.locator('#offline').isVisible(),false)
  assert.equal(await p.locator('#loading').isVisible(),false)
  const test={initial:start,errors,outbound}
  if(mobile) {
    await shot('retina-portrait')
    await act('routes')
    await p.locator('.course-menu [data-route="lane"]').tap()
    await p.waitForSelector('.walk .joystick')
    await wait()
    await shot('retina-walk')
    await p.setViewportSize({width:844,height:390})
    await p.waitForFunction(()=>innerWidth===844&&document.querySelector('#city').width>document.querySelector('#city').height*1.7)
    test.landscape=await wait()
    await shot('retina-rotated')
    assert(await p.locator('.walk .joystick').isVisible())
    await act('time')
    await p.locator('[data-era="1"]').tap()
    await p.locator('[data-viewpoint]').first().tap()
    await p.locator('.archive-photo img').first().evaluate(img=>img.decode())
    await wait()
    await p.setViewportSize(viewport)
    await p.waitForFunction(()=>innerWidth===390)
    await wait()
    await shot('retina-compare')
    assert(await p.locator('.archive-photo img').first().isVisible())
    await act('close')
    await act('home')
    await wait()
  }else{
    await shot('standard')
    await act('help')
    await p.waitForSelector('#modal[open]')
    await p.keyboard.press('Escape')
    await act('settings')
    await p.locator('#markers').uncheck()
    assert.equal(await p.locator('.hotspot:visible').count(),0)
    await p.locator('#map-mini').uncheck()
    assert.equal(await p.locator('.miniature').isVisible(),false)
    await p.locator('#settings [data-action="hide"]').click()
    await p.waitForSelector('#museum.clean')
    await p.locator('.show-tools').click()
    await p.waitForSelector('#museum:not(.clean)')
    test.glLoss=await p.evaluate(()=>{
      const gl=document.querySelector('#city').getContext('webgl2')
      const ext=gl.getExtension('WEBGL_lose_context')
      if(!ext)return 'unsupported'
      ext.loseContext()
      return 'triggered'
    })
    if(test.glLoss==='triggered'){
      await p.waitForSelector('#offline:not([hidden])')
      assert.equal(await p.locator('.placeholder').isVisible(),true)
      assert.equal(await p.locator('.dock-area,.corner,.hotspot,.joystick,.daylight').filter({visible:true}).count(),0)
      assert.equal(await p.locator('#city').isVisible(),false)
      await shot('context-lost')
      await act('archive')
      await p.waitForSelector('#panel .search input')
      await act('close')
      const reload=p.waitForEvent('load')
      await act('retry')
      await reload
      test.restored=await wait()
      assert(test.restored.ready>0)
      assert.equal(await p.locator('#offline').isVisible(),false)
      assert(await p.locator('.hotspot:visible').count()>0)
      await shot('reloaded')
    }
  }
  assert.deepEqual(outbound,[])
  assert.deepEqual(errors,[])
  tests.push(test)
  await p.close()
 }
}finally{
 writeFileSync('docs/bench/player.json',JSON.stringify({name:b.version(),origin,tests},null,2)+'\n')
 await b.close()
}
