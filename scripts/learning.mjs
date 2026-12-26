/** Extended museum checks. The alignment test picture is drawn on a blank
 * canvas at runtime and contains no archive material. */
import {launchBrowser,localOnly,base} from './browser.mjs'
import {mkdirSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const label=process.argv[2]||'learn'
if(!/^[a-zA-Z0-9_-]+$/.test(label))throw Error('invalid label')
const folder=label==='final'?'docs/screenshots':'.work/'+label
const origin=process.argv.includes('preview')?'http://127.0.0.1:4173':base
const sheet=JSON.parse(readFileSync('data/plan.json','utf8'))
const browser=await launchBrowser()
mkdirSync(folder,{recursive:true})
try{
  for(const mobile of [false,true]){
    const viewport=mobile?{width:390,height:844}:{width:1440,height:900}
    const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',locale:'ko-KR'})
    const errors=await localOnly(p,origin)
    p.setDefaultTimeout(85000)
    const click=s=>p.locator(s).first().click()
    const act=key=>click(`[data-action="${key}"]:visible`)
    const capture=async name=>{
      await p.evaluate(async()=>{
        await document.fonts.ready
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      })
      const stats=await p.evaluate(()=>window.exhibitQA.snapshot())
      console.log(mobile?'mobile':'desktop',name,stats.viewpoint,stats.closeShells,stats.calls,stats.triangles)
      await p.screenshot({path:folder+'/'+(mobile?'mobile-':'')+name+'.png',animations:'disabled'})
    }
    await p.goto(origin+'/?qa')
    await p.waitForFunction(()=>window.exhibitQA)
    await act('archive')
    await act('offer')
    await p.waitForFunction(()=>window.exhibitQA.snapshot().viewpoint==='aid-example')
    await capture('offer')
    await click('[data-floor="5"]')
    await capture('offer-top')
    await act('life')
    await capture('life')
    await act('map')
    const svg=p.locator('svg.paper.large')
    const png=await p.evaluate(plan=>{
      const c=document.createElement('canvas');c.width=1550;c.height=1060
      const ctx=c.getContext('2d')
      ctx.fillStyle='#ece5c9';ctx.fillRect(0,0,c.width,c.height)
      ctx.lineWidth=.9;ctx.strokeStyle='#baa068'
      for(let t=0;t<1600;t+=25){
        ctx.beginPath();ctx.moveTo(t,0);ctx.lineTo(t,1060);ctx.stroke()
        ctx.beginPath();ctx.moveTo(0,t);ctx.lineTo(1550,t);ctx.stroke()
      }
      ctx.fillStyle='#647980';ctx.font='bold 15px sans-serif'
      ctx.textAlign='center'
      ctx.fillText('정합 시험용 격자',960,681)
      ctx.fillText('원본 도면 아님',960,703)
      for(const {uv:[u,v]} of plan.transform.anchors){
        ctx.lineWidth=1.6;ctx.strokeStyle='#223d6c'
        ctx.beginPath();ctx.arc(u+7,v-3.5,5,0,2*Math.PI);ctx.stroke()
        ctx.fillStyle='#223d6c';ctx.fillRect(u+6,v-4.5,2,2)
      }
      return c.toDataURL('image/png').split(',')[1]
    },sheet)
    await p.locator('#map-file').setInputFiles({name:'test-card.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
    await p.waitForFunction(()=>document.querySelector('#map-result').textContent.includes('1550'))
    await act('survey-start')
    for(const [i,pt] of sheet.transform.anchors.entries()){
      await p.waitForFunction(n=>document.querySelector('#survey-step').textContent.includes(n+' / 4'),i+1)
      if(i===1)await capture('alignment-test')
      const pixel=await svg.evaluate((s,[x,z])=>{
        const t=new DOMPoint(x+14,z-7).matrixTransform(s.getScreenCTM())
        return [t.x,t.y]
      },pt.world)
      if(mobile)await p.touchscreen.tap(...pixel)
      else await p.mouse.click(...pixel)
    }
    const residual=await p.locator('#fit-result').textContent()
    assert(residual.includes('4번 차이'),residual)
    console.log(residual)
    await act('remove-sheet')
    assert.equal(await svg.locator('image').count(),0)
    await p.locator('#place-list').selectOption('row-A')
    await p.locator('#footprint summary').click()
    await p.locator('#compare-block').selectOption('unknown-A4')
    await p.waitForFunction(()=>window.exhibitQA.snapshot().selected==='unknown-A4')
    await p.locator('#footprint').evaluate(node=>node.scrollIntoView({block:'center'}))
    await capture('ledger')
    await p.locator('#footprint [data-action=photo-96]').click()
    assert.equal(await p.locator('#panel').getAttribute('data-section'),'time')
    assert.deepEqual(errors,[])
    await p.close()
  }
}finally{await browser.close()}
