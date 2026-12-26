/** Local first-paint posters, captured from exactly the opening camera.
 * This entry point cannot take URL input and never reads photo records. */
import {launchBrowser,localOnly,base} from './browser.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await launchBrowser(),captured=[]
try{
  for(const [name,width,height,q] of [['wide',1440,826,'balanced'],['tall',390,736,'low']]){
    const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:q==='low'?1.2:1,serviceWorkers:'block',locale:'ko-KR'})
    const errors=await localOnly(p)
    await p.goto(base+'/scripts/views.html?q='+q)
    await p.waitForFunction(()=>window.survey,undefined,{timeout:90000})
    const s=await p.evaluate(()=>window.survey.initial)
    assert.equal(s.gl,0)
    assert(!s.selected&&!s.viewpoint)
    const jpg=await p.screenshot({type:'jpeg',quality:88,animations:'disabled'})
    assert(jpg.length>12000)
    console.log(name,s.width,s.height,jpg.length)
    captured.push([name,jpg])
    await p.close()
    assert.deepEqual(errors,[])
  }
}finally{await browser.close()}
for(const [name,bytes] of captured)writeFileSync(`public/assets/start-${name}.jpg`,bytes)
