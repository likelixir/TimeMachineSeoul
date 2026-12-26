/** Local capture of the two-building pilot or clean 1920 x 1080 frames from the public app.
 * Only the normal H shortcut and the restore button's visibility change on the page. */
import {launchBrowser,localOnly,base} from './browser.mjs'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const pilot=process.argv[2]!=='district'
const origin=!pilot&&process.argv.includes('preview')?'http://127.0.0.1:4173':base
const out='docs/screenshots/'+(pilot?'':'stills/')
mkdirSync(out,{recursive:true})
const viewport={width:1920,height:1080}
const browser=await launchBrowser()
try {
  const p=await browser.newPage({viewport,locale:'ko-KR',deviceScaleFactor:1,serviceWorkers:'block'})
  p.setDefaultTimeout(90000)
  const errors=await localOnly(p,origin)
  if(pilot){
    await p.goto(base+'/scripts/slice.html')
    await p.waitForFunction(()=>window.slice)
    const render=await p.evaluate(()=>{
      const {stats,readyMs,data:{pose,parts,plants,fov,eye,sun}}=window.slice
      return {stats,readyMs,pose,fov,eye,sun,parts:parts.length,plants:plants.length}
    })
    const cpu=JSON.parse(readFileSync('docs/iterations/05/cycles.json','utf8'))
    for(const [key,value] of Object.entries({...viewport,...render})){
      if(key in cpu)assert.deepEqual(value,cpu[key],key)
    }
    assert.equal(render.stats.gl,0)
    await p.screenshot({path:out+'pilot-1920.png'})
    const report={browser:browser.version(),...viewport,...render,errors}
    writeFileSync(out+'pilot-1920.json',JSON.stringify(report,null,2)+'\n')
    console.log(report)
  }else{
    const results={}
    await p.goto(origin+'/?qa')
    await p.waitForFunction(()=>window.exhibitQA)
    const click=s=>p.locator(s).first().click()
    const act=k=>click(`[data-action="${k}"]:visible`)
    await act('settings')
    await click('[data-quality=high]')
    await act('settings')
    await p.addStyleTag({content:'.clean .show-tools{display:none!important}'})
    async function save(name){
      await p.keyboard.press('h')
      await p.waitForFunction(()=>document.querySelector('#museum.clean')&&document.querySelector('canvas#city').clientHeight===1080)
      await p.waitForFunction(()=>{
        const s=window.exhibitQA.snapshot()
        return !s.moving&&s.quality==='high'&&Math.abs(s.width/s.height-16/9)<.002
      })
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      const data=await p.evaluate(()=>({...window.exhibitQA.snapshot(),read:window.exhibitQA.read()}))
      assert.equal(data.read.error,0)
      assert(data.width>=1920&&data.height>=1080)
      results[name]=data
      console.log(name,data.quality,data.width,data.height,data.triangles,data.memory)
      await p.screenshot({path:out+name+'.png',animations:'disabled'})
      await p.keyboard.press('h')
      await p.waitForSelector('#museum:not(.clean)')
    }
    await save('aerial')
    for(const id of ['lane','center','shops','garden']){
      await act('routes')
      await click(`.course-menu [data-route=${id}]`)
      if(id==='garden'){
        await act('play')
        await p.waitForFunction(()=>window.exhibitQA.snapshot().progress>=1)
        await act('free')
      }
      await save(id)
      if(id==='lane'){
        await act('dusk')
        await save('dusk')
        await act('day')
      }
    }
    writeFileSync(out+'stills.json',JSON.stringify({browser:browser.version(),origin,viewport,results,errors},null,2)+'\n')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
